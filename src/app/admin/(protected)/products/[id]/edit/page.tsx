import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/ProductForm";
import { getProductForEdit, listCategories } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({
  params,
}: PageProps<"/admin/products/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const [product, categories] = await Promise.all([
    getProductForEdit(id),
    listCategories(),
  ]);
  if (!product) notFound();
  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/admin/products"
          className="inline-flex min-h-11 items-center font-medium text-brand"
        >
          ‹ All products
        </Link>
        <h1 className="text-2xl font-bold wrap-anywhere text-brand">
          {product.name}
        </h1>
      </div>
      <ProductForm product={product} categories={categories} />
    </div>
  );
}
