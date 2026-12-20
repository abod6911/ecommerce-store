import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getAssetPath(path: string): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }

  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  const strippedPath = cleanPath.replace(/^\/ecommerce-store/, "");
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

  return `${basePath}${strippedPath}`;
}

export function formatSAR(amount: number): string {
  if (isNaN(amount)) return "0 ر.س";
  return `${amount.toLocaleString("en-US")} ر.س`;
}

export function formatNumber(num: number): string {
  return num.toLocaleString("en-US");
}

export function formatArabicDate(dateString: string | Date): string {
  const date = new Date(dateString);
  const options: Intl.DateTimeFormatOptions = {
    calendar: "gregory",
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  return new Intl.DateTimeFormat("ar-EG", options).format(date);
}

export function calculateCartSummary(subtotal: number, shipping: number = 0, discount: number = 0) {
  const discountedSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
  // Prices shown across the store are VAT-inclusive (15% Saudi Arabia VAT)
  const vatAmount = Math.round(((discountedSubtotal * 15) / 115) * 100) / 100;
  const total = Math.max(0, Math.round((discountedSubtotal + shipping) * 100) / 100);

  return {
    subtotal: discountedSubtotal,
    vatAmount,
    shipping,
    discount,
    total,
  };
}
