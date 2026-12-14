import { getOrders } from "@/lib/admin-data";
import AdminOrdersClient from "./AdminOrdersClient";
import { requireAdminPage } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  await requireAdminPage();

  const orders = await getOrders();
  return <AdminOrdersClient orders={orders} />;
}
