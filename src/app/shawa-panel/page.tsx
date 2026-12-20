"use client";

import React from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminKpiCards from "@/components/admin/AdminKpiCards";
import AdminCharts from "@/components/admin/AdminCharts";
import OrdersTable from "@/components/admin/OrdersTable";
import ConsultationsManager from "@/components/admin/ConsultationsManager";
import { ArrowUpLeft } from "lucide-react";
import Link from "next/link";

export default function ShawaPanelOverviewPage() {
  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <AdminHeader
        title="لوحة التحكم والتقارير"
        subtitle="مركز إدارة الطلبات والحجوزات ومحتوى منصة أحمد الشوا"
      />

      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-8 max-w-7xl mx-auto w-full">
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
