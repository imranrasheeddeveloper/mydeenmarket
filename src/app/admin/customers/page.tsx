import { getCustomers } from "@/lib/admin-data";
import AdminCustomersClient from "./AdminCustomersClient";
import { requireAdminPage } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await requireAdminPage();

  const customers = await getCustomers();
  return <AdminCustomersClient customers={customers} />;
}
