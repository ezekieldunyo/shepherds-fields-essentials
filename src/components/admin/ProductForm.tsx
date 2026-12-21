"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import {
  card,
  cardTitle,
  ctaButton,
  field,
  outlineButton,
} from "@/components/ui/styles";
import type { ProductForEdit } from "@/lib/admin-products";
import { saveProductForm } from "@/server/actions/admin/products";
import { DeleteProduct } from "./DeleteProduct";
import { Field, Tick } from "./Field";
import { ErrorMessage, SavedMessage } from "./Message";
import { PhotosField, type Photo } from "./PhotosField";
import { StockDialog } from "./StockDialog";
import { useAdminAction } from "./useAdminAction";
import { emptyVariant, VariantFields, type VariantRow } from "./VariantFields";

type Props = {
  /** Missing when adding a new product. */
  product?: ProductForEdit;
  categories: { id: string; name: string }[];
};

/**
 * Add or edit a product (A-02, A-03). The fields start again from what was
 * saved after each save, so sizes that were just added get their ids.
 */
export function ProductForm({ product, categories }: Props) {
  const router = useRouter();
  const [saves, setSaves] = useState(0);
  const [isSaved, setIsSaved] = useState(false);

  return (
    <div className="space-y-4">
      <ProductFields
        key={product?.version ?? saves}
        product={product}
        categories={categories}
        onSave={() => setIsSaved(false)}
        onSaved={() => {
          setIsSaved(true);
          // Next.js keeps this page in memory, so empty it for the next one.
          setSaves(saves + 1);
          if (!product) router.push("/admin/products");
        }}
      />
      {product && (
        <>
          <SavedMessage>{isSaved ? "Saved." : null}</SavedMessage>
          {product.isActive && (
            <a
              href={`/p/${product.slug}`}
              target="_blank"
              className={`${outlineButton} w-full`}
            >
              See it in the shop
            </a>
          )}
          <DeleteProduct id={product.id} name={product.name} />
        </>
      )}
    </div>
  );
}

function ProductFields({
  product,
  categories,
  onSave,
  onSaved,
}: Props & { onSave: () => void; onSaved: () => void }) {
  const form = useRef<HTMLFormElement>(null);
  const { isBusy, message, errors, run, clearError } = useAdminAction();
  const [isUploading, setIsUploading] = useState(false);
  const [photos, setPhotos] = useState<Photo[]>(product?.photos ?? []);
  const [removed, setRemoved] = useState<string[]>([]);
  const [stockFor, setStockFor] = useState<string | null>(null);
  const nextKey = useRef(1);
  const [variants, setVariants] = useState<VariantRow[]>(() =>
    product
      ? product.variants.map((v) => ({
          ...v,
          key: v.id,
          stock: String(v.stock),
        }))
      : [emptyVariant("new-0")],
  );

  // Go to the first mistake; it may be far up the page. Only after saving, not
  // each time one is fixed.
  const lastMessage = useRef<string | null>(null);
  useEffect(() => {
    const isNew = message !== lastMessage.current;
    lastMessage.current = message;
    if (!isNew || !message) return;
    form.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [message]);

  function change(key: string, values: Partial<VariantRow>) {
    setVariants((rows) =>
      rows.map((row) => (row.key === key ? { ...row, ...values } : row)),
    );
  }

  function remove(row: VariantRow) {
    setVariants((rows) => rows.filter((other) => other.key !== row.key));
    // The sizes below move up, so messages would point at the wrong ones.
    clearError(...Object.keys(errors).filter((e) => e.startsWith("variants.")));
    if (row.id) setRemoved([...removed, row.id]);
  }

  function onSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isUploading) return;
    const data = new FormData(event.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "");
    onSave();
    run(
      () =>
        saveProductForm({
          id: product?.id,
          name: text("name"),
          categoryId: text("categoryId"),
          brand: text("brand"),
          description: text("description"),
          gender: text("gender") as "" | "Women" | "Men" | "Unisex",
          isNew: data.has("isNew"),
          onSale: data.has("onSale"),
          isActive: data.has("isActive"),
          photos: photos.map((photo) => photo.publicId),
          variants: variants.map((v) => ({
            id: v.id,
            label: v.label,
            price: v.price,
            compareAt: v.compareAt,
            sku: v.sku,
            stock: v.stock,
            isActive: v.isActive,
          })),
          removedVariantIds: removed,
        }),
      onSaved,
    );
  }

  const adjusting = product?.variants.find((v) => v.id === stockFor);

  return (
    <>
      <form
        ref={form}
        onSubmit={onSubmit}
        onChange={(e) => {
          const { name } = e.target as Partial<HTMLInputElement>;
          if (name) clearError(name);
        }}
        noValidate
        className="space-y-4"
      >
        <section className={`${card} space-y-3`}>
          <h2 className={cardTitle}>Photos</h2>
          <PhotosField
            photos={photos}
            onChange={setPhotos}
            onBusyChange={setIsUploading}
          />
          {errors.photos && (
            <p className="text-sm font-medium text-red-700">{errors.photos}</p>
          )}
        </section>

        <section className={`${card} space-y-4`}>
          <h2 className={cardTitle}>About the product</h2>
          <Field
            name="name"
            label="Name"
            maxLength={120}
            autoComplete="off"
            defaultValue={product?.name}
            error={errors.name}
          />
          <Field
            label="Category"
            error={errors.categoryId}
            render={(shared) => (
              <select
                {...shared}
                name="categoryId"
                defaultValue={product?.categoryId ?? ""}
              >
                <option value="">Choose a category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          />
          <Field
            label="Description (optional)"
            error={errors.description}
            render={(shared) => (
              <textarea
                {...shared}
                name="description"
                rows={3}
                maxLength={3000}
                defaultValue={product?.description}
                className={`${field} mt-1 py-2`}
              />
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field
              name="brand"
              label="Brand (optional)"
              maxLength={60}
              autoComplete="off"
              defaultValue={product?.brand}
              error={errors.brand}
            />
            <Field
              label="For (optional)"
              error={errors.gender}
              render={(shared) => (
                <select
                  {...shared}
                  name="gender"
                  defaultValue={product?.gender ?? ""}
                >
                  <option value="">Not set</option>
                  <option>Women</option>
                  <option>Men</option>
                  <option>Unisex</option>
                </select>
              )}
            />
          </div>
          <div className="space-y-2">
            <Tick
              name="isNew"
              label="New"
              hint="Shows it under New arrivals"
              defaultChecked={product?.isNew}
            />
            <Tick
              name="onSale"
              label="On sale"
              hint="Shows it under On sale, with the old price crossed out"
              defaultChecked={product?.onSale}
            />
            <Tick
              name="isActive"
              label="Show in shop"
              hint="Untick to hide it from customers"
              defaultChecked={product?.isActive ?? true}
            />
          </div>
        </section>

        <section className={`${card} space-y-4`}>
          <div>
            <h2 className={cardTitle}>Sizes and prices</h2>
            <p className="text-sm text-gray-700">
              Add one for each size or colour you sell, like 50ml, EU 42 or
              Black.
            </p>
          </div>
          {errors.variants && (
            <p className="text-sm font-medium text-red-700">
              {errors.variants}
            </p>
          )}
          {variants.map((row, index) => (
            <VariantFields
              key={row.key}
              row={row}
              savedStock={product?.variants.find((v) => v.id === row.id)?.stock}
              error={(name) => errors[`variants.${index}.${name}`]}
              onChange={(values) => {
                change(row.key, values);
                clearError(
                  ...Object.keys(values).map((k) => `variants.${index}.${k}`),
                );
              }}
              onRemove={
                row.hasOrders || variants.length === 1
                  ? undefined
                  : () => remove(row)
              }
              onChangeStock={() => setStockFor(row.id ?? null)}
            />
          ))}
          <button
            type="button"
            onClick={() =>
              setVariants([
                ...variants,
                emptyVariant(`new-${nextKey.current++}`, variants.at(-1)),
              ])
            }
            className={`${outlineButton} w-full`}
          >
            Add another size or colour
          </button>
        </section>

        <ErrorMessage>{message}</ErrorMessage>
        <button
          type="submit"
          disabled={isBusy || isUploading}
          className={`${ctaButton} w-full`}
        >
          {isUploading
            ? "Wait for the photos…"
            : isBusy
              ? "Saving…"
              : product
                ? "Save changes"
                : "Save product"}
        </button>
      </form>
      {product && adjusting && (
        <StockDialog
          variantId={adjusting.id}
          name={`${product.name} (${adjusting.label})`}
          stock={adjusting.stock}
          onClose={() => setStockFor(null)}
        />
      )}
    </>
  );
}
