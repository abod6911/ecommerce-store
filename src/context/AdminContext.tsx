"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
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
  isAdminAuthenticated: boolean;
  authenticateAdmin: (pin: string) => Promise<boolean>;
  logoutAdmin: () => void;
  updateOrderStatus: (
    orderId: string,
    shippingStatus: AdminOrder["shippingStatus"],
    courierName?: AdminOrder["courierName"],
    trackingCode?: string
  ) => void;
  updateConsultationStatus: (
    consultationId: string,
    status: AdminConsultation["status"],
    zoomMeetingUrl?: string
  ) => void;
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

  const updateOrderStatus = (
    orderId: string,
    shippingStatus: AdminOrder["shippingStatus"],
    courierName?: AdminOrder["courierName"],
    trackingCode?: string
  ) => {
    setOrders((prev) => {
      const updated = prev.map((o) => {
        if (o.id === orderId) {
          return {
            ...o,
            shippingStatus,
            courierName: courierName || o.courierName,
            trackingCode: trackingCode !== undefined ? trackingCode : o.trackingCode,
          };
        }
        return o;
      });
      localStorage.setItem("ahmed_admin_orders", JSON.stringify(updated));
      return updated;
    });
  };

  const updateConsultationStatus = (
    consultationId: string,
    status: AdminConsultation["status"],
    zoomMeetingUrl?: string
  ) => {
    setConsultations((prev) => {
      const updated = prev.map((c) => {
        if (c.id === consultationId) {
          return {
            ...c,
            status,
            zoomMeetingUrl: zoomMeetingUrl || c.zoomMeetingUrl,
          };
        }
        return c;
      });
      localStorage.setItem("ahmed_admin_consultations", JSON.stringify(updated));
      return updated;
    });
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
    totalCustomersCount: customers.length,
    upcomingConsultationsCount,
  };

  return (
    <AdminContext.Provider
      value={{
        orders,
        consultations,
        customers,
        isAdminAuthenticated,
        authenticateAdmin,
        logoutAdmin,
        updateOrderStatus,
        updateConsultationStatus,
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
