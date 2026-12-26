"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Database, ConsultationStatus } from "@/lib/supabase/types";
import {
  sanitizeText,
  isValidEmail,
  isValidSaudiPhone,
  normalizeSaudiPhone,
  checkRateLimit,
} from "@/lib/security";

export type BookingRecord = Database["public"]["Tables"]["consultation_bookings"]["Row"];
export type BookingUpdate = Database["public"]["Tables"]["consultation_bookings"]["Update"];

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

export async function fetchAdminBookings(): Promise<BookingRecord[]> {
  try {
    const supabase = await requireAdminSession();
    const { data, error } = await supabase
      .from("consultation_bookings")
      .select("*")
      .order("session_date", { ascending: true })
      .limit(50);

    if (error) {
      console.error("Error fetching bookings:", error);
      return [];
    }
    return data || [];
  } catch (err) {
    console.error("fetchAdminBookings auth error:", err);
    return [];
  }
}

export async function updateConsultationStatus(
  bookingId: string,
  status: ConsultationStatus,
  zoomUrl?: string
) {
  try {
    const supabase = await requireAdminSession();
    const updatePayload: BookingUpdate = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (zoomUrl !== undefined) updatePayload.zoom_url = zoomUrl;

    const { data, error } = await (supabase.from("consultation_bookings") as any)
      .update(updatePayload)
      .eq("id", bookingId)
      .select()
      .single();

    if (error) {
      console.error("Error updating consultation status:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (err: any) {
    return { success: false, error: err?.message || "Unauthorized" };
  }
}

export async function createConsultationBooking(bookingData: {
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  sessionType: "in_person_jeddah" | "online_zoom";
  sessionDate: string;
  timeSlot: string;
  extraHours?: number;
  priceSar?: number;
  intakeData?: {
    business_field?: string;
    social_links?: string;
    challenges?: string;
    budget?: string;
  };
}) {
  const cleanName = sanitizeText(bookingData.clientName, 120);
  const cleanPhone = normalizeSaudiPhone(bookingData.clientPhone || "");
  const cleanEmail = bookingData.clientEmail ? sanitizeText(bookingData.clientEmail, 160) : null;
  const cleanDate = sanitizeText(bookingData.sessionDate, 40);
  const cleanSlot = sanitizeText(bookingData.timeSlot, 30);

  if (!cleanName || !isValidSaudiPhone(cleanPhone)) {
    return { success: false, error: "يرجى إدخال اسم ورقم جوال صحيحين." };
  }
  if (cleanEmail && !isValidEmail(cleanEmail)) {
    return { success: false, error: "صيغة البريد الإلكتروني غير صحيحة." };
  }

  const rate = checkRateLimit(`srv-booking:${cleanPhone}`, 5, 10 * 60 * 1000);
  if (!rate.allowed) {
    return { success: false, error: `تم تجاوز الحد المسموح. يرجى المحاولة بعد ${rate.retryAfterSec} ثانية.` };
  }

  // Enforce server-side consultation pricing (never trust client-supplied price)
  const extraHours = Math.max(0, Math.min(8, Math.floor(Number(bookingData.extraHours) || 0)));
  const authoritativePriceSar = 800 + extraHours * 200;
  const normalizedSessionType =
    bookingData.sessionType === "online_zoom" ? "online_zoom" : "in_person_jeddah";

  const supabase = createServerSupabaseClient();

  const { data, error } = await (supabase.from("consultation_bookings") as any)
    .insert({
      client_name: cleanName,
      client_phone: cleanPhone,
      client_email: cleanEmail,
      session_type: normalizedSessionType,
      session_date: cleanDate,
      time_slot: cleanSlot,
      price_sar: authoritativePriceSar,
      payment_status: "pending",
      payment_method: "whatsapp",
      zoom_url: null,
      status: "upcoming",
      intake_data: bookingData.intakeData || {},
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating booking:", error);
    return { success: false, error: "تعذر إنشاء الحجز حالياً." };
  }

  return { success: true, booking: data };
}
