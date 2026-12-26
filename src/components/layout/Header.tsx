"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSiteContent } from "@/context/SiteContentContext";
import { getAssetPath } from "@/lib/utils";
import MobileMenuTrigger from "@/components/navigation/MobileMenuTrigger";
import MobileNavDrawer from "@/components/navigation/MobileNavDrawer";

export default function Header() {
  const { itemCount, setIsCartOpen } = useCart();
  const { content } = useSiteContent();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const brandName = content.settings?.brandName || "أحمد الشوا";
  const brandTitle = content.settings?.brandTitle || "مستشار ومدرب تسويق رقمي";
  const brandBadge = content.settings?.brandBadge || "TVTC معتمد";
  const showPauseBanner = Boolean(
    content.settings?.sitePaused && content.settings?.pauseBannerText?.trim()
  );

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-brand-dark-950/95 backdrop-blur-xl border-b border-white/[0.07] font-ibm" dir="rtl">
      {showPauseBanner && (
        <div className="bg-brand-amber-500/15 border-b border-brand-amber-500/30 px-4 py-1.5 text-center text-[11px] sm:text-xs font-semibold text-brand-amber-200">
          {content.settings.pauseBannerText}
        </div>
      )}
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-10">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 shrink-0 group">
            <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl overflow-hidden bg-black border border-brand-amber-500/40 flex items-center justify-center p-0.5 shrink-0">
              <img
                src={getAssetPath("/images/logo.jpg")}
                alt="أحمد الشوا - الشعار الرسمي"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col text-right">
              <div className="flex items-center gap-2">
                <span className="font-alexandria font-bold text-[#F5F2EB] text-sm sm:text-base group-hover:text-brand-amber-300 transition-colors whitespace-nowrap">
                  {brandName}
                </span>
                {brandBadge && (
                  <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-brand-dark-850 text-brand-amber-300 border border-brand-amber-500/25 whitespace-nowrap">
                    {brandBadge}
                  </span>
                )}
              </div>
              <span className="text-[10px] sm:text-[11px] text-stone-400 font-normal whitespace-nowrap hidden xs:block">
                {brandTitle}
              </span>
            </div>
          </Link>

          {/* 2. Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs xl:text-[13px] font-semibold text-slate-200 min-w-0">
            <Link
              href="/"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              الرئيسية
            </Link>
            <Link
              href="/#about"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              نبذة
            </Link>
            <Link
              href="/#books"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              الكتب
            </Link>
            <Link
              href="/#courses"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              الدورات
            </Link>
            <Link
              href="/#services"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              الخدمات
            </Link>
            <Link
              href="/#booking"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              الاستشارات
            </Link>
            <Link
              href="/#media"
              className="hover:text-brand-amber-300 transition-colors py-1 whitespace-nowrap border-b-2 border-transparent hover:border-brand-amber-400"
            >
              الإعلام
            </Link>
          </nav>

          {/* 3. Actions: Cart + Booking CTA + Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Cart Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              aria-label="سلة الشراء"
              className="relative p-2 sm:p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 transition-colors shrink-0"
            >
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-brand-amber-400" />
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-brand-amber-500 text-[#070909] text-[10px] font-bold flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>

            {/* Booking CTA Button (Desktop) */}
            <Link
              href="/#booking"
              className="hidden sm:inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs sm:text-sm whitespace-nowrap transition-colors shrink-0"
            >
              <span>احجز استشارتك</span>
            </Link>

            {/* Animated Morphing Mobile Menu Trigger Button (Always visible on mobile) */}
            <div className="lg:hidden shrink-0">
              <MobileMenuTrigger
                isOpen={mobileMenuOpen}
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* High-End RTL Animated Mobile Navigation Drawer */}
      <MobileNavDrawer
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />
    </header>
  );
}
