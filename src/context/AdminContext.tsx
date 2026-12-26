"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import {
  AdminOrder,
  AdminConsultation,
  AdminCustomer,
  ADMIN_INITIAL_ORDERS,
  ADMIN_INITIAL_CONSULTATIONS,
  ADMIN_INITIAL_CUSTOMERS,
} from "@/data/adminMockData";
import {
  constantTimeEqual,
  escapeCsvCell,
  generateRandomSaltHex,
  pbkdf2Hex,
  safeStorageGet,
  safeStorageRemove,
  safeStorageSet,
} from "@/lib/security";

interface AdminContextType {
  orders: AdminOrder[];
  consultations: AdminConsultation[];
  customers: AdminCustomer[];
  isCloudConnected: boolean;
  isAdminAuthenticated: boolean;
  usingDefaultPassphrase: boolean;
  authenticateAdmin: (passphrase: string) => Promise<boolean>;
  changeLocalPassphrase: (
    currentPass: string,
    nextPass: string
  ) => Promise<{ success: boolean; error?: string }>;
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

const ADMIN_LOCKOUT_KEY = "ahmed_alshawa_admin_lockout_v2";
const CUSTOM_PASS_KEY = "ahmed_alshawa_panel_pass_v2";
const IDLE_LOCK_MS = 30 * 60 * 1000; // Auto-lock after 30 minutes of inactivity

// PBKDF2-SHA256 (120,000 iterations) default preview passphrase verifier (never stored in plaintext)
const DEFAULT_PBKDF2_SALT = "alshawa_pbkdf2_2026_v2";
const DEFAULT_PBKDF2_HASH = "c3cec609a53ff306d6e3f2eee9f689b1be2f53b8c619380fbf7c3ffa7f5cc047";

interface StoredPassVerifier {
  salt: string;
  hash: string;
  iterations: number;
}

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<AdminOrder[]>(ADMIN_INITIAL_ORDERS);
  const [consultations, setConsultations] = useState<AdminConsultation[]>(ADMIN_INITIAL_CONSULTATIONS);
  const [customers] = useState<AdminCustomer[]>(ADMIN_INITIAL_CUSTOMERS);
  // In-memory only: never auto-unlock from a raw boolean in sessionStorage/localStorage
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [usingDefaultPassphrase, setUsingDefaultPassphrase] = useState(true);

  const logoutAdmin = useCallback(() => {
    setIsAdminAuthenticated(false);
  }, []);

  // Load orders/consultations and check custom passphrase presence
  useEffect(() => {
    const loadFromStorage = () => {
      if (typeof window === "undefined") return;
      const savedOrders = safeStorageGet<AdminOrder[] | null>(
        window.localStorage,
        "ahmed_admin_orders",
        null
      );
      if (Array.isArray(savedOrders)) setOrders(savedOrders);

      const savedConsultations = safeStorageGet<AdminConsultation[] | null>(
        window.localStorage,
        "ahmed_admin_consultations",
        null
      );
      if (Array.isArray(savedConsultations)) setConsultations(savedConsultations);

      const customPass = safeStorageGet<StoredPassVerifier | null>(
        window.localStorage,
        CUSTOM_PASS_KEY,
        null
      );
      setUsingDefaultPassphrase(!(customPass && customPass.salt && customPass.hash));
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
          safeStorageSet(window.localStorage, "ahmed_admin_orders", mapped);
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
          safeStorageSet(window.localStorage, "ahmed_admin_consultations", mappedBookings);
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

  // Auto-lock after 30 minutes of inactivity when unlocked locally
  useEffect(() => {
    if (!isAdminAuthenticated) return;
    let timeoutId: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsAdminAuthenticated(false);
      }, IDLE_LOCK_MS);
    };

    const events = ["pointerdown", "keydown", "scroll", "mousemove"];
    resetTimer();
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));

    return () => {
      clearTimeout(timeoutId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [isAdminAuthenticated]);

  const verifyLocalPassphrase = async (candidate: string): Promise<boolean> => {
    const customPass = safeStorageGet<StoredPassVerifier | null>(
      window.localStorage,
      CUSTOM_PASS_KEY,
      null
    );
    const activeSalt = customPass?.salt || DEFAULT_PBKDF2_SALT;
    const activeHash = customPass?.hash || DEFAULT_PBKDF2_HASH;
    const iterations = customPass?.iterations || 120000;

    const derived = await pbkdf2Hex(candidate, activeSalt, iterations);
    return constantTimeEqual(derived, activeHash);
  };

  const authenticateAdmin = async (passphrase: string): Promise<boolean> => {
    // In production cloud mode, client-side passphrase bypass is completely disabled
    if (isSupabaseConfigured) {
      return false;
    }

    const lockState = safeStorageGet<{ count: number; lockedUntil: number }>(
      window.localStorage,
      ADMIN_LOCKOUT_KEY,
      { count: 0, lockedUntil: 0 }
    );
    if (lockState.lockedUntil && Date.now() < lockState.lockedUntil) {
      return false;
    }

    const isValid = await verifyLocalPassphrase(passphrase.trim());
    if (isValid) {
      setIsAdminAuthenticated(true);
      safeStorageRemove(window.localStorage, ADMIN_LOCKOUT_KEY);
      return true;
    }

    const nextCount = (lockState.count || 0) + 1;
    const lockedUntil = nextCount >= 3 ? Date.now() + 15 * 60 * 1000 : 0;
    safeStorageSet(window.localStorage, ADMIN_LOCKOUT_KEY, { count: nextCount, lockedUntil });
    return false;
  };

  const changeLocalPassphrase = async (
    currentPass: string,
    nextPass: string
  ): Promise<{ success: boolean; error?: string }> => {
    if (isSupabaseConfigured) {
      return {
        success: false,
        error: "في وضع السحابة (Supabase)، يتم تغيير كلمة المرور من إعدادات الحساب السحابي.",
      };
    }

    const trimmedCurrent = currentPass.trim();
    const trimmedNext = nextPass.trim();

    if (trimmedNext.length < 8) {
      return { success: false, error: "يجب أن تتكون كلمة المرور الجديدة من 8 أحرف على الأقل." };
    }

    const ok = await verifyLocalPassphrase(trimmedCurrent);
    if (!ok) {
      return { success: false, error: "كلمة المرور الحالية غير صحيحة." };
    }

    const newSalt = generateRandomSaltHex(16);
    const newHash = await pbkdf2Hex(trimmedNext, newSalt, 120000);
    const saved = safeStorageSet(window.localStorage, CUSTOM_PASS_KEY, {
      salt: newSalt,
      hash: newHash,
      iterations: 120000,
    });

    if (!saved) {
      return { success: false, error: "تعذر حفظ كلمة المرور في المتصفح." };
    }

    setUsingDefaultPassphrase(false);
    return { success: true };
  };

  const addOrder = (order: Omit<AdminOrder, "id" | "createdAt">) => {
    const newOrder: AdminOrder = {
      ...order,
      id: `ord-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setOrders((prev) => {
      const updated = [newOrder, ...prev];
      safeStorageSet(window.localStorage, "ahmed_admin_orders", updated);
      return updated;
    });
  };

  const deleteOrder = (orderId: string) => {
    setOrders((prev) => {
      const updated = prev.filter((o) => o.id !== orderId);
      safeStorageSet(window.localStorage, "ahmed_admin_orders", updated);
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
      safeStorageSet(window.localStorage, "ahmed_admin_orders", updated);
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
      safeStorageSet(window.localStorage, "ahmed_admin_consultations", updated);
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
      safeStorageSet(window.localStorage, "ahmed_admin_consultations", updated);
      return updated;
    });
    if (isSupabaseConfigured) {
      (supabase.from("consultation_bookings") as any).delete().eq("id", consultationId).catch(() => {});
    }
  };

  const exportBackupJson = () => {
    const payload = JSON.stringify(
      { orders, consultations, exportedAt: new Date().toISOString() },
      null,
      2
    );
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
        safeStorageSet(window.localStorage, "ahmed_admin_orders", parsed.orders);
      }
      if (Array.isArray(parsed.consultations)) {
        setConsultations(parsed.consultations);
        safeStorageSet(window.localStorage, "ahmed_admin_consultations", parsed.consultations);
      }
      return { success: true };
    } catch {
      return { success: false, error: "ملف النسخة الاحتياطية غير صالح." };
    }
  };

  const exportToCsv = (type: "orders" | "consultations" | "customers") => {
    let headers: string[] = [];
    let rows: unknown[][] = [];
    const filename = `ahmed-alshawa-${type}-${new Date().toISOString().slice(0, 10)}.csv`;

    if (type === "orders") {
      headers = ["OrderNumber", "CustomerName", "Phone", "City", "BookTitle", "Quantity", "TotalSAR", "PaymentMethod", "ShippingStatus", "Courier", "TrackingCode"];
      rows = orders.map((o) => [
        o.orderNumber,
        o.customerName,
        o.customerPhone,
        o.shippingCity,
        o.bookTitle,
        o.quantity,
        o.totalPrice,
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
        c.sessionType,
        c.date,
        c.timeSlot,
        c.price,
        c.status,
        c.intakeAnswers?.businessField || "",
      ]);
    } else {
      headers = ["Name", "Phone", "Email", "City", "Tag", "TotalSpentSAR", "OrdersCount", "EnrolledCourses"];
      rows = effectiveCustomers.map((c) => [
        c.name,
        c.phone,
        c.email,
        c.city,
        c.tag,
        c.totalSpent,
        c.totalOrdersCount,
        c.enrolledCoursesCount,
      ]);
    }

    const csvContent =
      "\uFEFF" +
      [headers.map(escapeCsvCell).join(","), ...rows.map((r) => r.map(escapeCsvCell).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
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

  const totalRevenue =
    orders.reduce((sum, o) => sum + o.totalPrice, 0) +
    consultations.reduce((sum, c) => sum + c.price, 0);

  const pendingDeliveryCount = orders.filter(
    (o) => o.shippingStatus !== "DELIVERED" && o.shippingStatus !== "CANCELLED"
  ).length;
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
        usingDefaultPassphrase,
        authenticateAdmin,
        changeLocalPassphrase,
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
