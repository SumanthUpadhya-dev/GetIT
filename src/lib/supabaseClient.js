import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

export const supabase = env.isConfigured
  ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : null;
