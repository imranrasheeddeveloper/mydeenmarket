import { NextResponse } from "next/server";
import { getProductCards } from "@/lib/data";

export const dynamic = "force-dynamic";

// Lightweight product list for the header search box, fetched on first focus.
export async function GET() {
  const products = await getProductCards();
  return NextResponse.json(
    products.map(({ id, slug, name, author, category, categorySlug, vendor }) => ({
      id, slug, name, author, category, categorySlug, vendor,
    }))
  );
}
