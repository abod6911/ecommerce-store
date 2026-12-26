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
import { sanitizeSafeUrl } from "@/lib/security";

export default function Footer() {
  const { content } = useSiteContent();
  const brandName = content.settings?.brandName || "أحمد الشوا";
  const brandTitle = content.settings?.brandTitle || INSTRUCTOR_INFO.title;
  const workingHours = content.settings?.workingHours || "متاح للمواعيد والاستشارات: السبت - الخميس";
  const footerDescription =
    content.settings?.footerDescription ||
    "منصة استشارية وتدريبية متخصصة في التسويق الرقمي وتطوير المبيعات وبناء المشاريع في السوق السعودي.";
  const socials = content.socials || INSTRUCTOR_INFO.socials;
  const contactPhone = content.hero.phone || INSTRUCTOR_INFO.phone;
  const contactPhoneRaw = contactPhone.replace(/\s+/g, "");
  const contactEmail = content.hero.email || INSTRUCTOR_INFO.email;
  const contactLocation = content.hero.location || INSTRUCTOR_INFO.location;
  const contactWhatsapp = content.hero.whatsappNumber || INSTRUCTOR_INFO.whatsappNumber;
  const accreditation = content.hero.accreditation || INSTRUCTOR_INFO.accreditation;
  const slogan = content.hero.slogan || INSTRUCTOR_INFO.slogan;
  const copyrightYear = Math.max(2026, new Date().getFullYear());

  const socialLinks = [
    { key: "instagram", label: "إنستغرام", href: socials.instagram, style: "bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border-white/10" },
    { key: "threads", label: "ثريدز", href: socials.threads, style: "bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border-white/10" },
    { key: "snapchat", label: "سناب شات", href: socials.snapchat, style: "bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-300 border-yellow-500/30" },
    { key: "twitter", label: "إكس (تويتر)", href: content.socials?.twitter || "", style: "bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border-white/10" },
    { key: "tiktok", label: "تيك توك", href: content.socials?.tiktok || "", style: "bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border-white/10" },
    { key: "youtube", label: "يوتيوب", href: content.socials?.youtube || "", style: "bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border-white/10" },
    { key: "linkedin", label: "لينكدإن", href: content.socials?.linkedin || "", style: "bg-white/5 hover:bg-brand-emerald-500/20 text-slate-300 hover:text-brand-emerald-300 border-white/10" },
  ]
    .map((item) => ({ ...item, href: sanitizeSafeUrl(item.href, "") }))
    .filter((item) => Boolean(item.href));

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
                <h3 className="font-alexandria font-bold text-[#F5F2EB] text-base leading-snug">{brandName}</h3>
                <p className="text-xs text-brand-amber-300 font-medium">{brandTitle}</p>
              </div>
            </div>

            <p className="text-xs text-stone-300 font-medium">
              &quot;{slogan}&quot;
            </p>

            <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
              {footerDescription}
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
                <span>{workingHours}</span>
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
              {socialLinks.map((social) => (
                <a
                  key={social.key}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-3 py-2 rounded-xl border flex items-center gap-1.5 transition-colors text-xs font-semibold ${social.style}`}
                >
                  <span>{social.label}</span>
                </a>
              ))}

              {/* WhatsApp Direct */}
              <a
                href={`https://wa.me/${contactWhatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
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
            جميع الحقوق محفوظة © {copyrightYear} المستشار {brandName}
          </p>
        </div>
      </div>
    </footer>
  );
}
