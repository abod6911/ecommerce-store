"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Truck,
  MapPin,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
  Sparkles,
  Tag,
  Send,
  Navigation,
  AlertCircle,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useUserAuth } from "@/context/UserAuthContext";
import { useSupabaseAuth } from "@/context/SupabaseAuthContext";
import { useSiteContent } from "@/context/SiteContentContext";
import { calculateCartSummary, formatSAR } from "@/lib/utils";
import { SAUDI_CITIES, JEDDAH_DISTRICTS, INSTRUCTOR_INFO } from "@/data/mockData";
import { createBookOrder } from "@/app/actions/store-actions";
import { PaymentMethod } from "@/lib/supabase/types";

export default function CheckoutPage() {
  const {
    items,
    clearCart,
    subtotal,
    shippingCost,
    selectedCity,
    setSelectedCity,
  } = useCart();
  const { addShippingOrder } = useUserAuth();
  const { profile } = useSupabaseAuth();
  const { content } = useSiteContent();
  const whatsappNumber = content.hero.whatsappNumber || INSTRUCTOR_INFO.whatsappNumber;

  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    district: "الروضة",
    streetAddress: "",
    notes: "",
    pinCoordinates: "",
  });

  useEffect(() => {
    if (profile) {
      setFormData((prev) => ({
        ...prev,
        name: prev.name || profile.fullName || "",
        phone: prev.phone || profile.phone || "",
        email: prev.email || profile.email || "",
      }));
    }
  }, [profile]);

  const [couponCode, setCouponCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const [gpsStatus, setGpsStatus] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [completedOrderNumber, setCompletedOrderNumber] = useState("");
  const [completedTrackingCode, setCompletedTrackingCode] = useState("");
  const [completedTotal, setCompletedTotal] = useState(0);
  const [completedCustomerName, setCompletedCustomerName] = useState("");
  const [completedCity, setCompletedCity] = useState("");
  const [completedDistrict, setCompletedDistrict] = useState("");
  const [completedWhatsappUrl, setCompletedWhatsappUrl] = useState("");

  const handleApplyCoupon = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const normalized = couponCode.trim().toUpperCase();
    if (!normalized) {
      setDiscountPercent(0);
      setCouponError("");
      setCouponSuccess("");
      return;
    }
    if (normalized === "ALSHAWA10" || normalized === "VIP10") {
      setDiscountPercent(0.1);
      setCouponSuccess("تم تطبيق خصم 10% بنجاح!");
      setCouponError("");
    } else {
      setDiscountPercent(0);
      setCouponError("كود الخصم غير صالح أو منتهي الصلاحية.");
      setCouponSuccess("");
    }
  };

  const handleUseLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("متصفحك لا يدعم تحديد الموقع تلقائياً. يرجى كتابة العنوان يدوياً.");
      return;
    }
    setGpsStatus("جاري تحديد موقعك...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setFormData((prev) => ({
          ...prev,
          pinCoordinates: `${latitude.toFixed(5)}° N, ${longitude.toFixed(5)}° E`,
        }));
        setGpsStatus("تم تثبيت إحداثيات موقعك بنجاح.");
      },
      () => {
        setGpsStatus("تعذر الوصول للموقع. يرجى السماح بصلاحية الموقع أو كتابة العنوان يدوياً.");
      },
      { timeout: 8000 }
    );
  };

  const hasPhysicalBooks = items.some((i) => i.type === "PHYSICAL_BOOK");
  const discountAmount = Math.round(subtotal * discountPercent * 100) / 100;
  const pricingSummary = calculateCartSummary(subtotal, shippingCost, discountAmount);
  const finalTotal = pricingSummary.total;
  const finalVat = pricingSummary.vatAmount;

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    if (items.length === 0) {
      setFormError("سلة الشراء فارغة. يرجى إضافة منتج واحد على الأقل.");
      return;
    }
    if (!formData.name.trim() || !formData.phone.trim()) {
      setFormError("يرجى إدخال الاسم الكامل ورقم الجوال للتواصل.");
      return;
    }
    if (hasPhysicalBooks && !formData.streetAddress.trim()) {
      setFormError("يرجى إدخال تفاصيل الشارع والعنوان للتوصيل.");
      return;
    }

    setIsSubmitting(true);

    const primaryBookTitle = items.map((i) => `${i.title} (×${i.quantity})`).join(" + ");
    const totalQuantity = items.reduce((acc, i) => acc + i.quantity, 0);
    const fullAddress = hasPhysicalBooks
      ? `${formData.district ? formData.district + " - " : ""}${formData.streetAddress}${formData.pinCoordinates ? ` (${formData.pinCoordinates})` : ""}`
      : "تسليم رقمي إلكتروني";
    const mappedPaymentMethod: PaymentMethod = "cod";

    const res = await createBookOrder({
      userId: profile?.id || null,
      customerName: formData.name.trim(),
      customerPhone: formData.phone.trim(),
      customerEmail: formData.email.trim() || null,
      shippingCity: selectedCity,
      shippingAddress: fullAddress,
      bookTitle: primaryBookTitle,
      quantity: totalQuantity,
      amountSar: finalTotal,
      items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
      couponCode: couponCode.trim() || undefined,
      paymentMethod: mappedPaymentMethod,
      notes: formData.notes.trim(),
    });

    if (!res.success) {
      setIsSubmitting(false);
      setFormError(res.error || "تعذر إتمام الطلب. يرجى مراجعة البيانات المدخلة.");
      return;
    }

    const ordNum = res.orderNumber || `SHW-${Math.floor(1000 + Math.random() * 9000)}`;
    const trkCode = res.trackingCode || `SHW-TRK-${Date.now().toString().slice(-6)}`;
    const nowIso = new Date().toISOString();

    // Persist to customer's local order history for /account & tracking
    addShippingOrder({
      id: res.order?.id || `ord-${Date.now()}`,
      orderNumber: ordNum,
      items: items.map((i) => `${i.title} (×${i.quantity})`),
      totalPrice: finalTotal,
      courier: "SMSA",
      trackingNumber: trkCode,
      status: "CONFIRMED",
      recipientCity: `${selectedCity}${formData.district ? ` - ${formData.district}` : ""}`,
      estimatedDelivery: selectedCity === "جدة" ? "نفس اليوم (خلال 3-6 ساعات)" : "1-3 أيام عمل",
      createdAt: nowIso,
    });

    // Sync into admin local orders queue so /admin/orders reflects immediately
    try {
      const existingRaw = localStorage.getItem("ahmed_admin_orders");
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const adminEntry = {
        id: res.order?.id || `ord-${Date.now()}`,
        orderNumber: ordNum,
        customerName: formData.name.trim(),
        customerPhone: formData.phone.trim(),
        customerEmail: formData.email.trim(),
        shippingCity: selectedCity,
        shippingAddress: fullAddress,
        bookTitle: primaryBookTitle,
        quantity: totalQuantity,
        totalPrice: finalTotal,
        paymentMethod: "BANK_TRANSFER",
        paymentStatus: "PENDING",
        shippingStatus: "PROCESSING",
        courierName: selectedCity === "جدة" ? "LOCAL_DRIVER" : "SMSA",
        trackingCode: trkCode,
        notes: formData.notes.trim(),
        createdAt: nowIso,
      };
      localStorage.setItem("ahmed_admin_orders", JSON.stringify([adminEntry, ...existing]));
    } catch {}

    const whatsappMsg = [
      `مرحباً أستاذ أحمد الشوا، أرغب في تأكيد الطلب رقم (${ordNum}):`,
      `الاسم: ${formData.name.trim()}`,
      `الجوال: ${formData.phone.trim()}`,
      formData.email.trim() ? `البريد: ${formData.email.trim()}` : "",
      hasPhysicalBooks ? `المدينة: ${selectedCity}` : "",
      hasPhysicalBooks ? `العنوان: ${fullAddress}` : "",
      `المنتجات: ${primaryBookTitle}`,
      couponSuccess ? `كوبون الخصم: ${couponCode.trim().toUpperCase()} (-10%)` : "",
      `الإجمالي: ${formatSAR(finalTotal)}`,
      formData.notes.trim() ? `ملاحظات: ${formData.notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const waUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMsg)}`;

    setCompletedOrderNumber(ordNum);
    setCompletedTrackingCode(trkCode);
    setCompletedTotal(finalTotal);
    setCompletedCustomerName(formData.name.trim());
    setCompletedCity(selectedCity);
    setCompletedDistrict(formData.district);
    setCompletedWhatsappUrl(waUrl);
    setOrderCompleted(true);
    setIsSubmitting(false);
    clearCart();

    // Open WhatsApp (note: mobile popup blockers may suppress post-async window.open, so primary button stays visible on confirmation screen)
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  if (orderCompleted) {
    return (
      <div className="min-h-screen bg-brand-dark-950 pt-32 pb-20 font-ibm" dir="rtl">
        <div className="max-w-2xl mx-auto px-4 text-center space-y-6 animate-in zoom-in-95 duration-300">
          <div className="w-20 h-20 rounded-full bg-brand-emerald-500/20 text-brand-emerald-400 mx-auto flex items-center justify-center border border-brand-emerald-500/40 shadow-emerald-glow">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-2">
            <span className="px-3.5 py-1.5 rounded-full bg-brand-amber-400/20 text-brand-amber-300 text-xs font-bold border border-brand-amber-400/30">
              رقم الطلب: {completedOrderNumber}
            </span>
            <h1 className="font-alexandria font-bold text-3xl text-white leading-snug">
              تم تسجيل طلبك بنجاح!
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
              شكراً لثقتك يا <strong className="text-white">{completedCustomerName}</strong>. لإكمال التأكيد وتنسيق التوصيل أو التفعيل، يرجى الضغط على زر الإرسال عبر الواتساب بالأسفل.
            </p>
          </div>

          {/* Details card */}
          <div className="p-6 rounded-3xl bg-brand-dark-850/90 border border-brand-emerald-500/20 text-right text-xs sm:text-sm space-y-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-slate-400">طريقة التأكيد:</span>
              <span className="text-brand-amber-300 font-bold">
                تأكيد وتنسيق مباشر عبر الواتساب
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-slate-400">عنوان التوصيل المسجل:</span>
              <span className="text-white font-medium">
                {completedDistrict ? `${completedDistrict}، ` : ""}{completedCity}
              </span>
            </div>

            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-slate-400">الإجمالي المطلوب عند التأكيد:</span>
              <span className="text-base font-black text-brand-emerald-400">{formatSAR(completedTotal)}</span>
            </div>

            <div className="p-4 rounded-xl bg-brand-emerald-950/50 border border-brand-emerald-500/30 flex items-center gap-3">
              <Truck className="w-5 h-5 text-brand-emerald-400 shrink-0" />
              <div>
                <h5 className="font-bold text-white text-xs sm:text-sm">
                  {completedCity === "جدة"
                    ? "توصيل مندوب جدة السريع (خلال 3 إلى 6 ساعات)"
                    : "شحن سمسا إكسبريس (SMSA Express)"}
                </h5>
                <p className="text-xs text-brand-emerald-300 mt-0.5">
                  رقم المتابعة المبدئي: <span className="font-mono font-bold">{completedTrackingCode}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 pt-4">
            <a
              href={completedWhatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:flex-1 py-4 rounded-xl bg-gradient-to-r from-brand-amber-400 via-brand-amber-500 to-brand-amber-600 text-slate-950 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-gold-glow hover:brightness-110"
            >
              <Send className="w-4 h-4" />
              <span>إرسال تفاصيل الطلب عبر الواتساب الآن</span>
            </a>

            <Link
              href="/account"
              className="w-full sm:w-auto px-5 py-4 rounded-xl bg-brand-emerald-600/25 hover:bg-brand-emerald-600/40 text-brand-emerald-300 border border-brand-emerald-500/35 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>متابعة طلبي في حسابي</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-dark-900 pt-32 pb-24 font-ibm" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="border-b border-white/10 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-right">
          <div>
            <div className="flex items-center gap-2 text-xs text-brand-amber-400 font-bold mb-1">
              <ShieldCheck className="w-4 h-4" />
              <span>طلب مباشر وتأكيد فوري عبر الواتساب</span>
            </div>
            <h1 className="font-alexandria font-bold text-2xl sm:text-3xl text-white leading-snug">
              إتمام الطلب وتأكيده
            </h1>
          </div>

          <Link
            href="/#books"
            className="text-xs sm:text-sm text-slate-400 hover:text-white flex items-center gap-1.5"
          >
            <ArrowRight className="w-4 h-4" />
            <span>متابعة التسوق وإضافة منتجات أخرى</span>
          </Link>
        </div>

        {items.length === 0 ? (
          <div className="py-20 text-center space-y-4 max-w-md mx-auto">
            <ShoppingBag className="w-16 h-16 text-slate-600 mx-auto" />
            <h3 className="text-lg font-bold text-white">سلة الشراء فارغة</h3>
            <p className="text-xs text-slate-400">
              لم تقم بإضافة أي كتب أو دورات حتى الآن.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-3 rounded-xl bg-brand-amber-400 text-slate-950 font-bold text-xs shadow-gold-glow"
            >
              العودة للرئيسية
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Left 7 Cols: Address, Map Pin & Payment */}
            <div className="lg:col-span-7 space-y-8 text-right">
              {/* Section 1: Customer Details */}
              <div className="p-6 sm:p-7 rounded-3xl bg-brand-dark-850/80 border border-brand-emerald-500/20 shadow-xl space-y-5 backdrop-blur-md">
                <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                  <div className="w-7 h-7 rounded-lg bg-brand-emerald-500/20 text-brand-emerald-400 flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <h3 className="font-alexandria font-bold text-white text-base">بيانات العميل والمستلم</h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-semibold block">الاسم الكامل *</label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="اكتب اسمك الكامل"
                      className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white focus:outline-none focus:border-brand-emerald-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-semibold block">رقم الجوال (السعودية) *</label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="05XXXXXXXX"
                      className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white text-right font-mono focus:outline-none focus:border-brand-emerald-400"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-slate-300 font-semibold block">البريد الإلكتروني (اختياري - لإرسال الفاتورة وتفعيل الدورات)</label>
                    <input
                      type="email"
                      dir="ltr"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="name@domain.com"
                      className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white text-right focus:outline-none focus:border-brand-emerald-400"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Address & Interactive Location Pin */}
              <div className="p-6 sm:p-7 rounded-3xl bg-brand-dark-850/80 border border-brand-emerald-500/20 shadow-xl space-y-5 backdrop-blur-md">
                <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                  <div className="w-7 h-7 rounded-lg bg-brand-amber-400/20 text-brand-amber-300 flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <h3 className="font-alexandria font-bold text-white text-base">عنوان الشحن والتوصيل</h3>
                </div>

                <div className="space-y-4 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-slate-300 font-semibold block">المدينة *</label>
                      <select
                        value={selectedCity}
                        onChange={(e) => {
                          const nextCity = e.target.value;
                          setSelectedCity(nextCity);
                          setFormData((prev) => ({
                            ...prev,
                            district: nextCity === "جدة" ? JEDDAH_DISTRICTS[0] : "",
                          }));
                        }}
                        aria-label="اختر مدينة التوصيل للشحن"
                        className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white focus:outline-none focus:border-brand-amber-400"
                      >
                        {SAUDI_CITIES.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name} {c.isLocal ? "(توصيل فوري مجاني)" : `(شحن ${c.shippingDays})`}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-slate-300 font-semibold block">الحي *</label>
                      {selectedCity === "جدة" ? (
                        <select
                          value={formData.district}
                          onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                          aria-label="اختر الحي السكني"
                          className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white focus:outline-none focus:border-brand-amber-400"
                        >
                          {JEDDAH_DISTRICTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          required={hasPhysicalBooks}
                          value={formData.district}
                          onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                          placeholder="اكتب اسم الحي"
                          className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white focus:outline-none focus:border-brand-amber-400"
                        />
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-semibold block">الشارع وتفاصيل العنوان *</label>
                    <input
                      type="text"
                      required={hasPhysicalBooks}
                      value={formData.streetAddress}
                      onChange={(e) => setFormData({ ...formData, streetAddress: e.target.value })}
                      placeholder="اسم الشارع، رقم المبنى، المعلم القريب"
                      className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white focus:outline-none focus:border-brand-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-semibold block">ملاحظات التوصيل أو الطلب (اختياري)</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="مثال: وقت الاستلام المناسب أو إهداء خاص على الكتاب..."
                      className="w-full px-4 py-3 rounded-xl bg-brand-dark-900 border border-white/15 text-white focus:outline-none focus:border-brand-amber-400 resize-none"
                    />
                  </div>

                  {/* Real Browser Geolocation Pin Selector */}
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between text-slate-300 flex-wrap gap-2">
                      <span className="font-bold flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-brand-amber-400" />
                        تحديد الموقع الجغرافي (اختياري):
                      </span>
                      <button
                        type="button"
                        onClick={handleUseLocation}
                        className="text-brand-emerald-400 hover:text-brand-emerald-300 text-xs font-bold flex items-center gap-1"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        استخدام موقعي الحالي
                      </button>
                    </div>

                    {gpsStatus && (
                      <p className="text-xs text-brand-amber-300">{gpsStatus}</p>
                    )}

                    {formData.pinCoordinates && (
                      <div className="relative rounded-2xl overflow-hidden bg-brand-dark-900 border border-white/15 p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-brand-emerald-500/20 text-brand-emerald-400 flex items-center justify-center shrink-0">
                            <MapPin className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="font-bold text-white block text-xs sm:text-sm">
                              {formData.district ? `${formData.district} - ` : ""}{selectedCity}
                            </span>
                            <span className="text-xs text-slate-400 font-mono" dir="ltr">
                              {formData.pinCoordinates}
                            </span>
                          </div>
                        </div>
                        <span className="px-3 py-1 rounded-lg bg-brand-emerald-500/10 border border-brand-emerald-500/30 text-xs text-brand-emerald-300 font-bold">
                          تم التثبيت ✓
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Section 3: Direct WhatsApp Order Confirmation */}
              <div className="p-6 sm:p-7 rounded-3xl bg-brand-dark-850/80 border border-brand-emerald-500/20 shadow-xl space-y-4 backdrop-blur-md">
                <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
                  <div className="w-7 h-7 rounded-lg bg-brand-emerald-500/20 text-brand-emerald-400 flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <h3 className="font-alexandria font-bold text-white text-base">تأكيد الطلب عبر الواتساب</h3>
                </div>

                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  لا يوجد دفع إلكتروني عبر الموقع. عند الضغط على زر التأكيد سيتم تحويلك مباشرة إلى واتساب المستشار أحمد الشوا لإرسال تفاصيل طلبك وتنسيق الاستلام والتوصيل.
                </p>
              </div>
            </div>

            {/* Right 5 Cols: Order Summary Card */}
            <div className="lg:col-span-5 space-y-6 text-right">
              <div className="p-6 sm:p-7 rounded-3xl bg-brand-dark-850/90 border border-brand-emerald-500/25 shadow-2xl space-y-5 sticky top-28 backdrop-blur-xl">
                <h3 className="font-alexandria font-bold text-white text-base pb-3 border-b border-white/10 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-brand-amber-400" />
                  ملخص الطلب ({items.length === 1 ? "منتج واحد" : items.length === 2 ? "منتجان" : `${items.length} منتجات`})
                </h3>

                {/* Items preview list */}
                <div className="divide-y divide-white/5 max-h-56 overflow-y-auto pr-1 space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="pt-2 flex items-center justify-between text-xs sm:text-sm">
                      <div className="min-w-0 flex-1 pl-2">
                        <h4 className="font-bold text-white truncate">{item.title}</h4>
                        <span className="text-xs text-slate-400">
                          الكمية: {item.quantity} × {formatSAR(item.price)}
                        </span>
                      </div>
                      <span className="font-bold text-brand-amber-300 shrink-0">
                        {formatSAR(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Coupon Input */}
                <div className="pt-3 border-t border-white/10 space-y-2">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-4 h-4 text-slate-500 absolute top-3 right-3" />
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value)}
                        placeholder="أدخل كود الخصم إن وجد"
                        className="w-full pr-9 pl-3 py-2.5 rounded-xl bg-brand-dark-900 border border-white/15 text-xs text-white uppercase focus:outline-none focus:border-brand-amber-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/15 transition-all"
                    >
                      تطبيق
                    </button>
                  </div>
                  {couponSuccess && <p className="text-xs text-brand-emerald-400 font-semibold">{couponSuccess}</p>}
                  {couponError && <p className="text-xs text-red-400 font-semibold">{couponError}</p>}
                </div>

                {/* Price Breakdown */}
                <div className="space-y-2.5 pt-3 border-t border-white/10 text-xs sm:text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>المجموع الفرعي:</span>
                    <span className="text-white font-medium">{formatSAR(subtotal)}</span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between text-brand-emerald-400 font-bold">
                      <span>خصم الكوبون (10%):</span>
                      <span>-{formatSAR(discountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-400">
                    <span>منها ضريبة القيمة المضافة (15% مشمولة):</span>
                    <span className="text-white font-medium">{formatSAR(finalVat)}</span>
                  </div>

                  <div className="flex justify-between text-slate-400">
                    <span>تكلفة الشحن ({selectedCity}):</span>
                    <span className={shippingCost === 0 ? "text-brand-emerald-400 font-bold" : "text-white"}>
                      {shippingCost === 0 ? "مجاني" : formatSAR(shippingCost)}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex justify-between text-base font-bold text-white">
                    <span>الإجمالي النهائي:</span>
                    <span className="font-alexandria font-black text-xl text-brand-amber-300">
                      {formatSAR(finalTotal)}
                    </span>
                  </div>
                </div>

                {formError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-alexandria font-bold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>جاري تجهيز الطلب...</span>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>إرسال الطلب عبر الواتساب ({formatSAR(finalTotal)})</span>
                    </>
                  )}
                </button>

                <div className="text-xs text-slate-400 text-center space-y-1">
                  <p>بالضغط على تأكيد الطلب، فإنك توافق على الشروط وسياسة الخصوصية.</p>
                  <p className="text-brand-emerald-400 font-semibold">
                    ✓ ضمان استرجاع خلال 14 يوماً في حال عدم الرضا التام
                  </p>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
