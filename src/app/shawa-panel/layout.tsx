import type { Metadata } from "next";
import AdminLayoutClient from "@/components/admin/pages/AdminLayoutClient";

export const metadata: Metadata = {
  title: "لوحة التحكم الخاصة",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function ShawaPanelLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
