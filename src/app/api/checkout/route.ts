import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendOrderConfirmation } from "@/lib/email";
import { sendWhatsAppOrderNotification } from "@/lib/whatsapp";
import { sendMetaPurchaseEvent } from "@/lib/meta-capi";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { firstName, lastName, email, phone, address, city, state, zip, notes, items: cartItems } = body;

    // Validate required fields
    if (!firstName || !lastName || !email || !phone || !address || !city || !state) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json({ error: "Cart is empty" }, { status: 400 });
    }

    if (cartItems.some((item) => !Number.isInteger(item?.qty) || item.qty <= 0)) {
      return NextResponse.json({ error: "Invalid item quantity" }, { status: 400 });
    }

    const fullName = `${firstName} ${lastName}`;
    const shippingAddress = `${address}, ${city}, ${state}${zip ? ` ${zip}` : ""}\nPhone: ${phone}${notes ? `\nNotes: ${notes}` : ""}`;

    // Generate order number
    const orderNumber = `MDM-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // --- Load products: names and prices always come from the database, never the browser ---
    const products = await prisma.product.findMany({
      where: { id: { in: cartItems.map((item) => String(item.id ?? "")) } },
      select: { id: true, name: true, price: true, stockQty: true },
    });
    const productById = new Map(products.map((p) => [p.id, p]));

    const items: Array<{ id: string; name: string; price: number; qty: number }> = [];
    let priceChanged = false;

    for (const cartItem of cartItems) {
      const product = productById.get(String(cartItem.id ?? ""));
      if (!product) {
        return NextResponse.json(
          { error: "An item in your cart is no longer available. Please remove it and try again." },
          { status: 409 }
        );
      }
      if (product.stockQty < cartItem.qty) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}. Available: ${product.stockQty}` },
          { status: 409 }
        );
      }
      if (cartItem.price !== product.price) priceChanged = true;
      items.push({ id: product.id, name: product.name, price: product.price, qty: cartItem.qty });
    }

    // Don't charge a total the customer hasn't seen: send back current prices to review.
    if (priceChanged) {
      return NextResponse.json(
        { error: "Some prices in your cart were out of date. We've updated them, please review the total and place your order again.", items },
        { status: 409 }
      );
    }

    // Calculate total
    const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
    const shipping = subtotal >= 5000 ? 0 : 200;
    const total = subtotal + shipping;

    // --- Auto-create User if not exists ---
    let user = await prisma.user.findUnique({ where: { email } });
    let generatedPassword: string | undefined;

    if (!user) {
      generatedPassword = Math.random().toString(36).slice(-8);
      const hashed = bcrypt.hashSync(generatedPassword, 10);
      user = await prisma.user.create({
        data: {
          name: fullName,
          email,
          password: hashed,
          role: "customer",
          provider: "credentials",
        },
      });
    }

    // --- Auto-create Customer record if not exists ---
    let customer = await prisma.customer.findUnique({ where: { email } });
    if (!customer) {
      customer = await prisma.customer.create({
        data: {
          name: fullName,
          email,
          phone,
          totalOrders: 0,
          totalSpent: 0,
        },
      });
    }

    // --- Create Order with items ---
    const order = await prisma.$transaction(async (tx) => {
      for (const item of items) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.id,
            stockQty: { gte: item.qty },
          },
          data: {
            stockQty: { decrement: item.qty },
          },
        });

        if (updated.count === 0) {
          throw new Error("STOCK_CONFLICT");
        }
      }

      await tx.product.updateMany({
        where: { stockQty: { lte: 0 } },
        data: { inStock: false },
      });

      await tx.product.updateMany({
        where: { stockQty: { gt: 0 } },
        data: { inStock: true },
      });

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          customerName: fullName,
          customerEmail: email,
          total,
          status: "pending",
          paymentStatus: "unpaid",
          shippingAddress,
          items: {
            create: items.map((item) => ({
              name: item.name,
              qty: item.qty,
              price: item.price,
              productId: item.id,
            })),
          },
        },
      });

      await tx.customer.update({
        where: { email },
        data: {
          totalOrders: { increment: 1 },
          totalSpent: { increment: total },
          lastOrderAt: new Date(),
          name: fullName,
          phone,
        },
      });

      return createdOrder;
    });

    // --- Send order confirmation email (async, don't block response) ---
    sendOrderConfirmation({
      orderNumber: order.orderNumber,
      customerName: fullName,
      customerEmail: email,
      total,
      shippingAddress,
      items: items.map((item) => ({
        name: item.name,
        qty: item.qty,
        price: item.price,
      })),
      generatedPassword,
    }).catch(() => {});

    // --- Send WhatsApp order notification to admin (async, don't block response) ---
    sendWhatsAppOrderNotification({
      orderNumber: order.orderNumber,
      customerName: fullName,
      customerEmail: email,
      phone,
      total,
      shippingAddress,
      items: items.map((item) => ({
        name: item.name,
        qty: item.qty,
        price: item.price,
      })),
    }).catch(() => {});

    // --- Send Meta Conversion API purchase event (async, don't block response) ---
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "mydeenmarket.com";
    const proto = req.headers.get("x-forwarded-proto") || "https";
    sendMetaPurchaseEvent({
      orderNumber: order.orderNumber,
      total,
      email,
      phone,
      items: items.map((item) => ({
        id: item.id,
        qty: item.qty,
      })),
      sourceUrl: `${proto}://${host}/checkout`,
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      orderNumber: order.orderNumber,
      email: user.email,
      generatedPassword,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "STOCK_CONFLICT") {
      return NextResponse.json(
        { error: "Stock changed while placing order. Please review cart quantities and try again." },
        { status: 409 }
      );
    }
    console.error("Checkout error:", error);
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}
