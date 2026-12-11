import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DEFAULT_SUPABASE_URL = "https://zxvieojhrsoshxcxetai.supabase.co";
const DEFAULT_SUPABASE_KEY = "sb_publishable_IclL8zE10PiTk6X2nWurrg_ud8MX2kA";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseUrl =
  rawUrl && (rawUrl.startsWith("https://") || rawUrl.startsWith("http://"))
    ? rawUrl
    : DEFAULT_SUPABASE_URL;

const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_KEY;

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);
