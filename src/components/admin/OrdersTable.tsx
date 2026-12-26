"use client";

import React, { useState, useRef } from "react";
import {
  Search,
  Download,
  Upload,
  Filter,
  Edit,
  Save,
  X,
  Plus,
  Trash2,
  MessageCircle,
  Database,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { formatSAR } from "@/lib/utils";
import { MAX_IMPORT_JSON_BYTES } from "@/lib/security";
import { useAdmin } from "@/context/AdminContext";
import { AdminOrder } from "@/data/adminMockData";
import { SAUDI_CITIES } from "@/data/mockData";

const STATUS_LABELS: Record<AdminOrder["shippingStatus"], { label: string; color: string }> = {
  PROCESSING: { label: "قيد التجهيز", color: "bg-white/5 text-stone-300 border-white/15" },
  HANDED_TO_COURIER: { label: "سُلّم للناقل", color: "bg-sky-500/15 text-sky-300 border-sky-500/30" },
  IN_TRANSIT: { label: "قيد التوصيل", color: "bg-brand-amber-500/15 text-brand-amber-300 border-brand-amber-500/35" },
  DELIVERED: { label: "تم التوصيل", color: "bg-brand-emerald-500/15 text-brand-emerald-300 border-brand-emerald-500/35" },
  CANCELLED: { label: "ملغي", color: "bg-red-500/15 text-red-300 border-red-500/30" },
};

const PAYMENT_LABELS: Record<AdminOrder["paymentStatus"], { label: string; color: string }> = {
  PAID: { label: "مدفوع", color: "bg-brand-emerald-500/15 text-brand-emerald-300 border-brand-emerald-500/30" },
  PENDING: { label: "بانتظار التأكيد", color: "bg-brand-amber-500/15 text-brand-amber-300 border-brand-amber-500/30" },
  FAILED: { label: "غير مكتمل", color: "bg-red-500/15 text-red-300 border-red-500/30" },
};

export default function OrdersTable() {
  const {
    orders,
    isCloudConnected,
    addOrder,
    deleteOrder,
    updateOrderStatus,
    exportToCsv,
    exportBackupJson,
    importBackupJson,
  } = useAdmin();

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [editingOrder, setEditingOrder] = useState<AdminOrder | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  // Edit State
  const [editStatus, setEditStatus] = useState<AdminOrder["shippingStatus"]>("PROCESSING");
  const [editPaymentStatus, setEditPaymentStatus] = useState<AdminOrder["paymentStatus"]>("PENDING");
  const [editCourier, setEditCourier] = useState<AdminOrder["courierName"]>("SMSA");
  const [editTracking, setEditTracking] = useState("");

  // Add Manual Order State
  const [newOrder, setNewOrder] = useState({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    shippingCity: "جدة",
    shippingAddress: "",
    bookTitle: "كتاب استراتيجيات التسويق الرقمي",
    quantity: 1,
    totalPrice: 50,
    notes: "",
  });

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 3500);
  };

  const filteredOrders = orders.filter((o) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.includes(searchTerm) ||
      o.shippingCity.includes(searchTerm);
    const matchesStatus = statusFilter === "ALL" || o.shippingStatus === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenEdit = (order: AdminOrder) => {
    setEditingOrder(order);
    setEditStatus(order.shippingStatus);
    setEditPaymentStatus(order.paymentStatus);
    setEditCourier(order.courierName);
    setEditTracking(order.trackingCode || "");
  };

  const handleSaveEdit = () => {
    if (!editingOrder) return;
    updateOrderStatus(editingOrder.id, editStatus, editCourier, editTracking, editPaymentStatus);
    setEditingOrder(null);
    showNotice("تم تحديث بيانات الطلب بنجاح.");
  };

  const handleAddOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrder.customerName.trim() || !newOrder.customerPhone.trim()) {
      showNotice("يرجى إدخال اسم العميل ورقم الجوال.", "error");
      return;
    }
    addOrder({
      orderNumber: `SHW-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: newOrder.customerName.trim(),
      customerPhone: newOrder.customerPhone.trim(),
      customerEmail: newOrder.customerEmail.trim(),
      shippingCity: newOrder.shippingCity,
      shippingAddress: newOrder.shippingAddress.trim() || newOrder.shippingCity,
      bookTitle: newOrder.bookTitle.trim() || "طلب يدوي",
      quantity: Math.max(1, Number(newOrder.quantity) || 1),
      totalPrice: Math.max(0, Number(newOrder.totalPrice) || 0),
      paymentMethod: "BANK_TRANSFER",
      paymentStatus: "PENDING",
      shippingStatus: "PROCESSING",
      courierName: newOrder.shippingCity === "جدة" ? "LOCAL_DRIVER" : "SMSA",
      trackingCode: "",
      notes: newOrder.notes.trim(),
    });
    setNewOrder({
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      shippingCity: "جدة",
      shippingAddress: "",
      bookTitle: "كتاب استراتيجيات التسويق الرقمي",
      quantity: 1,
      totalPrice: 50,
      notes: "",
    });
    setIsAddOpen(false);
    showNotice("تم تسجيل الطلب الجديد بنجاح.");
  };

  const handleWhatsAppCustomer = (order: AdminOrder) => {
    const cleanDigits = order.customerPhone.replace(/\D/g, "");
    const phone = cleanDigits.startsWith("966") ? cleanDigits : `966${cleanDigits.replace(/^0/, "")}`;
    const msg = `مرحباً ${order.customerName}، بخصوص طلبك رقم (${order.orderNumber}) من منصة أحمد الشوا:\nالحالة الحالية: ${STATUS_LABELS[order.shippingStatus]?.label}${order.trackingCode ? `\nرقم التتبع: ${order.trackingCode}` : ""}`;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".json")) {
      showNotice("يُسمح فقط باستيراد ملفات JSON بصيغة .json.", "error");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMPORT_JSON_BYTES) {
      showNotice("حجم الملف يتجاوز الحد الأقصى المسموح (1 ميجابايت).", "error");
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result || ""));
      showNotice(res.success ? "تم استيراد النسخة الاحتياطية بنجاح." : res.error || "ملف غير صالح.", res.success ? "success" : "error");
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="space-y-4 font-ibm text-right" dir="rtl">
      {notice && (
        <div
          className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
            notice.type === "success"
              ? "bg-brand-emerald-500/12 border-brand-emerald-500/30 text-brand-emerald-300"
              : "bg-red-500/12 border-red-500/30 text-red-300"
          }`}
        >
          {notice.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {/* Storage & Controls Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 p-4 rounded-2xl bg-brand-dark-900 border border-white/[0.08]">
        <div className="flex items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث بالاسم، الجوال، أو رقم الطلب..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-xs text-[#F5F2EB] placeholder:text-stone-500 focus:outline-none focus:border-brand-amber-500/50"
            />
            <Search className="w-4 h-4 text-stone-500 absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-[11px] text-stone-300 whitespace-nowrap">
            <Database className="w-3.5 h-3.5 text-brand-emerald-400" />
            <span>{isCloudConnected ? "متصل بقاعدة البيانات" : "حفظ محلي + نسخة احتياطية"}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-end">
          <div className="flex items-center gap-1.5">
            <Filter className="w-3.5 h-3.5 text-stone-400 shrink-0" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-xs text-[#F5F2EB] focus:outline-none focus:border-brand-amber-500/50 cursor-pointer"
            >
              <option value="ALL">جميع الحالات</option>
              <option value="PROCESSING">قيد التجهيز</option>
              <option value="HANDED_TO_COURIER">سُلّم للناقل</option>
              <option value="IN_TRANSIT">قيد التوصيل</option>
              <option value="DELIVERED">تم التوصيل</option>
              <option value="CANCELLED">ملغي</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>تسجيل طلب</span>
          </button>

          <button
            type="button"
            onClick={() => exportToCsv("orders")}
            className="px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-brand-amber-400" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={exportBackupJson}
            className="px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="تنزيل نسخة احتياطية كاملة للطلبات والحجوزات"
          >
            <Save className="w-3.5 h-3.5 text-brand-emerald-400" />
            <span>نسخة احتياطية</span>
          </button>

          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-stone-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="استيراد نسخة احتياطية JSON"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>استيراد</span>
          </button>
          <input ref={importRef} type="file" accept="application/json" onChange={handleImportFile} className="hidden" />
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-brand-dark-900 border border-white/[0.08] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-brand-dark-950 border-b border-white/[0.07] text-stone-400 font-semibold">
              <tr>
                <th className="py-3.5 px-4">رقم الطلب</th>
                <th className="py-3.5 px-4">العميل</th>
                <th className="py-3.5 px-4">المنتجات</th>
                <th className="py-3.5 px-4">المدينة</th>
                <th className="py-3.5 px-4">المبلغ والدفع</th>
                <th className="py-3.5 px-4">الشحن والتتبع</th>
                <th className="py-3.5 px-4">الحالة</th>
                <th className="py-3.5 px-4 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-brand-amber-300">
                      {order.orderNumber}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#F5F2EB] block">{order.customerName}</span>
                      <span className="text-[11px] text-stone-400 font-mono block" dir="ltr">
                        {order.customerPhone}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-stone-200 max-w-[200px] truncate">
                      {order.bookTitle}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-medium text-[#F5F2EB] block">{order.shippingCity}</span>
                      <span className="text-[10px] text-stone-400 truncate block max-w-[140px]">
                        {order.shippingAddress}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-brand-amber-300 block mb-1">
                        {formatSAR(order.totalPrice)}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border inline-block ${PAYMENT_LABELS[order.paymentStatus]?.color || PAYMENT_LABELS.PENDING.color}`}>
                        {PAYMENT_LABELS[order.paymentStatus]?.label || "بانتظار التأكيد"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-stone-200 block">{order.courierName}</span>
                      <span className="font-mono text-[10px] text-stone-400 block truncate max-w-[120px]">
                        {order.trackingCode || "لم يُضف بعد"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border inline-block whitespace-nowrap ${STATUS_LABELS[order.shippingStatus]?.color}`}>
                        {STATUS_LABELS[order.shippingStatus]?.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleWhatsAppCustomer(order)}
                          className="p-1.5 rounded-lg bg-brand-emerald-500/15 hover:bg-brand-emerald-500/25 text-brand-emerald-300 border border-brand-emerald-500/25 transition-colors"
                          title="مراسلة العميل عبر واتساب"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(order)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-stone-200 border border-white/10 text-[11px] font-semibold flex items-center gap-1 transition-colors"
                        >
                          <Edit className="w-3 h-3" />
                          <span>تعديل</span>
                        </button>
                        {confirmDeleteId === order.id ? (
                          <button
                            type="button"
                            onClick={() => {
                              deleteOrder(order.id);
                              setConfirmDeleteId(null);
                              showNotice("تم حذف الطلب.");
                            }}
                            className="px-2 py-1.5 rounded-lg bg-red-600 text-white text-[10px] font-bold"
                          >
                            تأكيد
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(order.id)}
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 transition-colors"
                            title="حذف الطلب"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-stone-400 text-xs">
                    لا توجد طلبات مسجلة حالياً. ستظهر هنا الطلبات الواردة من صفحة الشراء أو يمكنك تسجيل طلب يدوياً من زر &quot;تسجيل طلب&quot;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Manual Order Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm font-ibm" dir="rtl">
          <form
            onSubmit={handleAddOrder}
            className="relative w-full max-w-lg rounded-2xl bg-brand-dark-900 border border-white/15 p-6 space-y-4 text-right max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                تسجيل طلب جديد يدوياً
              </h3>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="p-1.5 rounded-lg bg-white/5 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">اسم العميل *</label>
                <input
                  required
                  type="text"
                  value={newOrder.customerName}
                  onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">رقم الجوال *</label>
                <input
                  required
                  type="tel"
                  dir="ltr"
                  value={newOrder.customerPhone}
                  onChange={(e) => setNewOrder({ ...newOrder, customerPhone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white text-right font-mono"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-stone-300 font-semibold">المنتج / الكتاب</label>
                <input
                  type="text"
                  value={newOrder.bookTitle}
                  onChange={(e) => setNewOrder({ ...newOrder, bookTitle: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">المدينة</label>
                <select
                  value={newOrder.shippingCity}
                  onChange={(e) => setNewOrder({ ...newOrder, shippingCity: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                >
                  {SAUDI_CITIES.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">العنوان المختصر</label>
                <input
                  type="text"
                  value={newOrder.shippingAddress}
                  onChange={(e) => setNewOrder({ ...newOrder, shippingAddress: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">الكمية</label>
                <input
                  type="number"
                  min={1}
                  value={newOrder.quantity}
                  onChange={(e) => setNewOrder({ ...newOrder, quantity: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-stone-300 font-semibold">الإجمالي (ر.س)</label>
                <input
                  type="number"
                  min={0}
                  value={newOrder.totalPrice}
                  onChange={(e) => setNewOrder({ ...newOrder, totalPrice: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="text-stone-300 font-semibold">ملاحظات</label>
                <input
                  type="text"
                  value={newOrder.notes}
                  onChange={(e) => setNewOrder({ ...newOrder, notes: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs transition-colors"
              >
                حفظ الطلب
              </button>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-white/5 text-stone-300 text-xs"
              >
                إلغاء
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm font-ibm" dir="rtl">
          <div className="relative w-full max-w-lg rounded-2xl bg-brand-dark-900 border border-white/15 p-6 space-y-5 text-right">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
              <div>
                <h3 className="font-alexandria font-bold text-base text-[#F5F2EB]">
                  تحديث الطلب {editingOrder.orderNumber}
                </h3>
                <p className="text-xs text-stone-400 mt-0.5">
                  {editingOrder.customerName} — {editingOrder.shippingCity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="p-1.5 rounded-lg bg-white/5 text-stone-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-semibold text-stone-300 block">حالة الدفع</label>
                  <select
                    value={editPaymentStatus}
                    onChange={(e) => setEditPaymentStatus(e.target.value as AdminOrder["paymentStatus"])}
                    className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                  >
                    <option value="PENDING">بانتظار التأكيد / الدفع</option>
                    <option value="PAID">مدفوع ومؤكد</option>
                    <option value="FAILED">غير مكتمل</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-stone-300 block">حالة الشحن</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as AdminOrder["shippingStatus"])}
                    className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                  >
                    <option value="PROCESSING">قيد التجهيز</option>
                    <option value="HANDED_TO_COURIER">سُلّم لشركة الشحن</option>
                    <option value="IN_TRANSIT">قيد التوصيل</option>
                    <option value="DELIVERED">تم التوصيل</option>
                    <option value="CANCELLED">ملغي</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-stone-300 block">شركة الشحن</label>
                <select
                  value={editCourier}
                  onChange={(e) => setEditCourier(e.target.value as AdminOrder["courierName"])}
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white"
                >
                  <option value="SMSA">سمسا إكسبريس (SMSA)</option>
                  <option value="ARAMEX">أرامكس (Aramex)</option>
                  <option value="REDBOX">ريدبوكس (RedBox)</option>
                  <option value="LOCAL_DRIVER">مندوب جدة</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-semibold text-stone-300 block">رقم بوليصة الشحن</label>
                <input
                  type="text"
                  dir="ltr"
                  value={editTracking}
                  onChange={(e) => setEditTracking(e.target.value)}
                  placeholder="SMSA-XXXXXXXX"
                  className="w-full px-3 py-2.5 rounded-xl bg-brand-dark-950 border border-white/12 text-white text-right font-mono"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={handleSaveEdit}
                className="flex-1 py-2.5 rounded-xl bg-brand-amber-500 hover:bg-brand-amber-400 text-[#070909] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>حفظ التحديث</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 text-stone-300 text-xs"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
