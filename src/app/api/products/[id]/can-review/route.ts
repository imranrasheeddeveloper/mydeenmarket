import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const { id: productId } = await params;
  const session = await auth();
  const email = session?.user?.email;

  if (!email) {
    return NextResponse.json({ isLoggedIn: false, canReview: false });
  }

  const purchased = await prisma.orderItem.findFirst({
    where: {
      productId,
      order: { customerEmail: email },
    },
    select: { id: true },
  });

  return NextResponse.json({ isLoggedIn: true, canReview: Boolean(purchased) });
}
