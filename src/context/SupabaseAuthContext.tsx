"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { UserRole } from "@/lib/supabase/types";

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  city?: string;
  avatarUrl?: string;
}

interface SupabaseAuthContextType {
  user: any | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isLoading: boolean;
  isAuthModalOpen: boolean;
  openAuthModal: (defaultMode?: "login" | "register") => void;
  closeAuthModal: () => void;
  signIn: (emailOrPhone: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signUp: (fullName: string, email: string, phone: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  setAdminRole: (isAdmin: boolean) => void;
  setSuperAdminRole: (isSuper: boolean) => void;
  updateProfileLocal: (updates: Partial<UserProfile>) => void;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextType | undefined>(undefined);

const DEMO_SUPER_ADMIN_PROFILE: UserProfile = {
  id: "usr-admin-shawa",
  fullName: "أحمد الشوا (مالك المنصة)",
  email: "admin@ahmedalshawa.com",
  phone: "0555583379",
  role: "super_admin",
  city: "جدة",
};

const DEMO_ADMIN_PROFILE: UserProfile = {
  id: "usr-admin-manager-1",
  fullName: "م. فهد السلمي",
  email: "manager@alshawa.com",
  phone: "0554819203",
  role: "admin",
  city: "جدة",
};

const DEMO_CUSTOMER_PROFILE: UserProfile = {
  id: "usr-vip-saleh",
  fullName: "صالح العتيبي",
  email: "saleh.otaibi@gmail.com",
  phone: "0554819203",
  role: "vip_client",
  city: "الرياض",
};

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  // Load persistent profile on mount
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem("alshawa_auth_profile");
      if (savedProfile) {
        const parsed = JSON.parse(savedProfile);
        // Never trust elevated roles from client-side localStorage
        const safeProfile: UserProfile = {
          ...parsed,
          role: parsed.role === "vip_client" ? "vip_client" : "customer",
        };
        setProfile(safeProfile);
        setUser({ id: safeProfile.id, email: safeProfile.email });
      } else {
        setProfile(null);
        setUser(null);
      }

      // Check active Supabase session only when real credentials are configured
      if (!isSupabaseConfigured) {
        setIsLoading(false);
        return;
      }

      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          setUser(session.user);
          fetchProfile(session.user.id, session.user.email || "");
        }
        setIsLoading(false);
      });

      // Listen to auth state changes
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          setUser(session.user);
          fetchProfile(session.user.id, session.user.email || "");
        } else if (event === "SIGNED_OUT") {
          setUser(null);
          setProfile(null);
          localStorage.removeItem("alshawa_auth_profile");
        }
      });

      return () => {
        subscription.unsubscribe();
      };
    } catch (e) {
      console.warn("Auth initialization:", e);
      setIsLoading(false);
    }
  }, []);

  const fetchProfile = async (userId: string, email: string) => {
    try {
      const { data } = await (supabase.from("profiles") as any)
        .select("*")
        .eq("id", userId)
        .single();

      if (data) {
        const prof: UserProfile = {
          id: data.id,
          fullName: data.full_name,
          email: data.email,
          phone: data.phone,
          role: data.role as UserRole,
          city: data.city || "Jeddah",
        };
        setProfile(prof);
        localStorage.setItem("alshawa_auth_profile", JSON.stringify(prof));
      }
    } catch (err) {
      console.warn("Could not fetch remote profile:", err);
    }
  };

  const openAuthModal = (defaultMode: "login" | "register" = "login") => {
    setAuthMode(defaultMode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const signIn = async (emailOrPhone: string, password?: string) => {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: "خدمة تسجيل الدخول السحابي غير مفعّلة بعد. يمكنك الطلب والحجز مباشرة عبر الواتساب.",
      };
    }

    if (!password) {
      return { success: false, error: "يرجى إدخال كلمة المرور." };
    }

    setIsLoading(true);
    try {
      const cleanEmail = emailOrPhone.includes("@")
        ? emailOrPhone.trim().toLowerCase()
        : `${emailOrPhone.replace(/[^0-9]/g, "")}@alshawa-customer.sa`;

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        setIsLoading(false);
        return { success: false, error: error?.message || "بيانات الدخول غير صحيحة." };
      }

      setUser(data.user);
      await fetchProfile(data.user.id, data.user.email || "");
      closeAuthModal();
      setIsLoading(false);
      return { success: true };
    } catch (e: any) {
      setIsLoading(false);
      return { success: false, error: e?.message || "تعذر تسجيل الدخول حالياً." };
    }
  };

  const signUp = async (fullName: string, email: string, phone: string, password?: string) => {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: "خدمة إنشاء الحساب السحابي غير مفعّلة بعد. يمكنك الطلب والحجز مباشرة عبر الواتساب.",
      };
    }

    if (!password || password.length < 8) {
      return { success: false, error: "يجب أن تتكون كلمة المرور من 8 أحرف على الأقل." };
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (error || !data.user) {
        setIsLoading(false);
        return { success: false, error: error?.message || "تعذر إنشاء الحساب حالياً." };
      }

      await (supabase.from("profiles") as any).upsert({
        id: data.user.id,
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role: "customer",
      });

      const newProf: UserProfile = {
        id: data.user.id,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        role: "customer",
      };
      setProfile(newProf);
      setUser(data.user);
      localStorage.setItem("alshawa_auth_profile", JSON.stringify(newProf));
      closeAuthModal();
      setIsLoading(false);
      return { success: true };
    } catch (e: any) {
      setIsLoading(false);
      return { success: false, error: e?.message || "تعذر إنشاء الحساب حالياً." };
    }
  };

  const signOut = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.warn("Signout warning:", e);
    }
    setUser(null);
    setProfile(null);
    localStorage.removeItem("alshawa_auth_profile");
  };

  const setAdminRole = (_makeAdmin: boolean) => {
    // Client-side privilege escalation is disabled for security.
    // Admin roles must be verified via authenticated Supabase server session.
  };

  const setSuperAdminRole = (_isSuper: boolean) => {
    // Client-side privilege escalation is disabled for security.
  };

  const updateProfileLocal = (updates: Partial<UserProfile>) => {
    if (profile) {
      const updated = { ...profile, ...updates };
      setProfile(updated);
      localStorage.setItem("alshawa_auth_profile", JSON.stringify(updated));
    }
  };

  const isSuperAdmin = profile?.role === "super_admin";
  const isAdmin = profile?.role === "admin" || isSuperAdmin;

  return (
    <SupabaseAuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        isSuperAdmin,
        isLoading,
        isAuthModalOpen,
        openAuthModal,
        closeAuthModal,
        signIn,
        signUp,
        signOut,
        setAdminRole,
        setSuperAdminRole,
        updateProfileLocal,
      }}
    >
      {children}
    </SupabaseAuthContext.Provider>
  );
}

export function useSupabaseAuth() {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error("useSupabaseAuth must be used within a SupabaseAuthProvider");
  }
  return context;
}
