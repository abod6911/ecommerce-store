"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  AdminOrder,
  AdminConsultation,
  AdminCustomer,
  ADMIN_INITIAL_ORDERS,
  ADMIN_INITIAL_CONSULTATIONS,
  ADMIN_INITIAL_CUSTOMERS,
} from "@/data/adminMockData";

import { constantTimeEqual } from "@/lib/security";

interface AdminContextType {
  orders: AdminOrder[];
  consultations: AdminConsultation[];
  customers: AdminCustomer[];
  isCloudConnected: boolean;
  isAdminAuthenticated: boolean;
  authenticateAdmin: (pin: string) => Promise<boolean>;
  logoutAdmin: () => void;
  addOrder: (order: Omit<AdminOrder, "id" | "createdAt">) => void;
  deleteOrder: (orderId: string) => void;
  updateOrderStatus: (
    orderId: string,
    shippingStatus: AdminOrder["shippingStatus"],
    courierName?: AdminOrder["courierName"],
    trackingCode?: string,
    paymentStatus?: AdminOrder["paymentStatus"]
  ) => void;
  updateConsultationStatus: (
    consultationId: string,
    status: AdminConsultation["status"],
    zoomMeetingUrl?: string,
    paymentStatus?: AdminConsultation["paymentStatus"]
  ) => void;
  deleteConsultation: (consultationId: string) => void;
  exportBackupJson: () => void;
  importBackupJson: (rawJson: string) => { success: boolean; error?: string };
  exportToCsv: (type: "orders" | "consultations" | "customers") => void;
  metrics: {
    totalRevenue: number;
    revenueGrowthPct: number;
    totalBooksSold: number;
    pendingDeliveryCount: number;
    totalCustomersCount: number;
    upcomingConsultationsCount: number;
  };
}

const AdminContext = createContext<AdminContextType | undefined>(undefined);

const ADMIN_STORAGE_KEY = "ahmed_alshawa_admin_auth";
const ADMIN_LOCKOUT_KEY = "ahmed_alshawa_admin_lockout";
const ADMIN_PIN_SALT = "alshawa_salt_2026:";
// Salted SHA-256 hash — plaintext PIN is never stored in the client bundle
const ADMIN_PIN_HASH = "c6a54165b44c738995cdc02d154215550ec99c219bdfa556f10c5d6aa819199e";

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuf = await window.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<AdminOrder[]>(ADMIN_INITIAL_ORDERS);
  const [consultations, setConsultations] = useState<AdminConsultation[]>(ADMIN_INITIAL_CONSULTATIONS);
  const [customers, setCustomers] = useState<AdminCustomer[]>(ADMIN_INITIAL_CUSTOMERS);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);

  useEffect(() => {
    const loadFromStorage = () => {
      try {
        const savedAuth = sessionStorage.getItem(ADMIN_STORAGE_KEY);
        if (savedAuth === "true") {
          setIsAdminAuthenticated(true);
        }
        const savedOrders = localStorage.getItem("ahmed_admin_orders");
        if (savedOrders) setOrders(JSON.parse(savedOrders));

        const savedConsultations = localStorage.getItem("ahmed_admin_consultations");
        if (savedConsultations) setConsultations(JSON.parse(savedConsultations));
      } catch (e) {
        console.warn("Admin storage load:", e);
      }
    };

    const loadFromCloud = async () => {
      if (!isSupabaseConfigured) return;
      try {
        const [{ data: remoteOrders }, { data: remoteBookings }] = await Promise.all([
          (supabase.from("book_orders") as any)
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          (supabase.from("consultation_bookings") as any)
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
        ]);

        if (Array.isArray(remoteOrders) && remoteOrders.length > 0) {
          const mapped: AdminOrder[] = remoteOrders.map((o: any) => ({
            id: o.id,
            orderNumber: o.order_number,
            customerName: o.customer_name,
            customerPhone: o.customer_phone,
            customerEmail: o.customer_email || "",
            shippingCity: o.shipping_city,
            shippingAddress: o.shipping_address,
            bookTitle: o.book_title,
            quantity: Number(o.quantity) || 1,
            totalPrice: Number(o.amount_sar) || 0,
            paymentMethod: String(o.payment_method || "BANK_TRANSFER").toUpperCase() as AdminOrder["paymentMethod"],
            paymentStatus: String(o.payment_status || "PENDING").toUpperCase() as AdminOrder["paymentStatus"],
            shippingStatus: String(o.shipping_status || "PROCESSING").toUpperCase() as AdminOrder["shippingStatus"],
            courierName: (o.courier_name || "SMSA") as AdminOrder["courierName"],
            trackingCode: o.tracking_code || "",
            notes: o.notes || "",
            createdAt: o.created_at,
          }));
          setOrders(mapped);
          try {
            localStorage.setItem("ahmed_admin_orders", JSON.stringify(mapped));
          } catch {}
        }

        if (Array.isArray(remoteBookings) && remoteBookings.length > 0) {
          const mappedBookings: AdminConsultation[] = remoteBookings.map((b: any) => ({
            id: b.id,
            clientName: b.client_name,
            clientPhone: b.client_phone,
            clientEmail: b.client_email || "",
            sessionType:
              b.session_type === "online_zoom"
                ? "استشارة تسويقية عن بُعد (Zoom)"
                : "جلسة حضورية خاصة في جدة",
            delivery: b.session_type === "online_zoom" ? "ONLINE_ZOOM" : "IN_PERSON",
            date: b.session_date,
            timeSlot: b.time_slot,
            price: Number(b.price_sar) || 800,
            status: String(b.status || "UPCOMING").toUpperCase() as AdminConsultation["status"],
            paymentStatus: String(b.payment_status || "PENDING").toUpperCase() as AdminConsultation["paymentStatus"],
            paymentMethod: "BANK_TRANSFER",
            zoomMeetingUrl: b.zoom_url || "",
            intakeAnswers: {
              businessField: b.intake_data?.businessField || "",
              socialLink: b.intake_data?.socialLink || "",
              marketingChallenge: b.intake_data?.marketingChallenge || "",
              currentBudget: b.intake_data?.currentBudget || "",
            },
            createdAt: b.created_at,
          }));
          setConsultations(mappedBookings);
          try {
            localStorage.setItem("ahmed_admin_consultations", JSON.stringify(mappedBookings));
          } catch {}
        }
      } catch (err) {
        console.warn("Cloud admin sync skipped:", err);
      }
    };

    loadFromStorage();
    loadFromCloud();
    window.addEventListener("storage", loadFromStorage);
    window.addEventListener("focus", loadFromStorage);
    return () => {
      window.removeEventListener("storage", loadFromStorage);
      window.removeEventListener("focus", loadFromStorage);
    };
  }, []);

  const authenticateAdmin = async (pin: string): Promise<boolean> => {
    try {
      const lockRaw = localStorage.getItem(ADMIN_LOCKOUT_KEY) || sessionStorage.getItem(ADMIN_LOCKOUT_KEY);
      if (lockRaw) {
        const lockState = JSON.parse(lockRaw) as { count: number; lockedUntil: number };
        if (lockState.lockedUntil && Date.now() < lockState.lockedUntil) {
          return false;
        }
      }
    } catch {}

    const candidateHash = await sha256Hex(`${ADMIN_PIN_SALT}${pin.trim()}`);
    if (constantTimeEqual(candidateHash, ADMIN_PIN_HASH)) {
      setIsAdminAuthenticated(true);
      sessionStorage.setItem(ADMIN_STORAGE_KEY, "true");
      localStorage.removeItem(ADMIN_LOCKOUT_KEY);
      sessionStorage.removeItem(ADMIN_LOCKOUT_KEY);
      return true;
    }

    try {
      const lockRaw = localStorage.getItem(ADMIN_LOCKOUT_KEY) || sessionStorage.getItem(ADMIN_LOCKOUT_KEY);
      const prev = lockRaw ? JSON.parse(lockRaw) : { count: 0, lockedUntil: 0 };
      const nextCount = (prev.count || 0) + 1;
      const lockedUntil = nextCount >= 3 ? Date.now() + 15 * 60 * 1000 : 0;
      const payload = JSON.stringify({ count: nextCount, lockedUntil });
      localStorage.setItem(ADMIN_LOCKOUT_KEY, payload);
      sessionStorage.setItem(ADMIN_LOCKOUT_KEY, payload);
    } catch {}

    return false;
  };

  const logoutAdmin = () => {
    setIsAdminAuthenticated(false);
    sessionStorage.removeItem(ADMIN_STORAGE_KEY);
  };

  const addOrder = (order: Omit<AdminOrder, "id" | "createdAt">) => {
    const newOrder: AdminOrder = {
      ...order,
      id: `ord-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setOrders((prev) => {
      const updated = [newOrder, ...prev];
      try {
        localStorage.setItem("ahmed_admin_orders", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const deleteOrder = (orderId: string) => {
    setOrders((prev) => {
      const updated = prev.filter((o) => o.id !== orderId);
      try {
        localStorage.setItem("ahmed_admin_orders", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (isSupabaseConfigured) {
      (supabase.from("book_orders") as any).delete().eq("id", orderId).catch(() => {});
    }
  };

  const updateOrderStatus = (
    orderId: string,
    shippingStatus: AdminOrder["shippingStatus"],
    courierName?: AdminOrder["courierName"],
    trackingCode?: string,
    paymentStatus?: AdminOrder["paymentStatus"]
  ) => {
    setOrders((prev) => {
      const updated = prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            shippingStatus,
            courierName: courierName || o.courierName,
            trackingCode: trackingCode !== undefined ? trackingCode : o.trackingCode,
            paymentStatus: paymentStatus || o.paymentStatus,
          };
        }
        return o;
      });
      try {
        localStorage.setItem("ahmed_admin_orders", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (isSupabaseConfigured) {
      const payload: Record<string, any> = {
        shipping_status: shippingStatus.toLowerCase(),
        updated_at: new Date().toISOString(),
      };
      if (courierName) payload.courier_name = courierName;
      if (trackingCode !== undefined) payload.tracking_code = trackingCode;
      if (paymentStatus) payload.payment_status = paymentStatus.toLowerCase();
      (supabase.from("book_orders") as any).update(payload).eq("id", orderId).catch(() => {});
    }
  };

  const updateConsultationStatus = (
    consultationId: string,
    status: AdminConsultation["status"],
    zoomMeetingUrl?: string,
    paymentStatus?: AdminConsultation["paymentStatus"]
  ) => {
    setConsultations((prev) => {
      const updated = prev.map((c) => {
        if (c.id === consultationId) {
          return {
            ...c,
            status,
            zoomMeetingUrl: zoomMeetingUrl !== undefined ? zoomMeetingUrl : c.zoomMeetingUrl,
            paymentStatus: paymentStatus || c.paymentStatus,
          };
        }
        return c;
      });
      try {
        localStorage.setItem("ahmed_admin_consultations", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (isSupabaseConfigured) {
      const payload: Record<string, any> = {
        status: status.toLowerCase(),
        updated_at: new Date().toISOString(),
      };
      if (zoomMeetingUrl !== undefined) payload.zoom_url = zoomMeetingUrl;
      if (paymentStatus) payload.payment_status = paymentStatus.toLowerCase();
      (supabase.from("consultation_bookings") as any).update(payload).eq("id", consultationId).catch(() => {});
    }
  };

  const deleteConsultation = (consultationId: string) => {
    setConsultations((prev) => {
      const updated = prev.filter((c) => c.id !== consultationId);
      try {
        localStorage.setItem("ahmed_admin_consultations", JSON.stringify(updated));
      } catch {}
      return updated;
    });
    if (isSupabaseConfigured) {
      (supabase.from("consultation_bookings") as any).delete().eq("id", consultationId).catch(() => {});
    }
  };

  const exportBackupJson = () => {
    const payload = JSON.stringify({ orders, consultations, exportedAt: new Date().toISOString() }, null, 2);
    const blob = new Blob([payload], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `alshawa-orders-backup-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importBackupJson = (rawJson: string): { success: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(rawJson);
      if (Array.isArray(parsed.orders)) {
        setOrders(parsed.orders);
        localStorage.setItem("ahmed_admin_orders", JSON.stringify(parsed.orders));
      }
      if (Array.isArray(parsed.consultations)) {
        setConsultations(parsed.consultations);
        localStorage.setItem("ahmed_admin_consultations", JSON.stringify(parsed.consultations));
      }
      return { success: true };
    } catch {
      return { success: false, error: "ملف النسخة الاحتياطية غير صالح." };
    }
  };

  const exportToCsv = (type: "orders" | "consultations" | "customers") => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let filename = `ahmed-alshawa-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (type === "orders") {
      headers = ["OrderNumber", "CustomerName", "Phone", "City", "BookTitle", "Quantity", "TotalSAR", "PaymentMethod", "ShippingStatus", "Courier", "TrackingCode"];
      rows = orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.customerPhone,
        o.shippingCity,
        `"${o.bookTitle}"`,
        String(o.quantity),
        String(o.totalPrice),
        o.paymentMethod,
        o.shippingStatus,
        o.courierName,
        o.trackingCode || "",
      ]);
    } else if (type === "consultations") {
      headers = ["ClientName", "Phone", "Email", "SessionType", "Date", "Time", "PriceSAR", "Status", "BusinessField"];
      rows = consultations.map((c) => [
        c.clientName,
        c.clientPhone,
        c.clientEmail,
        `"${c.sessionType}"`,
        `"${c.date}"`,
        c.timeSlot,
        String(c.price),
        c.status,
        `"${c.intakeAnswers?.businessField || ""}"`,
      ]);
    } else {
      headers = ["Name", "Phone", "Email", "City", "Tag", "TotalSpentSAR", "OrdersCount", "EnrolledCourses"];
      rows = customers.map((c) => [
        c.name,
        c.phone,
        c.email,
        c.city,
        c.tag,
        String(c.totalSpent),
        String(c.totalOrdersCount),
        String(c.enrolledCoursesCount),
      ]);
    }

    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const derivedCustomers: AdminCustomer[] = React.useMemo(() => {
    const map = new Map<string, AdminCustomer>();
    for (const o of orders) {
      const key = o.customerPhone || o.customerEmail || o.customerName;
      const existing = map.get(key);
      if (existing) {
        existing.totalSpent += o.totalPrice;
        existing.totalOrdersCount += o.quantity || 1;
        existing.tag = existing.consultationsCount > 0 ? "ALL_PRODUCTS" : "BOOK_BUYER";
      } else {
        map.set(key, {
          id: `cust-${key}`,
          name: o.customerName,
          phone: o.customerPhone,
          email: o.customerEmail || "",
          city: o.shippingCity,
          tag: "BOOK_BUYER",
          totalSpent: o.totalPrice,
          totalOrdersCount: o.quantity || 1,
          enrolledCoursesCount: 0,
          consultationsCount: 0,
          lastActive: o.createdAt,
          createdAt: o.createdAt,
        });
      }
    }
    for (const c of consultations) {
      const key = c.clientPhone || c.clientEmail || c.clientName;
      const existing = map.get(key);
      if (existing) {
        existing.totalSpent += c.price;
        existing.consultationsCount += 1;
        existing.tag = existing.totalOrdersCount > 0 ? "ALL_PRODUCTS" : "VIP_CONSULTING";
      } else {
        map.set(key, {
          id: `cust-${key}`,
          name: c.clientName,
          phone: c.clientPhone,
          email: c.clientEmail || "",
          city: "جدة",
          tag: "VIP_CONSULTING",
          totalSpent: c.price,
          totalOrdersCount: 0,
          enrolledCoursesCount: 0,
          consultationsCount: 1,
          lastActive: c.createdAt,
          createdAt: c.createdAt,
        });
      }
    }
    return Array.from(map.values());
  }, [orders, consultations]);

  const effectiveCustomers = customers.length > 0 ? customers : derivedCustomers;

  // Aggregated KPIs (real data only, no dummy offsets)
  const totalRevenue =
    orders.reduce((sum, o) => sum + o.totalPrice, 0) +
    consultations.reduce((sum, c) => sum + c.price, 0);

  const pendingDeliveryCount = orders.filter((o) => o.shippingStatus !== "DELIVERED" && o.shippingStatus !== "CANCELLED").length;
  const upcomingConsultationsCount = consultations.filter((c) => c.status === "UPCOMING").length;

  const metrics = {
    totalRevenue,
    revenueGrowthPct: 0,
    totalBooksSold: orders.reduce((sum, o) => sum + (o.quantity || 1), 0),
    pendingDeliveryCount,
    totalCustomersCount: effectiveCustomers.length,
    upcomingConsultationsCount,
  };

  return (
    <AdminContext.Provider
      value={{
        orders,
        consultations,
        customers: effectiveCustomers,
        isCloudConnected: isSupabaseConfigured,
        isAdminAuthenticated,
        authenticateAdmin,
        logoutAdmin,
        addOrder,
        deleteOrder,
        updateOrderStatus,
        updateConsultationStatus,
        deleteConsultation,
        exportBackupJson,
        importBackupJson,
        exportToCsv,
        metrics,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error("useAdmin must be used within an AdminProvider");
  }
  return context;
}
