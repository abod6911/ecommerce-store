"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, RefreshCw, Home } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error boundary caught:", error);
  }, [error]);

  return (
    <div
      className="min-h-[75vh] bg-brand-dark-950 flex items-center justify-center px-4 py-24 font-ibm text-center"
      dir="rtl"
    >
      <div className="max-w-lg w-full rounded-3xl bg-brand-dark-850/90 border border-red-500/30 p-8 sm:p-10 space-y-6 shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <h2 className="font-alexandria font-bold text-xl sm:text-2xl text-[#F5F2EB]">
            حدث خطأ غير متوقع
          </h2>
          <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
            نعتذر عن هذا الخلل المؤقت. يمكنك إعادة المحاولة أو العودة للصفحة الرئيسية.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>

          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-dark-900 hover:bg-brand-dark-800 text-[#F5F2EB] border border-white/15 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>الصفحة الرئيسية</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
