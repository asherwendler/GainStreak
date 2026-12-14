// Reads the Supabase settings from .env.local (or Vercel's environment variables).
export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// True once both values are filled in.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);
