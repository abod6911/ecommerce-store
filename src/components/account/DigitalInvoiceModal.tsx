"use client";

import React, { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import QRCode from "qrcode";
import {
  X,
  Printer,
  Share2,
  ShieldCheck,
  CheckCircle2,
  FileText,
} from "lucide-react";
import { formatSAR, getAssetPath } from "@/lib/utils";
import { INSTRUCTOR_INFO } from "@/data/mockData";

export interface InvoiceData {
  orderNumber: string;
  invoiceNumber: string;
  dateStr: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  city: string;
  items: {
    title: string;
    type: "BOOK" | "COURSE" | "CONSULTATION";
    price: number;
    quantity: number;
  }[];
  subtotal: number;
  vatAmount: number;
  shippingCost: number;
  total: number;
  paymentMethod: string;
  paymentStatus: "PAID" | "PENDING";
  trackingCode?: string;
}

interface DigitalInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceData;
}

export default function DigitalInvoiceModal({
  isOpen,
  onClose,
  invoice,
}: DigitalInvoiceModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    const qrPayload = [
      "منصة المستشار أحمد الشوا",
      `رقم الفاتورة: ${invoice.invoiceNumber}`,
      `رقم الطلب: ${invoice.orderNumber}`,
      `العميل: ${invoice.customerName}`,
      `التاريخ: ${invoice.dateStr}`,
      `الإجمالي: ${invoice.total} ر.س`,
    ].join("\n");

    QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 1,
      errorCorrectionLevel: "M",
      color: {
        dark: "#071612",
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error("QR generation error:", err);
      });

    return () => {
      active = false;
    };
  }, [isOpen, invoice]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const text = [
      `فاتورة رسمية — المستشار أحمد الشوا`,
      `رقم الفاتورة: ${invoice.invoiceNumber}`,
      `رقم الطلب: ${invoice.orderNumber}`,
      `العميل: ${invoice.customerName}`,
      `الإجمالي: ${formatSAR(invoice.total)}`,
    ].join("\n");
    window.open(
      `https://wa.me/${INSTRUCTOR_INFO.whatsappNumber}?text=${encodeURIComponent(text)}`,
      "_blank"
    );
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md font-ibm text-right overflow-y-auto"
        dir="rtl"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          className="relative w-full max-w-2xl max-h-[94vh] flex flex-col rounded-2xl bg-brand-dark-900 border border-brand-amber-500/35 shadow-card-luxury overflow-hidden"
        >
          {/* Top champagne hairline */}
          <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-brand-amber-500 to-transparent shrink-0" />

          {/* Header Action Bar */}
          <div className="flex items-center justify-between p-4 sm:px-6 bg-brand-dark-950 border-b border-white/[0.08] shrink-0 print:hidden">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center text-brand-amber-400">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="font-cairo font-bold text-sm sm:text-base text-[#F5F2EB]">
                الفاتورة الإلكترونية الرسمية
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-3.5 py-2 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] text-xs font-bold flex items-center gap-1.5 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">طباعة / PDF</span>
              </button>

              <button
                type="button"
                onClick={handleWhatsAppShare}
                className="px-3.5 py-2 rounded-xl bg-brand-dark-850 hover:bg-brand-dark-800 text-[#F5F2EB] border border-white/15 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Share2 className="w-3.5 h-3.5 text-brand-emerald-400" />
                <span className="hidden sm:inline">إرسال واتساب</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 text-stone-400 hover:text-white flex items-center justify-center transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Printable Invoice Body */}
          <div
            ref={printRef}
            className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 bg-brand-dark-900 text-[#F5F2EB] print:bg-white print:text-black print:p-4"
          >
            {/* Brand & Invoice Identity */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/[0.08] print:border-gray-300 pb-6">
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-black border border-brand-amber-500/40 p-0.5 flex items-center justify-center shrink-0">
                  <img
                    src={getAssetPath("/images/logo.jpg")}
                    alt="أحمد الشوا"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-0.5">
                  <h4 className="font-cairo font-bold text-lg text-[#F5F2EB] print:text-black">
                    المستشار أحمد الشوا
                  </h4>
                  <p className="text-xs text-brand-emerald-300 print:text-emerald-800 font-medium">
                    مدرب تسويق معتمد — المؤسسة العامة للتدريب التقني والمهني (TVTC)
                  </p>
                  <p className="text-[11px] text-stone-400 print:text-gray-600 font-mono">
                    وثيقة العمل الحر: FL-982145 • جدة، المملكة العربية السعودية
                  </p>
                </div>
              </div>

              <div className="sm:text-left space-y-1.5 shrink-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-brand-emerald-950 text-brand-emerald-300 border border-brand-emerald-500/30 text-xs font-bold print:border-emerald-700 print:text-emerald-800">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{invoice.paymentStatus === "PAID" ? "مؤكدة ومعتمدة" : "قيد التأكيد"}</span>
                </div>
                <p className="text-xs text-brand-amber-300 print:text-black font-mono font-bold">
                  {invoice.invoiceNumber}
                </p>
                <p className="text-[11px] text-stone-400 print:text-gray-600 font-mono">
                  طلب #{invoice.orderNumber}
                </p>
              </div>
            </div>

            {/* Client & Order Metadata */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 sm:p-5 rounded-xl bg-brand-dark-950 border border-white/[0.08] print:bg-gray-50 print:border-gray-300 text-xs">
              <div className="space-y-1.5">
                <span className="text-[10px] text-brand-amber-300 print:text-gray-600 font-bold block">
                  بيانات العميل
                </span>
                <p className="font-bold text-sm text-[#F5F2EB] print:text-black">
                  {invoice.customerName}
                </p>
                <p className="text-stone-300 print:text-gray-700 font-mono" dir="ltr">
                  {invoice.customerPhone}
                </p>
                <p className="text-stone-400 print:text-gray-600">
                  {invoice.city} — {invoice.shippingAddress}
                </p>
              </div>

              <div className="space-y-1.5 sm:text-left">
                <span className="text-[10px] text-brand-amber-300 print:text-gray-600 font-bold block">
                  تفاصيل الطلب والتوصيل
                </span>
                <p className="text-stone-300 print:text-gray-700">
                  <strong className="text-[#F5F2EB] print:text-black">التاريخ:</strong> {invoice.dateStr}
                </p>
                <p className="text-stone-300 print:text-gray-700">
                  <strong className="text-[#F5F2EB] print:text-black">التأكيد:</strong> مباشر عبر الواتساب
                </p>
                {invoice.trackingCode && (
                  <p className="text-stone-300 print:text-gray-700 font-mono">
                    <strong className="text-[#F5F2EB] print:text-black">الشحن:</strong> {invoice.trackingCode}
                  </p>
                )}
              </div>
            </div>

            {/* Itemized Table */}
            <div className="overflow-x-auto rounded-xl border border-white/[0.08] print:border-gray-300">
              <table className="w-full text-right text-xs">
                <thead className="bg-brand-dark-950 text-stone-300 border-b border-white/[0.08] print:bg-gray-100 print:text-black font-bold">
                  <tr>
                    <th className="py-3 px-4">البند / الخدمة</th>
                    <th className="py-3 px-4 text-center">الكمية</th>
                    <th className="py-3 px-4 text-center">سعر الوحدة</th>
                    <th className="py-3 px-4 text-left">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] print:divide-gray-200">
                  {invoice.items.map((item, idx) => (
                    <tr key={idx} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4 font-semibold text-[#F5F2EB] print:text-black">
                        {item.title}
                        <span className="block text-[10px] text-brand-amber-300 print:text-gray-600 mt-0.5 font-normal">
                          {item.type === "BOOK"
                            ? "كتاب مطبوع"
                            : item.type === "COURSE"
                            ? "دورة تدريبية"
                            : "جلسة استشارية"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums">{item.quantity}</td>
                      <td className="py-3.5 px-4 text-center font-mono tabular-nums">{formatSAR(item.price)}</td>
                      <td className="py-3.5 px-4 text-left font-bold text-brand-amber-300 print:text-black font-mono tabular-nums">
                        {formatSAR(item.price * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Real Scannable QR Code & Totals Row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 pt-2 items-center">
              {/* Real QR Verification Box */}
              <div className="sm:col-span-6 p-4 rounded-xl bg-brand-dark-950 border border-brand-amber-500/25 print:bg-gray-50 print:border-gray-300 flex items-center gap-4">
                <div className="w-24 h-24 bg-white p-1.5 rounded-xl shrink-0 flex items-center justify-center border border-brand-amber-500/30">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Code ${invoice.invoiceNumber}`}
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <span className="text-[10px] text-stone-500">جاري التوليد...</span>
                  )}
                </div>
                <div className="space-y-1.5 text-right">
                  <span className="text-xs font-bold text-brand-emerald-300 print:text-emerald-800 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-brand-amber-400 shrink-0" />
                    <span>رمز التحقق QR الحقيقي</span>
                  </span>
                  <p className="text-[11px] text-stone-400 print:text-gray-600 leading-relaxed">
                    امسح الرمز بكاميرا الجوال لعرض بيانات الفاتورة والتحقق من رقم الطلب والإجمالي.
                  </p>
                </div>
              </div>

              {/* Totals Breakdown */}
              <div className="sm:col-span-6 p-4 rounded-xl bg-brand-dark-950 border border-white/[0.08] print:bg-gray-50 print:border-gray-300 space-y-2.5 text-xs">
                <div className="flex justify-between text-stone-400 print:text-gray-600">
                  <span>المجموع الفرعي:</span>
                  <span className="font-mono text-[#F5F2EB] print:text-black font-semibold tabular-nums">
                    {formatSAR(invoice.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-400 print:text-gray-600">
                  <span>ضريبة القيمة المضافة (15%):</span>
                  <span className="font-mono text-[#F5F2EB] print:text-black font-semibold tabular-nums">
                    {formatSAR(invoice.vatAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-stone-400 print:text-gray-600">
                  <span>تكلفة الشحن والتوصيل:</span>
                  <span className="font-mono text-brand-emerald-300 print:text-black font-semibold tabular-nums">
                    {invoice.shippingCost === 0 ? "مجاني (0 ر.س)" : formatSAR(invoice.shippingCost)}
                  </span>
                </div>
                <div className="pt-2.5 border-t border-white/[0.08] print:border-gray-300 flex justify-between items-center text-sm font-bold text-brand-amber-300 print:text-black">
                  <span>الإجمالي النهائي:</span>
                  <span className="font-mono font-bold text-lg text-brand-amber-400 print:text-black tabular-nums">
                    {formatSAR(invoice.total)}
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="pt-4 border-t border-white/[0.07] print:border-gray-200 text-center text-[11px] text-stone-400 print:text-gray-600">
              <p>
                منصة المستشار أحمد الشوا • للتواصل والاستفسار عبر الواتساب: {INSTRUCTOR_INFO.phone}
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
