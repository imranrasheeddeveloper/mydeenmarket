import { getRevenueStats, getMonthlyRevenue, getTopProducts, getOrders } from "@/lib/admin-data";
import AdminDashboardClient from "./AdminDashboardClient";
import { requireAdminPage } from "@/lib/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  await requireAdminPage();

  const [stats, monthly, topProducts, orders] = await Promise.all([
    getRevenueStats(),
    getMonthlyRevenue(),
    getTopProducts(),
    getOrders(),
  ]);

  return (
    <AdminDashboardClient
      stats={stats}
      monthly={monthly}
      topProducts={topProducts}
      recentOrders={orders.slice(0, 5)}
    />
  );
}
