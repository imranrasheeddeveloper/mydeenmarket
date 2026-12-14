import { getCategories, getProducts } from "@/lib/data";
import AdminProductsClient from "./AdminProductsClient";
import { requireAdminPage } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  await requireAdminPage();

  const [products, categories] = await Promise.all([getProducts(), getCategories()]);
  return <AdminProductsClient products={products} categories={categories} />;
}
