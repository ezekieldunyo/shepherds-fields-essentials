import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/ProductForm";
import { listCategories } from "@/lib/admin-products";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Add a product" };

export default async function NewProductPage() {
  await requireAdmin();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-brand">Add a product</h1>
      <ProductForm categories={await listCategories()} />
    </div>
  );
}
