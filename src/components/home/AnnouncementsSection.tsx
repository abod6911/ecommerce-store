"use client";

import React from "react";
import Link from "next/link";
import { Megaphone, Calendar, Clock, MapPin, ArrowUpLeft } from "lucide-react";
import { useSiteContent, AnnouncementItem } from "@/context/SiteContentContext";
import { sanitizeSafeUrl } from "@/lib/security";

const TYPE_LABELS: Record<AnnouncementItem["type"], string> = {
  MEETING: "اجتماع قادم",
  EVENT: "لقاء مباشر",
  COURSE: "إعلان دورة",
  NOTICE: "تنويه هام",
};

export default function AnnouncementsSection() {
  const { content } = useSiteContent();
  const activeAnnouncements = (content.announcements || []).filter((a) => a.isActive);

  if (activeAnnouncements.length === 0) return null;

  return (
    <section
      id="announcements"
      className="py-10 sm:py-12 bg-brand-dark-950 border-t border-brand-amber-500/20 font-ibm"
      dir="rtl"
    >
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand-amber-500/15 border border-brand-amber-500/35 flex items-center justify-center text-brand-amber-400 shrink-0">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-alexandria font-bold text-lg sm:text-xl text-[#F5F2EB]">
                إعلانات المنسق واللقاءات القادمة
              </h2>
            </div>
          </div>
          <span className="text-xs text-stone-400">
            تحديثات رسمية من إدارة المنصة
          </span>
        </div>

        <div
          className={
            activeAnnouncements.length === 1
              ? "grid grid-cols-1"
              : activeAnnouncements.length === 2
              ? "grid grid-cols-1 md:grid-cols-2 gap-5"
              : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          }
        >
          {activeAnnouncements.map((item) => (
            <div
              key={item.id}
              className="relative rounded-2xl bg-gradient-to-br from-brand-dark-850 via-brand-dark-900 to-brand-emerald-950/60 border border-brand-amber-500/30 p-5 sm:p-6 flex flex-col justify-between gap-5 overflow-hidden text-right"
            >
              {/* Top champagne hairline */}
              <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-brand-amber-500/60 to-transparent" />

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-md bg-brand-amber-500/15 border border-brand-amber-500/35 text-brand-amber-300 text-[11px] font-bold">
                    {TYPE_LABELS[item.type] || "إعلان"}
                  </span>

                  {item.dateLabel && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-brand-emerald-300 font-medium">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      <span>{item.dateLabel}</span>
                    </span>
                  )}
                </div>

                <h3 className="font-alexandria font-bold text-base sm:text-lg text-[#F5F2EB] leading-snug">
                  {item.title}
                </h3>

                {item.details && (
                  <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                    {item.details}
                  </p>
                )}

                {(item.timeLabel || item.locationLabel) && (
                  <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.06] text-xs text-stone-400">
                    {item.timeLabel && (
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-brand-amber-400 shrink-0" />
                        <span>{item.timeLabel}</span>
                      </span>
                    )}
                    {item.locationLabel && (
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-emerald-400 shrink-0" />
                        <span>{item.locationLabel}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {item.ctaLabel && (
                <div>
                  <Link
                    href={sanitizeSafeUrl(item.ctaHref, "/#booking")}
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-xs transition-colors"
                  >
                    <span>{item.ctaLabel}</span>
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
