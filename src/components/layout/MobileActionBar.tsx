"use client";

import React from "react";
import Link from "next/link";
import { Calendar, PhoneCall, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { INSTRUCTOR_INFO } from "@/data/mockData";
import { useSiteContent } from "@/context/SiteContentContext";

export default function MobileActionBar() {
  const { itemCount, setIsCartOpen } = useCart();
  const { content } = useSiteContent();
  const whatsappNumber = content.hero.whatsappNumber || INSTRUCTOR_INFO.whatsappNumber;

  const handleWhatsApp = () => {
    const msg = `مرحباً، أود الاستفسار عن استشارات ودورات المستشار أحمد الشوا.`;
    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-brand-dark-950/95 backdrop-blur-xl border-t border-white/[0.08] px-3 py-2.5 font-ibm" dir="rtl">
      <div className="max-w-md mx-auto flex items-center justify-between gap-2">
        {/* WhatsApp Consultation Quick Launcher */}
        <button
          type="button"
          onClick={handleWhatsApp}
          className="flex-1 py-2.5 px-2 rounded-xl bg-brand-dark-850 border border-white/15 text-[#F5F2EB] flex items-center justify-center gap-1.5 text-xs font-semibold active:scale-95 transition-all whitespace-nowrap"
        >
          <PhoneCall className="w-3.5 h-3.5 text-brand-emerald-400 shrink-0" />
          <span>واتساب</span>
        </button>

        {/* Primary Booking CTA */}
        <Link
          href="/#booking"
          className="flex-[1.5] py-2.5 px-3 rounded-xl bg-brand-amber-500 text-[#070909] flex items-center justify-center gap-1.5 text-xs font-bold active:scale-95 transition-all whitespace-nowrap"
        >
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span>احجز جلستك</span>
        </Link>

        {/* Cart Quick Trigger */}
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="relative p-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-stone-300 active:scale-95 transition-all flex items-center justify-center shrink-0"
          aria-label="سلة المشتريات"
        >
          <ShoppingBag className="w-4 h-4 text-brand-amber-300" />
          {itemCount > 0 && (
            <span className="absolute -top-1 -left-1 w-4 h-4 rounded-full bg-brand-amber-500 text-[#070909] font-bold text-[9px] flex items-center justify-center">
              {itemCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
