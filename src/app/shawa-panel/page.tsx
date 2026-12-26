"use client";

import React, { useState } from "react";
import Link from "next/link";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminKpiCards from "@/components/admin/AdminKpiCards";
import AdminCharts from "@/components/admin/AdminCharts";
import OrdersTable from "@/components/admin/OrdersTable";
import ConsultationsManager from "@/components/admin/ConsultationsManager";
import { useAdmin } from "@/context/AdminContext";
import { useSiteContent } from "@/context/SiteContentContext";
import {
  ArrowUpLeft,
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Database,
  Eye,
  Layout,
  Lock,
  Megaphone,
  ShieldCheck,
  ShoppingBag,
  Type,
  Users,
} from "lucide-react";

export default function ShawaPanelOverviewPage() {
  const { isCloudConnected, usingDefaultPassphrase } = useAdmin();
  const { content } = useSiteContent();
  const [showGuide, setShowGuide] = useState(true);

  const SHORTCUTS = [
    {
      label: "الواجهة والنبذة والأرقام",
      desc: "تعديل العناوين والصور والإحصائيات",
      href: "/shawa-panel/content?tab=hero",
      icon: Layout,
    },
    {
      label: "الكتب والدورات",
      desc: `${content.books.length} كتب • ${content.courses.length} دورات`,
      href: "/shawa-panel/content?tab=books",
      icon: BookOpen,
    },
    {
      label: "نشر إعلان أو لقاء",
      desc: "يظهر مباشرة أعلى الصفحة الرئيسية",
      href: "/shawa-panel/content?tab=announcements",
      icon: Megaphone,
    },
    {
      label: "إظهار وإخفاء الأقسام",
      desc: "التحكم الكامل بأقسام الموقع والأمان",
      href: "/shawa-panel/content?tab=settings",
      icon: Eye,
    },
    {
      label: "إدارة الطلبات والشحن",
      desc: "متابعة طلبات الزبائن وتحديث الحالة",
      href: "/shawa-panel/orders",
      icon: ShoppingBag,
    },
  ];

  const GUIDE_STEPS = [
    {
      step: "1",
      title: "تعديل أي نص أو صورة أو قسم",
      text: "ادخل على «تعديلات الموقع»، اختر القسم المطلوب، ثم اضغط «حفظ ونشر التعديلات» لتظهر مباشرة.",
      icon: Layout,
    },
    {
      step: "2",
      title: "متابعة الطلبات والشحن",
      text: "من «إدارة الطلبات» حدّث حالة الطلب وشركة الشحن وأضف رقم التتبع أو تواصل مع العميل بالواتساب.",
      icon: ShoppingBag,
    },
    {
      step: "3",
      title: "مواعيد الاستشارات",
      text: "من «مواعيد الاستشارات» أضف رابط Zoom أو عدّل حالة الجلسة، ومن التعديلات غيّر السعر والأوقات.",
      icon: Calendar,
    },
    {
      step: "4",
      title: "النسخ الاحتياطي والأمان",
      text: "نزّل نسخة احتياطية JSON أسبوعياً، وغيّر كلمة مرور اللوحة من «أقسام الموقع والإعدادات».",
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="لوحة التحكم والتقارير"
        subtitle="مركز إدارة الطلبات والحجوزات وكل محتوى منصة أحمد الشوا"
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl mx-auto w-full">
        {/* Default Passphrase Warning in Local Preview Mode */}
        {!isCloudConnected && usingDefaultPassphrase && (
          <div className="rounded-2xl bg-brand-amber-500/10 border border-brand-amber-500/35 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 text-brand-amber-200">
              <Lock className="w-4 h-4 text-brand-amber-400 shrink-0" />
              <span>
                أنت تستخدم كلمة مرور المعاينة الافتراضية. يُنصح بتعيين كلمة مرور خاصة بك الآن من قسم الإعدادات أو ربط Supabase للنشر الرسمي.
              </span>
            </div>
            <Link
              href="/shawa-panel/content?tab=settings"
              className="px-4 py-2 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs whitespace-nowrap shrink-0 text-center"
            >
              تغيير كلمة المرور
            </Link>
          </div>
        )}

        {/* Security & System Health Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-brand-dark-900 border border-white/[0.08] flex items-center gap-3">
            <Database className="w-4 h-4 text-brand-emerald-400 shrink-0" />
            <div>
              <span className="text-stone-400 block text-[10px]">قاعدة البيانات</span>
              <span className="font-bold text-[#F5F2EB]">
                {isCloudConnected ? "Supabase متصل وآمن" : "وضع الحفظ المحلي"}
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-brand-dark-900 border border-white/[0.08] flex items-center gap-3">
            <Type className="w-4 h-4 text-brand-amber-400 shrink-0" />
            <div>
              <span className="text-stone-400 block text-[10px]">تراخيص الخطوط</span>
              <span className="font-bold text-[#F5F2EB]">
                مجانية 100% (SIL OFL)
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-brand-dark-900 border border-white/[0.08] flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-brand-emerald-400 shrink-0" />
            <div>
              <span className="text-stone-400 block text-[10px]">مسار لوحة التحكم</span>
              <span className="font-bold text-[#F5F2EB]">
                خاص (/admin محجوب 404)
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-brand-dark-900 border border-white/[0.08] flex items-center gap-3">
            <Lock className="w-4 h-4 text-brand-amber-400 shrink-0" />
            <div>
              <span className="text-stone-400 block text-[10px]">حماية الجلسة</span>
              <span className="font-bold text-[#F5F2EB]">
                قفل تلقائي بعد 30 دقيقة
              </span>
            </div>
          </div>
        </div>

        {/* Beginner-Friendly Collapsible Quick Start Guide */}
        <section className="rounded-2xl bg-brand-dark-900 border border-brand-emerald-500/20 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="w-full px-5 py-4 flex items-center justify-between gap-3 text-right hover:bg-white/[0.02] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-brand-amber-400 shrink-0" />
              <div>
                <h2 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
                  دليل الاستخدام السريع للوحة التحكم
                </h2>
                <p className="text-[11px] text-stone-400">
                  4 خطوات بسيطة لإدارة كل جزء في الموقع بدون أي خبرة برمجية
                </p>
              </div>
            </div>
            {showGuide ? (
              <ChevronUp className="w-4 h-4 text-stone-400 shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
            )}
          </button>

          {showGuide && (
            <div className="px-5 pb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-t border-white/[0.06] pt-4">
              {GUIDE_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-xl bg-brand-dark-950 border border-white/[0.06] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-6 h-6 rounded-lg bg-brand-amber-500 text-[#070909] font-bold text-xs flex items-center justify-center">
                        {item.step}
                      </span>
                      <Icon className="w-4 h-4 text-brand-emerald-400" />
                    </div>
                    <h3 className="font-alexandria font-bold text-xs text-[#F5F2EB]">
                      {item.title}
                    </h3>
                    <p className="text-[11px] text-stone-400 leading-relaxed">
                      {item.text}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Big Quick Action Shortcuts */}
        <section className="space-y-3">
          <h2 className="font-alexandria font-bold text-sm text-[#F5F2EB]">
            اختصارات سريعة
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {SHORTCUTS.map((sc) => {
              const Icon = sc.icon;
              return (
                <Link
                  key={sc.href}
                  href={sc.href}
                  className="group rounded-2xl bg-brand-dark-900 hover:bg-brand-dark-850 border border-white/[0.08] hover:border-brand-amber-500/40 p-4 flex flex-col justify-between gap-3 transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-brand-emerald-950 border border-brand-emerald-500/30 flex items-center justify-center text-brand-amber-400">
                      <Icon className="w-4 h-4" />
                    </div>
                    <ArrowUpLeft className="w-4 h-4 text-stone-500 group-hover:text-brand-amber-400 transition-colors" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="font-alexandria font-bold text-xs text-[#F5F2EB]">
                      {sc.label}
                    </h3>
                    <p className="text-[11px] text-stone-400 leading-snug">
                      {sc.desc}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <AdminKpiCards />
        <AdminCharts />

        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h3 className="font-alexandria font-bold text-lg text-[#F5F2EB]">
                أحدث طلبات الكتب والدورات
              </h3>
              <p className="text-xs text-stone-400">
                متابعة الطلبات وتحديث حالة الشحن والدفع
              </p>
            </div>

            <Link
              href="/shawa-panel/orders"
              className="text-xs text-brand-amber-300 hover:underline flex items-center gap-1 font-bold"
            >
              <span>عرض كل الطلبات</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          <OrdersTable />
        </div>

        <div className="space-y-6 pt-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <h3 className="font-alexandria font-bold text-lg text-[#F5F2EB]">
                مواعيد الاستشارات القادمة
              </h3>
              <p className="text-xs text-stone-400">
                اللقاءات الحضورية بجدة وجلسات Zoom
              </p>
            </div>

            <Link
              href="/shawa-panel/bookings"
              className="text-xs text-brand-emerald-300 hover:underline flex items-center gap-1 font-bold"
            >
              <span>إدارة كافة المواعيد</span>
              <ArrowUpLeft className="w-3.5 h-3.5" />
            </Link>
          </div>

          <ConsultationsManager />
        </div>
      </main>
    </div>
  );
}
