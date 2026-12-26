"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Database, ShippingStatus, CourierProvider, PaymentStatus, PaymentMethod } from "@/lib/supabase/types";
import {
  sanitizeText,
  isValidEmail,
  isValidSaudiPhone,
  normalizeSaudiPhone,
  checkRateLimit,
  computeVerifiedOrderTotal,
  generateSecureOrderNumber,
} from "@/lib/security";

export type OrderRecord = Database["public"]["Tables"]["book_orders"]["Row"];
export type OrderUpdate = Database["public"]["Tables"]["book_orders"]["Update"];

async function requireAdminSession() {
  const supabase = createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("Unauthorized: Authentication required");
  }
  const { data: profile } = await (supabase.from("profiles") as any)
    .select("role")
    .eq("id", user.id)
    .single();
  if (!profile || (profile.role !== "admin" && profile.role !== "super_admin")) {
    throw new Error("Forbidden: Admin access required");
  }
  return supabase;
}

export async function fetchAdminOrders(): Promise<OrderRecord[]> {
  try {
    const supabase = await requireAdminSession();
    const { data, error } = await supabase
      .from("book_orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Error fetching orders:", error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error("fetchAdminOrders auth error:", err);
    return [];
  }
}

export async function updateOrderShippingStatus(
  orderId: string,
  shippingStatus: ShippingStatus,
  courierName?: CourierProvider,
  trackingCode?: string
) {
  try {
    const supabase = await requireAdminSession();
    const updatePayload: OrderUpdate = {
      shipping_status: shippingStatus,
      updated_at: new Date().toISOString(),
    };

    if (courierName) updatePayload.courier_name = courierName;
    if (trackingCode !== undefined) updatePayload.tracking_code = trackingCode;

    const { data, error } = await (supabase.from("book_orders") as any)
      .update(updatePayload)
      .eq("id", orderId)
      .select()
      .single();

    if (error) {
      console.error("Error updating order status:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Unauthorized" };
  }
}

export async function createBookOrder(orderData: {
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingCity: string;
  shippingAddress: string;
  bookTitle: string;
  quantity?: number;
  items?: Array<{ id: string; quantity: number }>;
  amountSar?: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}) {
  const cleanName = sanitizeText(orderData.customerName, 120);
  const cleanPhone = normalizeSaudiPhone(orderData.customerPhone || "");
  const cleanEmail = orderData.customerEmail ? sanitizeText(orderData.customerEmail, 160) : null;
  const cleanCity = sanitizeText(orderData.shippingCity, 60);
  const cleanAddress = sanitizeText(orderData.shippingAddress, 250);
  const cleanTitle = sanitizeText(orderData.bookTitle, 250);
  const cleanNotes = orderData.notes ? sanitizeText(orderData.notes, 400) : null;

  if (!cleanName || !isValidSaudiPhone(cleanPhone) || !cleanAddress) {
    return { success: false, error: "يرجى التحقق من صحة الاسم ورقم الجوال والعنوان." };
  }
  if (cleanEmail && !isValidEmail(cleanEmail)) {
    return { success: false, error: "صيغة البريد الإلكتروني غير صحيحة." };
  }

  const rate = checkRateLimit(`srv-order:${cleanPhone}`, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, error: `تم تجاوز الحد المسموح. يرجى المحاولة بعد ${rate.retryAfterSec} ثانية.` };
  }

  const safeQuantity = Math.max(1, Math.min(50, Math.floor(Number(orderData.quantity) || 1)));
  const verifiedPricing = computeVerifiedOrderTotal({
    items: orderData.items,
    quantity: safeQuantity,
    shippingCity: cleanCity,
  });

  const supabase = createServerSupabaseClient();
  const orderNumber = generateSecureOrderNumber();

  const { data, error } = await (supabase.from("book_orders") as any)
    .insert({
      order_number: orderNumber,
      customer_name: cleanName,
      customer_phone: cleanPhone,
      customer_email: cleanEmail,
      shipping_city: cleanCity,
      shipping_address: cleanAddress,
      book_title: cleanTitle,
      quantity: safeQuantity,
      amount_sar: verifiedPricing.totalSar,
      payment_method: orderData.paymentMethod,
      payment_status: "pending",
      shipping_status: "processing",
      courier_name: cleanCity === "جدة" ? "LOCAL_DRIVER" : "SMSA",
      notes: cleanNotes,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating book order:", error);
    return { success: false, error: "تعذر إنشاء الطلب حالياً." };
  }

  return { success: true, order: data };
}
