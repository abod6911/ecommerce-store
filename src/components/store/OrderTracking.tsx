"use client";

import React, { useState } from "react";
import {
  Truck,
  CheckCircle2,
  Search,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
} from "lucide-react";
import { useUserAuth, ShippingOrderRecord } from "@/context/UserAuthContext";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";

const COURIER_INFO = {
  SMSA: { name: "سمسا إكسبريس (SMSA Express)", trackUrl: "https://www.smsaexpress.com/ar/tracking", color: "text-amber-400" },
  ARAMEX: { name: "أرامكس (Aramex)", trackUrl: "https://www.aramex.com/sa/ar/track/shipments", color: "text-red-400" },
  REDBOX: { name: "خزائن ريدبوكس الذكية (RedBox)", trackUrl: "https://redboxsa.com/track", color: "text-rose-400" },
};

export default function OrderTracking() {
  const { shippingOrders } = useUserAuth();
  const [searchCode, setSearchCode] = useState("");
  const [phoneSuffix, setPhoneSuffix] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<ShippingOrderRecord | null>(shippingOrders[0] || null);
  const [notFoundMsg, setNotFoundMsg] = useState("");
  const [copiedTrack, setCopiedTrack] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchCode.trim().toLowerCase();
    const cleanSuffix = phoneSuffix.replace(/\D/g, "").slice(-4);

    if (!query || cleanSuffix.length < 4) {
      setSelectedOrder(null);
      setNotFoundMsg("لحماية خصوصية الطلب، يرجى إدخال رقم الطلب وآخر 4 أرقام من رقم الجوال معاً.");
      return;
    }

    // 1. Try secure Supabase RPC first when cloud DB is configured
    if (isSupabaseConfigured) {
      try {
        const { data } = await (supabase as any).rpc("track_order_public", {
          p_order_number: searchCode.trim(),
          p_phone_suffix: cleanSuffix,
        });
        if (Array.isArray(data) && data.length > 0) {
          const row = data[0];
          setSelectedOrder({
            id: row.order_number,
            orderNumber: row.order_number,
            items: [row.book_title],
            totalPrice: Number(row.amount_sar) || 0,
            courier: row.courier_name === "LOCAL_DRIVER" ? "SMSA" : row.courier_name || "SMSA",
            trackingNumber: row.tracking_code || row.order_number,
            status:
              row.shipping_status === "delivered"
                ? "DELIVERED"
                : row.shipping_status === "in_transit"
                ? "OUT_FOR_DELIVERY"
                : row.shipping_status === "handed_to_courier"
                ? "HANDED_TO_COURIER"
                : "CONFIRMED",
            recipientCity: row.shipping_city || "جدة",
            estimatedDelivery: "يُحدد عند التأكيد",
            createdAt: row.created_at,
          });
          setNotFoundMsg("");
          return;
        }
      } catch (err) {
        console.warn("Remote order tracking fallback:", err);
      }
    }

    // 2. Search locally recorded orders with mandatory last-4-phone verification when phone exists
    type PoolRecord = ShippingOrderRecord & { phoneDigits?: string };
    let ordersPool: PoolRecord[] = shippingOrders.map((o) => ({ ...o }));
    try {
      const savedAdminOrders = localStorage.getItem("ahmed_admin_orders");
      if (savedAdminOrders) {
        const parsed = JSON.parse(savedAdminOrders) as any[];
        const mapped: PoolRecord[] = parsed.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          items: [o.bookTitle],
          totalPrice: o.totalPrice,
          courier: o.courierName === "LOCAL_DRIVER" ? "SMSA" : o.courierName,
          trackingNumber: o.trackingCode || o.orderNumber,
          phoneDigits: String(o.customerPhone || "").replace(/\D/g, ""),
          status:
            o.shippingStatus === "DELIVERED"
              ? "DELIVERED"
              : o.shippingStatus === "IN_TRANSIT"
              ? "OUT_FOR_DELIVERY"
              : o.shippingStatus === "HANDED_TO_COURIER"
              ? "HANDED_TO_COURIER"
              : "CONFIRMED",
          recipientCity: o.shippingCity,
          estimatedDelivery: "يُحدد عند التأكيد",
          createdAt: o.createdAt,
        }));
        ordersPool = [...mapped, ...ordersPool];
      }
    } catch {}

    const found = ordersPool.find((o) => {
      const matchesCode =
        o.orderNumber.toLowerCase() === query ||
        o.trackingNumber.toLowerCase() === query;
      if (!matchesCode) return false;
      if (o.phoneDigits && o.phoneDigits.length >= 4) {
        return o.phoneDigits.slice(-4) === cleanSuffix;
      }
      // Customer's own browser record (already stored only on their device)
      return shippingOrders.some((own) => own.orderNumber === o.orderNumber);
    });

    if (found) {
      setSelectedOrder(found);
      setNotFoundMsg("");
    } else {
      setSelectedOrder(null);
      setNotFoundMsg(
        `لم يتم العثور على طلب مطابق للرقم "${searchCode.trim()}" وآخر 4 أرقام من الجوال. يرجى التأكد من البيانات أو التواصل معنا عبر الواتساب.`
      );
    }
  };

  const handleCopyTracking = (trackNum: string) => {
    navigator.clipboard.writeText(trackNum);
    setCopiedTrack(true);
    setTimeout(() => setCopiedTrack(false), 2000);
  };

  const getStepIndex = (status: ShippingOrderRecord["status"]) => {
    switch (status) {
      case "CONFIRMED":
        return 0;
      case "HANDED_TO_COURIER":
        return 1;
      case "OUT_FOR_DELIVERY":
        return 2;
      case "DELIVERED":
        return 3;
      default:
        return 1;
    }
  };

  const currentStep = selectedOrder ? getStepIndex(selectedOrder.status) : 2;

  const STEPS = [
    { title: "تم تأكيد وتجهيز الشحنة", desc: "تغليف الكتاب والتوقيع" },
    { title: "تم التسليم لشركة الشحن", desc: "سمسا / أرامكس / ريدبوكس" },
    { title: "الشحنة قيد التوصيل", desc: "في طريقها لموقعك" },
    { title: "تم الاستلام بنجاح", desc: "شكراً لثقتكم" },
  ];

  return (
    <div className="rounded-3xl bg-brand-dark-850/90 border border-brand-emerald-500/25 p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-xl text-right font-ibm" dir="rtl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-brand-amber-400/10 border border-brand-amber-400/30 text-brand-amber-300 text-xs font-bold">
            <Truck className="w-3.5 h-3.5 text-brand-amber-400" />
            <span>نظام تتبع شحنات الكتب الورقية المطبوعة</span>
          </div>
          <h3 className="font-alexandria font-bold text-lg text-white">
            تتبع مسار طلبك وموقع الشحنة المباشر
          </h3>
          <p className="text-[11px] text-stone-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-brand-emerald-400 shrink-0" />
            <span>يتطلب التحقق إدخال رقم الطلب وآخر 4 أرقام من الجوال لحماية خصوصيتك.</span>
          </p>
        </div>

        {/* Privacy-Hardened Search Form */}
        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full lg:w-auto">
          <input
            type="text"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            placeholder="رقم الطلب أو التتبع"
            aria-label="رقم الطلب أو التتبع"
            className="w-full sm:w-48 px-3.5 py-2.5 rounded-xl bg-brand-dark-950 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-emerald-500 transition-all font-mono"
          />
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={phoneSuffix}
            onChange={(e) => setPhoneSuffix(e.target.value.replace(/\D/g, "").slice(0, 4))}
            placeholder="آخر 4 أرقام من الجوال"
            aria-label="آخر 4 أرقام من الجوال"
            dir="ltr"
            className="w-full sm:w-40 px-3.5 py-2.5 rounded-xl bg-brand-dark-950 border border-white/15 text-xs text-white placeholder:text-slate-500 text-center focus:outline-none focus:ring-2 focus:ring-brand-emerald-500 transition-all font-mono"
          />
          <button
            type="submit"
            aria-label="بحث عن الطلب"
            className="px-4 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>بحث</span>
          </button>
        </form>
      </div>

      {selectedOrder ? (
        <div className="space-y-6">
          {/* Order Details Header Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-white/5 border border-white/10 text-xs">
            <div>
              <span className="text-slate-400 block text-[11px]">رقم الطلب:</span>
              <span className="font-alexandria font-bold text-white font-mono">{selectedOrder.orderNumber}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">شركة الشحن:</span>
              <span className="font-bold text-brand-amber-300">{COURIER_INFO[selectedOrder.courier]?.name || selectedOrder.courier}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">مدينة المستلم:</span>
              <span className="font-medium text-slate-200">{selectedOrder.recipientCity}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">الموعد المتوقع:</span>
              <span className="font-bold text-brand-emerald-400">{selectedOrder.estimatedDelivery}</span>
            </div>
          </div>

          {/* 4-Stage Live Progress Bar */}
          <div className="py-4">
            <div className="relative">
              <div className="absolute top-5 right-6 left-6 h-1 bg-white/10 -z-0">
                <div
                  className="h-full bg-gradient-to-r from-brand-amber-400 to-brand-emerald-400 transition-all duration-700"
                  style={{ width: `${(currentStep / 3) * 100}%` }}
                />
              </div>

              <div className="grid grid-cols-4 gap-2 relative z-10 text-center">
                {STEPS.map((step, idx) => {
                  const isDone = idx <= currentStep;
                  const isCurrent = idx === currentStep;
                  return (
                    <div key={idx} className="space-y-2">
                      <div
                        className={`w-10 h-10 rounded-full mx-auto flex items-center justify-center border-2 transition-all ${
                          isDone
                            ? "bg-brand-emerald-600 border-brand-emerald-400 text-white shadow-emerald-glow"
                            : "bg-brand-dark-900 border-white/20 text-slate-500"
                        } ${isCurrent ? "scale-110 ring-4 ring-brand-amber-400/30" : ""}`}
                      >
                        {isDone ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                      </div>
                      <div className="space-y-0.5">
                        <span className={`block text-xs font-bold ${isDone ? "text-white" : "text-slate-500"}`}>
                          {step.title}
                        </span>
                        <span className="block text-[10px] text-slate-400 hidden sm:block">
                          {step.desc}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tracking Number & External Courier Actions */}
          <div className="p-4 rounded-2xl bg-brand-dark-950 border border-brand-amber-400/30 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">رقم بوليصة الشحن:</span>
              <span className="font-mono font-bold text-brand-amber-300 text-sm bg-black/50 px-3 py-1 rounded-lg border border-white/10">
                {selectedOrder.trackingNumber}
              </span>
              <button
                type="button"
                onClick={() => handleCopyTracking(selectedOrder.trackingNumber)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors"
                title="نسخ رقم التتبع"
              >
                {copiedTrack ? <Check className="w-3.5 h-3.5 text-brand-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>

            <a
              href={COURIER_INFO[selectedOrder.courier]?.trackUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>متابعة الشحنة في موقع الناقل</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-slate-300 text-xs space-y-2">
          <p>
            {notFoundMsg || "أدخل رقم طلبك وآخر 4 أرقام من الجوال لمتابعة حالة الشحنة بأمان."}
          </p>
        </div>
      )}
    </div>
  );
}
