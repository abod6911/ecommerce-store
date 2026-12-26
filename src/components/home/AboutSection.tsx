"use client";

import React from "react";
import Link from "next/link";
import {
  Award,
  ShieldCheck,
  ArrowUpLeft,
  GraduationCap,
  MapPin,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import { useSiteContent } from "@/context/SiteContentContext";
import { getAssetPath } from "@/lib/utils";

export default function AboutSection() {
  const { content } = useSiteContent();
  const { hero, settings } = content;
  const aboutImage = settings?.aboutImage || "/images/ahmed-alshawa-about.jpg";
  const brandName = settings?.brandName || "أحمد الشوا";

  return (
    <section
      id="about"
      className="py-16 sm:py-20 bg-brand-dark-900 border-t border-white/[0.06] relative overflow-hidden font-ibm"
      dir="rtl"
    >
      {/* Subtle architectural top glow */}
      <div className="absolute inset-x-0 top-0 h-48 bg-luxury-radial pointer-events-none" />

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Portrait Column (5 Cols) */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto max-w-md lg:max-w-full rounded-2xl bg-gradient-to-b from-brand-dark-850 to-brand-dark-950 border border-brand-amber-500/30 p-3 sm:p-4 shadow-card-luxury overflow-hidden">
              {/* Top champagne hairline */}
              <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-brand-amber-500/60 to-transparent" />

              <div className="relative aspect-[4/4.6] rounded-xl overflow-hidden bg-brand-dark-950">
                <img
                  src={getAssetPath(aboutImage)}
                  alt={brandName}
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                  decoding="async"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-brand-dark-950/85 via-transparent to-transparent" />

                {/* Refined bottom accreditation overlay */}
                <div className="absolute bottom-3 right-3 left-3 p-3.5 rounded-xl bg-brand-dark-950/90 backdrop-blur-md border border-brand-amber-500/25 flex items-center gap-3 text-right">
                  <div className="w-9 h-9 rounded-lg bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 text-brand-amber-400" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-brand-amber-300 block">
                      اعتماد تدريبي رسمي
                    </span>
                    <p className="text-xs text-[#F5F2EB] font-medium truncate">
                      {hero.accreditation}
                    </p>
                  </div>
                </div>
              </div>

              {/* Compact Executive Credentials Strip */}
              <div className="grid grid-cols-3 gap-2 pt-3.5 text-center">
                <div className="p-2.5 rounded-xl bg-brand-dark-900/90 border border-white/[0.06]">
                  <span className="font-cairo font-bold text-sm text-brand-amber-300 block">+20 عاماً</span>
                  <span className="text-[10px] text-stone-400 block">خبرة عملية</span>
                </div>
                <div className="p-2.5 rounded-xl bg-brand-dark-900/90 border border-white/[0.06]">
                  <span className="font-cairo font-bold text-sm text-brand-emerald-300 block">TVTC</span>
                  <span className="text-[10px] text-stone-400 block">مدرب معتمد</span>
                </div>
                <div className="p-2.5 rounded-xl bg-brand-dark-900/90 border border-white/[0.06]">
                  <span className="font-cairo font-bold text-sm text-[#F5F2EB] block">جدة / Zoom</span>
                  <span className="text-[10px] text-stone-400 block">حضوري وعن بُعد</span>
                </div>
              </div>
            </div>
          </div>

          {/* Editorial Bio Column (7 Cols) */}
          <div className="lg:col-span-7 space-y-6 text-right">
            <div className="space-y-3.5">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-brand-dark-850 border border-brand-amber-500/25 text-xs font-semibold text-brand-amber-300">
                <GraduationCap className="w-4 h-4 text-brand-amber-400 shrink-0" />
                <span>نبذة عن المستشار أحمد الشوا</span>
              </div>

              <h2 className="font-alexandria font-bold text-2xl sm:text-3xl lg:text-4xl text-[#F5F2EB] leading-[1.4]">
                خبرة تتجاوز <span className="gold-text-gradient">عشرين عاماً</span> في التسويق والتدريب
              </h2>

              {/* Signature Slogan with vertical champagne bar */}
              <blockquote className="border-r-2 border-brand-amber-500 pr-4 py-1 text-base sm:text-lg text-brand-amber-300 font-semibold">
                &quot;{hero.slogan}&quot;
              </blockquote>

              <p className="text-sm sm:text-base text-stone-300 leading-[1.9]">
                {hero.aboutBio}
              </p>
            </div>

            {/* 4-Card Executive Pillars Grid (Responsive 1 col mobile -> 2 cols tablet/desktop) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="relative p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-brand-dark-850 to-brand-dark-950 border border-brand-emerald-500/20 hover:border-brand-amber-500/35 transition-colors space-y-2 overflow-hidden">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center text-brand-amber-400 shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <h3 className="font-cairo font-bold text-xs sm:text-sm text-[#F5F2EB]">
                    التأهيل والاعتماد المهني
                  </h3>
                </div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  برامج تدريبية معتمدة ومتوافقة مع معايير المؤسسة العامة للتدريب التقني والمهني.
                </p>
              </div>

              <div className="relative p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-brand-dark-850 to-brand-dark-950 border border-brand-emerald-500/20 hover:border-brand-amber-500/35 transition-colors space-y-2 overflow-hidden">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center text-brand-emerald-300 shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <h3 className="font-cairo font-bold text-xs sm:text-sm text-[#F5F2EB]">
                    حضورياً في جدة وعن بُعد
                  </h3>
                </div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  استشارات مباشرة في مدينة جدة واستشارات مرئية عن بُعد لجميع مناطق المملكة والخليج.
                </p>
              </div>

              <div className="relative p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-brand-dark-850 to-brand-dark-950 border border-brand-emerald-500/20 hover:border-brand-amber-500/35 transition-colors space-y-2 overflow-hidden">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center text-brand-amber-400 shrink-0">
                    <Briefcase className="w-4 h-4" />
                  </div>
                  <h3 className="font-cairo font-bold text-xs sm:text-sm text-[#F5F2EB]">
                    حلول تسويقية تنفيذية
                  </h3>
                </div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  إدارة حسابات السوشل ميديا، الحملات الإعلانية، تسويق كتب المؤلفين، وتسويق العيادات.
                </p>
              </div>

              <div className="relative p-4 sm:p-5 rounded-2xl bg-gradient-to-b from-brand-dark-850 to-brand-dark-950 border border-brand-emerald-500/20 hover:border-brand-amber-500/35 transition-colors space-y-2 overflow-hidden">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center text-brand-emerald-300 shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                  <h3 className="font-cairo font-bold text-xs sm:text-sm text-[#F5F2EB]">
                    منهجية عملية واضحة
                  </h3>
                </div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  توصيات تطبيقية وخطط عمل مباشرة تناسب طبيعة السوق السعودي وتطلعات رواد الأعمال.
                </p>
              </div>
            </div>

            {/* CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                href="/#booking"
                className="px-7 py-3.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>حجز استشارة الآن</span>
                <ArrowUpLeft className="w-4 h-4" />
              </Link>

              <Link
                href="/#media"
                className="px-6 py-3.5 rounded-xl bg-brand-dark-850 hover:bg-brand-dark-800 text-stone-200 border border-white/15 hover:border-brand-amber-500/35 text-xs sm:text-sm font-semibold flex items-center justify-center transition-colors whitespace-nowrap"
              >
                <span>اللقاءات الإعلامية</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
