"use client";

import React, { useState } from "react";
import { AdminProvider, useAdmin } from "@/context/AdminContext";
import AdminSidebar from "@/components/admin/AdminSidebar";
import {
  Lock,
  KeyRound,
  ShieldCheck,
  ArrowLeft,
  Eye,
  EyeOff,
  Menu,
  Mail,
} from "lucide-react";
import { motion } from "framer-motion";
import { useSupabaseAuth } from "@/context/SupabaseAuthContext";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { getAssetPath } from "@/lib/utils";

function AdminAuthGuard({ children }: { children: React.ReactNode }) {
  const { isAdminAuthenticated, authenticateAdmin } = useAdmin();
  const { isAdmin: isSupabaseAdmin, signIn } = useSupabaseAuth();
  const [passInput, setPassInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // In cloud mode, only verified Supabase admin sessions unlock the panel
  const isUnlocked = isSupabaseConfigured ? isSupabaseAdmin : isAdminAuthenticated;

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    if (isSupabaseConfigured) {
      const res = await signIn(emailInput.trim(), passInput);
      setIsSubmitting(false);
      if (!res.success) {
        setErrorMsg(res.error || "بيانات الدخول غير صحيحة أو الحساب لا يملك صلاحية الإدارة.");
      }
      return;
    }

    const success = await authenticateAdmin(passInput);
    setIsSubmitting(false);
    if (!success) {
      setErrorMsg("كلمة المرور غير صحيحة أو تم حظر المحاولات مؤقتاً لحماية اللوحة.");
    }
  };

  if (!isUnlocked) {
    return (
      <div
        className="min-h-screen bg-brand-dark-950 flex items-center justify-center p-4 font-ibm text-right relative overflow-hidden"
        dir="rtl"
      >
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-brand-emerald-500/10 rounded-full blur-[140px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="relative w-full max-w-md rounded-2xl bg-brand-dark-900 border border-white/15 p-6 sm:p-8 shadow-2xl space-y-6"
        >
          <div className="text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-black border border-brand-amber-500/40 p-0.5 mx-auto flex items-center justify-center">
              <img
                src={getAssetPath("/images/logo.jpg")}
                alt="أحمد الشوا"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="font-alexandria font-bold text-lg text-[#F5F2EB]">
                لوحة التحكم الخاصة
              </h1>
              <p className="text-xs text-brand-emerald-400 mt-0.5">
                منصة المستشار أحمد الشوا
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400 text-center font-medium">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleUnlock} className="space-y-4">
            {isSupabaseConfigured && (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 block">
                  البريد الإلكتروني للمدير
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute top-3.5 right-3.5 pointer-events-none" />
                  <input
                    type="email"
                    required
                    autoComplete="username"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (errorMsg) setErrorMsg("");
                    }}
                    placeholder="name@domain.com"
                    dir="ltr"
                    className="w-full pr-10 pl-3 py-3 rounded-xl bg-brand-dark-950 border border-white/15 text-sm text-[#F5F2EB] focus:outline-none focus:ring-2 focus:ring-brand-emerald-500 transition-all"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">
                {isSupabaseConfigured
                  ? "كلمة المرور السحابية"
                  : "كلمة مرور لوحة التحكم"}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-500 absolute top-3.5 right-3.5 pointer-events-none" />
                <input
                  type={showPass ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  maxLength={64}
                  value={passInput}
                  onChange={(e) => {
                    setPassInput(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="أدخل كلمة المرور..."
                  className="w-full pr-10 pl-10 py-3 rounded-xl bg-brand-dark-950 border border-white/15 text-sm font-mono text-brand-amber-300 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-3 top-3 text-slate-400 hover:text-white transition-colors"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <span className="text-[11px] text-slate-400 block text-center pt-1">
                {isSupabaseConfigured
                  ? "محمي بتسجيل دخول Supabase وصلاحيات المدير على قاعدة البيانات"
                  : "وضع المعاينة المحلي — تحقق PBKDF2-SHA256 مع قفل تلقائي بعد 30 دقيقة"}
              </span>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Lock className="w-4 h-4 shrink-0 text-slate-950" />
              <span>{isSubmitting ? "جاري التحقق..." : "دخول لوحة التحكم"}</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          </form>

          <div className="pt-3 border-t border-white/10 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-emerald-400 shrink-0" />
            <span>بوابة خاصة غير مفهرسة بمحركات البحث ومقفلة ضد التخمين</span>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark-950 flex font-ibm text-slate-100" dir="rtl">
      <div className="hidden lg:block">
        <AdminSidebar />
      </div>

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative z-10">
            <AdminSidebar onNavigate={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-brand-dark-900 border-b border-white/10">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/15 text-xs font-bold text-white"
            aria-label="فتح قائمة الإدارة"
          >
            <Menu className="w-4 h-4 text-brand-amber-400" />
            <span>قائمة لوحة التحكم</span>
          </button>
          <span className="text-xs font-bold text-brand-amber-300">بوابة الإدارة</span>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminAuthGuard>{children}</AdminAuthGuard>
    </AdminProvider>
  );
}
