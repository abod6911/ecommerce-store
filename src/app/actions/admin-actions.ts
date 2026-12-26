"use server";

import { createServerSupabaseClient } from "@/lib/supabase/server";
import { UserRole } from "@/lib/supabase/types";
import { constantTimeEqual, sanitizeText } from "@/lib/security";

const failedAttemptsMap = new Map<string, number[]>();
const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
const MASTER_SECURITY_PASSKEY = process.env.MASTER_SECURITY_KEY || "";

export interface DelegateRoleParams {
  targetUserId: string;
  targetEmail: string;
  newRole: UserRole;
  passkey: string;
  performedBy: string;
  performerEmail?: string;
}

export interface SecurityAuditRecord {
  id: string;
  performed_by: string | null;
  target_user: string | null;
  action_type: string;
  metadata: any;
  created_at: string;
  performer_name?: string;
  target_name?: string;
}

async function requireSuperAdminSession() {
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
  if (!profile || profile.role !== "super_admin") {
    throw new Error("Forbidden: Super Admin access required");
  }
  return { supabase, user };
}

function validateMasterPasskey(
  passkey: string,
  identifier = "global"
): { valid: boolean; error?: string } {
  const now = Date.now();
  const recentAttempts = (failedAttemptsMap.get(identifier) || []).filter(
    (timestamp) => now - timestamp < LOCKOUT_WINDOW_MS
  );

  if (recentAttempts.length >= MAX_FAILED_ATTEMPTS) {
    const remainingMinutes = Math.ceil(
      (LOCKOUT_WINDOW_MS - (now - recentAttempts[0])) / 60000
    );
    return {
      valid: false,
      error: `تم حظر المحاولات مؤقتاً لحماية النظام. يرجى المحاولة بعد ${remainingMinutes} دقيقة.`,
    };
  }

  if (!MASTER_SECURITY_PASSKEY) {
    return {
      valid: false,
      error: "مفتاح الحماية الرئيسي غير مهيأ على الخادم.",
    };
  }

  if (!constantTimeEqual(passkey.trim(), MASTER_SECURITY_PASSKEY)) {
    recentAttempts.push(now);
    failedAttemptsMap.set(identifier, recentAttempts);
    const attemptsLeft = MAX_FAILED_ATTEMPTS - recentAttempts.length;
    return {
      valid: false,
      error: `رمز الحماية الرئيسي غير صحيح. المتبقي: ${attemptsLeft} محاولات.`,
    };
  }

  failedAttemptsMap.delete(identifier);
  return { valid: true };
}

export async function delegateUserRole(params: DelegateRoleParams) {
  try {
    const { supabase, user } = await requireSuperAdminSession();

    const passkeyCheck = validateMasterPasskey(params.passkey, user.id);
    if (!passkeyCheck.valid) {
      return { success: false, error: passkeyCheck.error };
    }

    const allowedRoles: UserRole[] = ["customer", "vip_client", "admin", "super_admin"];
    if (!allowedRoles.includes(params.newRole)) {
      return { success: false, error: "نوع الصلاحية غير صالح." };
    }

    const { data: updatedProfile, error: updateError } = await (supabase.from("profiles") as any)
      .update({
        role: params.newRole,
        updated_at: new Date().toISOString(),
      })
      .eq("id", sanitizeText(params.targetUserId, 80))
      .select("id, full_name, email, role")
      .single();

    if (updateError) {
      return { success: false, error: "تعذر تحديث الصلاحية في قاعدة البيانات." };
    }

    await (supabase.from("security_audit_logs") as any).insert({
      performed_by: user.id,
      target_user: params.targetUserId,
      action_type: params.newRole === "customer" ? "ROLE_REVOKED" : "ROLE_PROMOTED",
      metadata: {
        targetEmail: sanitizeText(params.targetEmail, 160),
        newRole: params.newRole,
        performerId: user.id,
        timestamp: new Date().toISOString(),
      },
    });

    return {
      success: true,
      updatedProfile,
      message: "تم تحديث صلاحية المستخدم وتوثيق العملية في سجل التدقيق.",
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || "غير مصرح بتنفيذ هذا الإجراء.",
    };
  }
}

export async function fetchAuditLogs(): Promise<{ success: boolean; logs: SecurityAuditRecord[] }> {
  try {
    const { supabase } = await requireSuperAdminSession();
    const { data, error } = await (supabase.from("security_audit_logs") as any)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);

    if (error || !data) {
      return { success: false, logs: [] };
    }
    return { success: true, logs: data };
  } catch {
    return { success: false, logs: [] };
  }
}

export async function fetchUsersForDelegation(
  searchQuery = ""
): Promise<{ success: boolean; users: any[] }> {
  try {
    const { supabase } = await requireSuperAdminSession();
    let query = (supabase.from("profiles") as any)
      .select("id, full_name, email, phone, role, created_at")
      .limit(20);

    const safeSearch = sanitizeText(searchQuery, 80).replace(/[,%().*]/g, "");
    if (safeSearch) {
      query = query.or(
        `full_name.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%`
      );
    }

    const { data, error } = await query;
    if (error || !data) {
      return { success: false, users: [] };
    }
    return { success: true, users: data };
  } catch {
    return { success: false, users: [] };
  }
}
