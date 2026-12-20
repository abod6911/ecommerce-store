import React from "react";
import Link from "next/link";
import { Home, ShoppingBag, MessageCircle } from "lucide-react";
import { INSTRUCTOR_INFO } from "@/data/mockData";

export default function NotFound() {
  return (
    <div
      className="min-h-[75vh] bg-brand-dark-950 flex items-center justify-center px-4 py-24 font-ibm text-center"
      dir="rtl"
    >
      <div className="max-w-lg w-full rounded-3xl bg-brand-dark-850/90 border border-brand-amber-500/30 p-8 sm:p-10 space-y-6 shadow-2xl">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-brand-dark-950 border border-brand-amber-500/40 font-alexandria font-black text-3xl text-brand-amber-300 mx-auto">
          404
        </div>

        <div className="space-y-2">
          <h1 className="font-alexandria font-bold text-2xl sm:text-3xl text-[#F5F2EB]">
            الصفحة غير موجودة
          </h1>
          <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
            عذراً، الرابط الذي تحاول الوصول إليه غير متوفر أو تم نقله. يمكنك العودة للرئيسية أو تصفح المتجر والدورات.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Home className="w-4 h-4" />
            <span>العودة للرئيسية</span>
          </Link>

          <Link
            href="/store"
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-brand-dark-900 hover:bg-brand-dark-800 text-[#F5F2EB] border border-white/15 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <ShoppingBag className="w-4 h-4 text-brand-amber-400" />
            <span>تصفح المتجر</span>
          </Link>

          <a
            href={`https://wa.me/${INSTRUCTOR_INFO.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-brand-emerald-600/20 hover:bg-brand-emerald-600/30 text-brand-emerald-300 border border-brand-emerald-500/35 font-semibold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>واتساب</span>
          </a>
        </div>
      </div>
    </div>
  );
}
