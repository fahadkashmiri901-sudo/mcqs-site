import { createClient } from "@supabase/supabase-js";

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://zxvieojhrsoshxcxetai.supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_IclL8zE10PiTk6X2nWurrg_ud8MX2kA";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
