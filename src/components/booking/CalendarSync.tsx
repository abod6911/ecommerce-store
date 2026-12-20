"use client";

import React, { useState } from "react";
import {
  Calendar as CalendarIcon,
  Copy,
  Check,
  Download,
  ExternalLink,
  Video,
  Clock,
  MapPin,
  Sparkles,
  Bell
} from "lucide-react";

interface CalendarSyncProps {
  sessionTitle: string;
  deliveryType: "IN_PERSON" | "ONLINE_ZOOM";
  deliveryLabel: string;
  dateStr: string;
  isoDate?: string;
  timeSlot: string;
  zoomLink?: string;
  clientName: string;
}

export default function CalendarSync({
  sessionTitle,
  deliveryType,
  deliveryLabel,
  dateStr,
  isoDate,
  timeSlot,
  zoomLink,
  clientName,
}: CalendarSyncProps) {
  const [copiedZoom, setCopiedZoom] = useState(false);

  const handleCopyZoom = () => {
    if (!zoomLink) return;
    navigator.clipboard.writeText(zoomLink);
    setCopiedZoom(true);
    setTimeout(() => setCopiedZoom(false), 2500);
  };

  // Convert isoDate (YYYY-MM-DD) + Arabic timeSlot ("04:30 م") to ICS UTC-less floating start/end
  const buildIcsDateRange = () => {
    const baseDate = isoDate ? isoDate.replace(/-/g, "") : new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const match = timeSlot.match(/(\d{1,2}):(\d{2})/);
    let hour = match ? parseInt(match[1], 10) : 11;
    const min = match ? parseInt(match[2], 10) : 0;
    if (timeSlot.includes("م") && hour < 12) hour += 12;
    if (timeSlot.includes("ص") && hour === 12) hour = 0;
    const pad = (n: number) => String(n).padStart(2, "0");
    const endHour = Math.min(23, hour + 2);
    return {
      start: `${baseDate}T${pad(hour)}${pad(min)}00`,
      end: `${baseDate}T${pad(endHour)}${pad(min)}00`,
    };
  };

  // Generate Google Calendar Link
  const generateGoogleCalendarUrl = () => {
    const { start, end } = buildIcsDateRange();
    const title = encodeURIComponent(`استشارة: ${sessionTitle} مع المستشار أحمد الشوا`);
    const details = encodeURIComponent(
      `جلسة استشارية خاصة مع المستشار ومدرب التسويق أحمد الشوا.\n\nالمستفيد: ${clientName}\nالنوع: ${deliveryLabel}\nالموعد: ${dateStr} - ${timeSlot}${zoomLink ? `\nرابط اللقاء: ${zoomLink}` : "\nسيتم إرسال تفاصيل القاعة / الرابط عبر الواتساب."}`
    );
    const location = encodeURIComponent(
      deliveryType === "IN_PERSON" ? "مقر مكتب المستشار أحمد الشوا - جدة" : zoomLink || "Zoom (يُرسل عبر الواتساب)"
    );
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&ctz=Asia/Riyadh&details=${details}&location=${location}`;
  };

  // Download real .ics File with valid DTSTART/DTEND
  const handleDownloadICS = () => {
    const { start, end } = buildIcsDateRange();
    const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//Ahmed Alshawa//Consultation Booking//AR
CALSCALE:GREGORIAN
BEGIN:VEVENT
DTSTART;TZID=Asia/Riyadh:${start}
DTEND;TZID=Asia/Riyadh:${end}
SUMMARY:استشارة: ${sessionTitle} - أحمد الشوا
DESCRIPTION:جلسة استشارية خاصة مع المستشار أحمد الشوا للعميل ${clientName}. ${deliveryLabel}.
LOCATION:${deliveryType === "IN_PERSON" ? "مكتب المستشار أحمد الشوا - جدة" : zoomLink || "Zoom"}
STATUS:CONFIRMED
END:VEVENT
END:VCALENDAR`;

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `consultation-ahmed-alshawa.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 rounded-2xl bg-brand-dark-900 border border-brand-emerald-500/30 p-5 sm:p-6 text-right">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <span className="text-xs font-bold text-brand-emerald-300 flex items-center gap-1.5">
          <CalendarIcon className="w-4 h-4 text-brand-amber-400" />
          مزامنة الموعد والقاعة الافتراضية
        </span>
        <span className="px-2.5 py-0.5 rounded-full bg-brand-amber-400/10 text-brand-amber-300 text-[10px] font-bold border border-brand-amber-400/30">
          تأكيد فوري
        </span>
      </div>

      {/* Meeting Link or In-Person Address Box */}
      {deliveryType === "ONLINE_ZOOM" ? (
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-semibold flex items-center gap-1.5 text-white">
              <Video className="w-4 h-4 text-brand-emerald-400" />
              رابط قاعة Zoom المخصصة للجلسة:
            </span>
            {zoomLink && (
              <button
                type="button"
                onClick={handleCopyZoom}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-brand-amber-300 text-[11px] font-bold flex items-center gap-1 transition-colors"
              >
                {copiedZoom ? <Check className="w-3.5 h-3.5 text-brand-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedZoom ? "تم النسخ بنجاح" : "نسخ الرابط"}</span>
              </button>
            )}
          </div>
          {zoomLink ? (
            <div className="font-mono text-xs text-brand-emerald-300 truncate bg-brand-dark-950 p-2.5 rounded-lg border border-white/5 select-all">
              {zoomLink}
            </div>
          ) : (
            <p className="text-xs text-stone-300 leading-relaxed bg-brand-dark-950 p-3 rounded-lg border border-white/5">
              سيصلك رابط قاعة Zoom الرسمي فور تأكيد الموعد مع فريق المستشار عبر الواتساب.
            </p>
          )}
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-black/40 border border-white/10 space-y-1 text-xs">
          <div className="flex items-center gap-1.5 text-brand-amber-300 font-bold">
            <MapPin className="w-4 h-4 shrink-0" />
            <span>مقر اللقاء الحضوري (جدة):</span>
          </div>
          <p className="text-slate-300 leading-relaxed text-[11px]">
            سيتم إرسال موقع المكتب الدقيق (Google Maps) وتفاصيل الدخول فور تأكيد الموعد عبر الواتساب.
          </p>
        </div>
      )}

      {/* Calendar Buttons (Google Calendar & Apple/Outlook .ics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
        <a
          href={generateGoogleCalendarUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 hover:text-white flex items-center justify-center gap-2 transition-colors"
        >
          <CalendarIcon className="w-4 h-4 text-brand-amber-400 shrink-0" />
          <span>إضافة إلى تقويم Google</span>
          <ExternalLink className="w-3 h-3 text-slate-500 shrink-0" />
        </a>

        <button
          type="button"
          onClick={handleDownloadICS}
          className="py-3 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-slate-200 hover:text-white flex items-center justify-center gap-2 transition-colors"
        >
          <Download className="w-4 h-4 text-brand-emerald-400 shrink-0" />
          <span>تحميل ملف Calendar (.ics)</span>
        </button>
      </div>

      {/* Automated WhatsApp Reminder Badge */}
      <div className="p-3 rounded-xl bg-brand-emerald-500/10 border border-brand-emerald-500/20 flex items-center gap-2 text-[11px] text-brand-emerald-300">
        <Bell className="w-4 h-4 text-brand-amber-400 shrink-0" />
        <span>
          سيتم إرسال تذكير بالموعد عبر الواتساب على الرقم المسجل قبل الجلسة.
        </span>
      </div>
    </div>
  );
}
