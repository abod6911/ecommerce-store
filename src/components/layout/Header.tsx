"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  User,
  Calendar,
  Sparkles,
  LogOut,
  ChevronDown,
  Package,
  Layers,
  ShieldCheck,
  LayoutDashboard
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useSupabaseAuth } from "@/context/SupabaseAuthContext";
import { getAssetPath } from "@/lib/utils";
import MobileMenuTrigger from "@/components/navigation/MobileMenuTrigger";
import MobileNavDrawer from "@/components/navigation/MobileNavDrawer";

export default function Header() {
  const { itemCount, setIsCartOpen } = useCart();
  const { profile, isAdmin, openAuthModal, signOut } = useSupabaseAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!userDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [userDropdownOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-brand-dark-950/95 backdrop-blur-xl border-b border-white/[0.07] font-ibm" dir="rtl">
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
                  أحمد الشوا
                </span>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-brand-dark-850 text-brand-amber-300 border border-brand-amber-500/25 whitespace-nowrap">
                  TVTC معتمد
                </span>
              </div>
              <span className="text-[10px] sm:text-[11px] text-stone-400 font-normal whitespace-nowrap hidden xs:block">
                مستشار ومدرب تسويق رقمي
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

          {/* 3. Actions: Admin Link + Cart + User Profile / Auth Modal + Booking CTA + Mobile Hamburger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Direct Glowing Admin Badge if Logged In as Admin (Desktop/Tablet) */}
            {isAdmin && (
              <Link
                href="/admin"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-dark-850 border border-brand-amber-500/40 text-brand-amber-300 text-xs font-semibold hover:border-brand-amber-400 transition-colors shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>لوحة الإدارة</span>
              </Link>
            )}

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

            {/* User Profile / Supabase Auth State Dropdown (Desktop) */}
            {profile ? (
              <div ref={dropdownRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white transition-colors"
                >
                  <div className="w-6 h-6 rounded-full bg-gradient-to-r from-brand-amber-400 to-brand-amber-500 text-slate-950 font-black text-[11px] flex items-center justify-center">
                    {profile.fullName.slice(0, 1)}
                  </div>
                  <span className="max-w-[100px] truncate">
                    {profile.fullName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                </button>

                {userDropdownOpen && (
                  <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-brand-dark-900 border border-brand-amber-400/40 p-2 shadow-2xl backdrop-blur-2xl z-50 text-right space-y-1">
                    <div className="p-3 border-b border-white/10 text-xs space-y-0.5">
                      <div className="flex items-center justify-between">
                        <p className="font-bold text-white truncate">{profile.fullName}</p>
                        {isAdmin && (
                          <span className="px-1.5 py-0.5 rounded bg-brand-amber-400 text-slate-950 font-black text-[9px]">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400 font-mono" dir="ltr">
                        {profile.email}
                      </p>
                    </div>

                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-brand-amber-300 font-bold bg-brand-amber-400/10 hover:bg-brand-amber-400/20 transition-colors"
                      >
                        <ShieldCheck className="w-4 h-4 text-brand-amber-400" />
                        <span>بوابة العمليات المركزية</span>
                      </Link>
                    )}

                    <Link
                      href="/account"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-white font-bold bg-white/10 hover:bg-white/15 transition-colors"
                    >
                      <User className="w-4 h-4 text-brand-amber-400" />
                      <span>الملف الشخصي والأمان</span>
                    </Link>

                    <Link
                      href="/account"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <Layers className="w-4 h-4 text-brand-emerald-400" />
                      <span>دوراتي والماستر كلاس</span>
                    </Link>

                    <Link
                      href="/account"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <Calendar className="w-4 h-4 text-brand-amber-400" />
                      <span>حجوزاتي واستشاراتي</span>
                    </Link>

                    <Link
                      href="/account"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                    >
                      <Package className="w-4 h-4 text-brand-emerald-400" />
                      <span>كتبي وشحناتي والفواتير</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setUserDropdownOpen(false);
                        signOut();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-red-400 hover:bg-red-500/10 transition-colors border-t border-white/5 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>تسجيل الخروج</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-semibold whitespace-nowrap transition-colors shrink-0"
              >
                <User className="w-4 h-4 text-brand-emerald-400 shrink-0" />
                <span>تسجيل الدخول</span>
              </button>
            )}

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
