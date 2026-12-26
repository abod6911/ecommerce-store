import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { PaymentMethod, StoreEventType } from "@/lib/supabase/types";
import {
  sanitizeText,
  isValidEmail,
  isValidSaudiPhone,
  normalizeSaudiPhone,
  checkRateLimit,
  computeVerifiedOrderTotal,
  generateSecureOrderNumber,
} from "@/lib/security";

export interface CreateOrderParams {
  userId?: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  shippingCity: string;
  shippingAddress: string;
  bookTitle: string;
  quantity: number;
  amountSar: number;
  items?: Array<{ id: string; quantity: number }>;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface CreateBookingParams {
  userId?: string | null;
  clientName: string;
  clientPhone: string;
  clientEmail?: string | null;
  sessionType: string;
  sessionDate: string;
  timeSlot: string;
  priceSar: number;
  extraHours?: number;
  paymentMethod: string;
  intakeData?: {
    businessField?: string;
    socialLinks?: string;
    challenges?: string;
    budget?: string;
    [key: string]: any;
  };
}

/**
 * 1. Telemetry logging is performed server-side inside RPCs to prevent
 *    unauthenticated flooding of customer_activity_logs.
 */
export async function logStoreActivity(
  _eventType: StoreEventType | string,
  _metadata: Record<string, any> = {},
  _userId?: string | null
) {
  return { success: true };
}

/**
 * 2. Create Book Order via server-authoritative RPC (create_book_order_public)
 */
export async function createBookOrder(params: CreateOrderParams) {
  try {
    const cleanName = sanitizeText(params.customerName, 120);
    const cleanPhone = normalizeSaudiPhone(params.customerPhone || "");
    const cleanEmail = params.customerEmail ? sanitizeText(params.customerEmail, 160) : null;
    const cleanCity = sanitizeText(params.shippingCity, 60);
    const cleanAddress = sanitizeText(params.shippingAddress, 250);
    const cleanTitle = sanitizeText(params.bookTitle, 250);
    const cleanNotes = params.notes ? sanitizeText(params.notes, 400) : null;

    if (!cleanName || !isValidSaudiPhone(cleanPhone) || !cleanAddress) {
      return { success: false, error: "يرجى التحقق من صحة الاسم ورقم الجوال والعنوان." };
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      return { success: false, error: "صيغة البريد الإلكتروني غير صحيحة." };
    }

    const rate = checkRateLimit(`order:${cleanPhone}`, 3, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: `تم تجاوز الحد المسموح. يرجى المحاولة بعد ${rate.retryAfterSec} ثانية.`,
      };
    }

    const safeQuantity = Math.max(1, Math.min(50, Math.floor(Number(params.quantity) || 1)));
    const verifiedPricing = computeVerifiedOrderTotal({
      items: params.items,
      quantity: safeQuantity,
      shippingCity: cleanCity,
    });

    if (isSupabaseConfigured) {
      const { data, error } = await (supabase as any).rpc("create_book_order_public", {
        p_customer_name: cleanName,
        p_customer_phone: cleanPhone,
        p_customer_email: cleanEmail,
        p_shipping_city: cleanCity,
        p_shipping_address: cleanAddress,
        p_book_title: cleanTitle,
        p_items: (params.items || []).map((item) => ({
          id: sanitizeText(item.id, 80),
          quantity: Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1))),
        })),
        p_quantity: safeQuantity,
        p_payment_method: params.paymentMethod,
        p_notes: cleanNotes,
      });

      if (error) {
        if (String(error.message || "").includes("RATE_LIMIT_EXCEEDED")) {
          return {
            success: false,
            error:
              "تم استلام عدة طلبات متتالية لهذا الرقم. يرجى الانتظار 10 دقائق أو التواصل معنا عبر الواتساب.",
          };
        }
        console.error("Supabase create_book_order_public error:", error);
        return {
          success: false,
          error:
            "تعذر حفظ الطلب في قاعدة البيانات حالياً. يرجى المحاولة مرة أخرى أو إرسال الطلب عبر الواتساب.",
        };
      }

      const row = Array.isArray(data) ? data[0] : data;
      return {
        success: true,
        order: row || null,
        orderNumber: row?.order_number || generateSecureOrderNumber(),
        trackingCode: row?.tracking_code || `TRK-${Date.now().toString().slice(-8)}`,
        totalSar: Number(row?.amount_sar) || verifiedPricing.totalSar,
        persistedToCloud: true,
      };
    }

    const orderNumber = generateSecureOrderNumber();
    const trackingCode = `TRK-${Date.now().toString().slice(-8)}`;

    return {
      success: true,
      order: null,
      orderNumber,
      trackingCode,
      totalSar: verifiedPricing.totalSar,
      persistedToCloud: false,
    };
  } catch (err: any) {
    console.error("Create Book Order Exception:", err);
    return {
      success: false,
      error: "تعذر إنشاء الطلب حالياً. يرجى المحاولة مرة أخرى.",
    };
  }
}

/**
 * 3. Create Consultation Booking via server-authoritative RPC (create_consultation_public)
 */
export async function createConsultationBooking(params: CreateBookingParams) {
  try {
    const cleanName = sanitizeText(params.clientName, 120);
    const cleanPhone = normalizeSaudiPhone(params.clientPhone || "");
    const cleanEmail = params.clientEmail ? sanitizeText(params.clientEmail, 160) : null;
    const cleanSessionType = sanitizeText(params.sessionType, 80);
    const cleanDate = sanitizeText(params.sessionDate, 40);
    const cleanSlot = sanitizeText(params.timeSlot, 30);

    if (!cleanName || !isValidSaudiPhone(cleanPhone)) {
      return { success: false, error: "يرجى إدخال اسم ورقم جوال صحيحين." };
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      return { success: false, error: "صيغة البريد الإلكتروني غير صحيحة." };
    }

    const rate = checkRateLimit(`booking:${cleanPhone}`, 3, 10 * 60 * 1000);
    if (!rate.allowed) {
      return {
        success: false,
        error: `تم تجاوز الحد المسموح. يرجى المحاولة بعد ${rate.retryAfterSec} ثانية.`,
      };
    }

    const extraHours = Math.max(0, Math.min(8, Math.floor(Number(params.extraHours) || 0)));
    const normalizedSessionType =
      cleanSessionType.includes("online") || cleanSessionType.includes("zoom")
        ? "online_zoom"
        : "in_person_jeddah";

    if (isSupabaseConfigured) {
      const { data, error } = await (supabase as any).rpc("create_consultation_public", {
        p_client_name: cleanName,
        p_client_phone: cleanPhone,
        p_client_email: cleanEmail,
        p_session_type: normalizedSessionType,
        p_session_date: cleanDate,
        p_time_slot: cleanSlot,
        p_extra_hours: extraHours,
        p_payment_method: sanitizeText(params.paymentMethod, 30) || "whatsapp",
        p_intake_data: params.intakeData || {},
      });

      if (error) {
        if (String(error.message || "").includes("RATE_LIMIT_EXCEEDED")) {
          return {
            success: false,
            error:
              "تم استلام عدة حجوزات متتالية لهذا الرقم. يرجى الانتظار 10 دقائق أو التواصل معنا عبر الواتساب.",
          };
        }
        console.error("Supabase create_consultation_public error:", error);
        return {
          success: false,
          error:
            "تعذر تسجيل الحجز في قاعدة البيانات حالياً. يرجى المحاولة مرة أخرى أو التواصل عبر الواتساب.",
        };
      }

      const row = Array.isArray(data) ? data[0] : data;
      return {
        success: true,
        booking: row || null,
        zoomUrl: null,
        persistedToCloud: true,
      };
    }

    return {
      success: true,
      booking: null,
      zoomUrl: null,
      persistedToCloud: false,
    };
  } catch (err: any) {
    console.error("Create Consultation Exception:", err);
    return {
      success: false,
      error: "تعذر إتمام الحجز حالياً. يرجى المحاولة مرة أخرى.",
    };
  }
}

/**
 * 4. Update authenticated user's own profile (cannot modify role)
 */
export async function updateUserProfile(
  userId: string,
  updates: { fullName?: string; phone?: string; city?: string; email?: string }
) {
  if (!isSupabaseConfigured) return { success: true, profile: updates };
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || user.id !== userId) {
      return { success: false, error: "غير مصرح بتعديل هذا الحساب." };
    }

    const { data, error } = await (supabase.from("profiles") as any)
      .update({
        full_name: updates.fullName ? sanitizeText(updates.fullName, 120) : undefined,
        phone: updates.phone ? normalizeSaudiPhone(updates.phone) : undefined,
        city: updates.city ? sanitizeText(updates.city, 60) : undefined,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id)
      .select("id, full_name, phone, city, email")
      .single();

    return { success: !error, profile: data };
  } catch {
    return { success: false, error: "تعذر تحديث الملف الشخصي." };
  }
}
