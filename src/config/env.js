const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const rawPublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ||
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ||
  '';

const isPlaceholder = (value) =>
  !value ||
  value.includes('your-project-ref') ||
  value.includes('your-supabase-anon') ||
  value.includes('your-supabase-publishable');

export const env = {
  supabaseUrl: rawUrl,
  supabaseAnonKey: rawPublishableKey,
  isConfigured: !isPlaceholder(rawUrl) && !isPlaceholder(rawPublishableKey)
};
