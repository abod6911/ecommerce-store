"use client";

import React from "react";

export default function RootGlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="ar" dir="rtl" className="dark">
      <body className="min-h-screen bg-[#050A14] text-[#F5F2EB] flex items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full rounded-2xl bg-[#0C192E] border border-[#5B9BD5]/25 p-8 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-[#081120] border border-[#C8A25A]/40 text-[#E5CA94] flex items-center justify-center mx-auto text-2xl font-bold">
            !
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-[#F5F2EB]">
              حدث خطأ غير متوقع في المنصة
            </h1>
            <p className="text-sm text-stone-300 leading-relaxed">
              نعتذر عن هذا التوقف المؤقت. اضغط على الزر أدناه لإعادة تحميل الصفحة بأمان.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => reset()}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#C8A25A] hover:bg-[#E5CA94] text-[#050A14] font-bold text-sm transition-colors"
            >
              إعادة المحاولة
            </button>
            <a
              href="/"
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#081120] hover:bg-[#11223D] text-[#F5F2EB] border border-white/15 font-semibold text-sm transition-colors"
            >
              العودة للرئيسية
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
