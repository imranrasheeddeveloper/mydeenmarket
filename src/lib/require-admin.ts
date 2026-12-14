import "server-only";
import { redirect } from "next/navigation";
import { auth } from "./auth";

// Server-side guard for admin pages. The middleware only checks that a session
// cookie exists, and the admin layout only hides content in the browser, so
// each page must verify the signed session before it loads any data.
export async function requireAdminPage(): Promise<void> {
  const session = await auth();
  if (!session?.user) redirect("/login");
  if (session.user.role !== "admin") redirect("/account");
}
