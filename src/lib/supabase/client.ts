import { createBrowserClient } from "@supabase/ssr";
import { Database } from "./types";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    !rawUrl.includes("demo-alshawa-platform") &&
    !rawAnonKey.includes("demo-alshawa")
);

const supabaseUrl = rawUrl || "https://demo-alshawa-platform.supabase.co";
const supabaseAnonKey =
  rawAnonKey || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.demo-alshawa-anon-key";

export function createClient() {
  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}

export const supabase = createClient();
