"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Phone,
  Mail,
  MapPin,
  ShieldCheck,
  CreditCard,
  Truck,
  Sparkles,
  ArrowUpLeft,
  Lock,
  Clock,
  Award,
  Send,
} from "lucide-react";
import { INSTRUCTOR_INFO } from "@/data/mockData";
import { useSiteContent } from "@/context/SiteContentContext";
import { getAssetPath } from "@/lib/utils";

export default function Footer() {
  const { content } = useSiteContent();
  const contactPhone = content.hero.phone || INSTRUCTOR_INFO.phone;
  const contactPhoneRaw = contactPhone.replace(/\s+/g, "");
  const contactEmail = content.hero.email || INSTRUCTOR_INFO.email;
  const contactLocation = content.hero.location || INSTRUCTOR_INFO.location;
  const contactWhatsapp = content.hero.whatsappNumber || INSTRUCTOR_INFO.whatsappNumber;
  const accreditation = content.hero.accreditation || INSTRUCTOR_INFO.accreditation;
  const slogan = content.hero.slogan || INSTRUCTOR_INFO.slogan;

  return (
    <footer id="contact" className="bg-brand-dark-950 border-t border-white/[0.07] relative pt-16 pb-28 lg:pb-12 font-ibm" dir="rtl">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-white/[0.07] text-right">
          {/* Col 1: Brand & Accreditation */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl overflow-hidden bg-black border border-brand-amber-500/40 p-0.5 flex items-center justify-center shrink-0">
                <img
                  src={getAssetPath("/images/logo.jpg")}
                  alt="أحمد الشوا - الشعار الرسمي"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-alexandria font-bold text-[#F5F2EB] text-base leading-snug">أحمد الشوا</h3>
                <p className="text-xs text-brand-amber-300 font-medium">{INSTRUCTOR_INFO.title}</p>
              </div>
            </div>

            <p className="text-xs text-stone-300 font-medium">
              &quot;{slogan}&quot;
            </p>

            <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
              منصة استشارية وتدريبية متخصصة في التسويق الرقمي وتطوير المبيعات وبناء المشاريع في السوق السعودي.
            </p>

            <div className="space-y-2 pt-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-brand-dark-900 text-stone-300 border border-white/[0.08]">
                <ShieldCheck className="w-3.5 h-3.5 text-brand-amber-400 shrink-0" />
                <span>وثيقة عمل حر معتمدة</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-[11px] font-medium bg-brand-dark-900 text-brand-amber-300 border border-white/[0.08]">
                <Award className="w-3.5 h-3.5 text-brand-amber-400 shrink-0" />
                <span>{accreditation}</span>
              </div>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-4">
            <h4 className="font-alexandria font-bold text-white text-base flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-amber-400" />
              أقسام المنصة
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-slate-300">
              <li>
                <Link href="/#about" className="hover:text-brand-amber-300 transition-colors flex items-center gap-2">
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500" />
                  عن المستشار والخبرات
                </Link>
              </li>
              <li>
                <Link href="/#books" className="hover:text-brand-amber-300 transition-colors flex items-center gap-2">
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500" />
                  الكتب الحصرية المطبوعة
                </Link>
              </li>
              <li>
                <Link href="/#courses" className="hover:text-brand-amber-300 transition-colors flex items-center gap-2">
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500" />
                  الدورات التدريبية المعتمدة
                </Link>
              </li>
              <li>
                <Link href="/#services" className="hover:text-brand-amber-300 transition-colors flex items-center gap-2">
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500" />
                  الخدمات التسويقية (سوشل ميديا، إعلانات، كتب، عيادات)
                </Link>
              </li>
              <li>
                <Link href="/#media" className="hover:text-brand-amber-300 transition-colors flex items-center gap-2">
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500" />
                  الظهور الإعلامي (العربية وبانوراما FM)
                </Link>
              </li>
              <li>
                <Link href="/#booking" className="hover:text-brand-amber-300 transition-colors flex items-center gap-2">
                  <ArrowUpLeft className="w-3.5 h-3.5 text-slate-500" />
                  حجز جلسة استشارية (حضورية / Zoom)
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Contact Info & Jeddah Location */}
          <div className="space-y-4">
            <h4 className="font-alexandria font-bold text-white text-base flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-emerald-400" />
              معلومات الاتصال والمقر
            </h4>
            <ul className="space-y-3 text-xs sm:text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-brand-emerald-400 shrink-0 mt-1" />
                <span>{contactLocation}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-brand-amber-400 shrink-0" />
                <a href={`tel:${contactPhoneRaw}`} dir="ltr" className="hover:text-white transition-colors font-medium">
                  {contactPhone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand-emerald-400 shrink-0" />
                <a href={`mailto:${contactEmail}`} className="hover:text-white transition-colors font-medium">
                  {contactEmail}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-brand-amber-400 shrink-0" />
                <span>متاح للمواعيد والاستشارات: السبت - الخميس</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Official Social Handles & Policies */}
          <div className="space-y-4">
            <h4 className="font-alexandria font-bold text-white text-base flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-brand-amber-400" />
              الحسابات الرسمية
            </h4>
            <div className="flex items-center gap-2 flex-wrap">
              {/* Instagram */}
              <a
                href={INSTRUCTOR_INFO.socials.instagram}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border border-white/10 flex items-center gap-1.5 transition-colors text-xs font-semibold"
              >
                <span>إنستغرام</span>
              </a>

              {/* Threads */}
              <a
                href={INSTRUCTOR_INFO.socials.threads}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border border-white/10 flex items-center gap-1.5 transition-colors text-xs font-semibold"
              >
                <span>ثريدز</span>
              </a>

              {/* Snapchat */}
              <a
                href={INSTRUCTOR_INFO.socials.snapchat}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 flex items-center gap-1.5 transition-colors text-xs font-semibold"
              >
                <span>سناب شات</span>
              </a>

              {/* WhatsApp Direct */}
              <a
                href={`https://wa.me/${contactWhatsapp}`}
                target="_blank"
                rel="noreferrer"
                className="w-full px-3 py-2 rounded-xl bg-brand-emerald-600/30 text-brand-emerald-400 border border-brand-emerald-500/40 flex items-center justify-center gap-2 hover:bg-brand-emerald-600/50 transition-colors text-xs font-bold"
              >
                <Send className="w-3.5 h-3.5" />
                <span>محادثة واتساب مباشرة</span>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <span className="px-3 py-1.5 rounded-lg bg-brand-dark-900 border border-white/[0.08] text-brand-emerald-300 font-medium text-xs">
              الحجز والطلب المباشر عبر الواتساب
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-brand-dark-900 border border-white/[0.08] text-stone-200 font-medium text-xs">
              جدة وجميع مناطق المملكة
            </span>
          </div>

          <p className="text-center sm:text-right text-xs">
            جميع الحقوق محفوظة © 2026 المستشار أحمد الشوا
          </p>
        </div>
      </div>
    </footer>
  );
}
