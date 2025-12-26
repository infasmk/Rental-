
import { createClient } from '@supabase/supabase-js';

// Credentials pulled from Environment Variables for security
// On Vercel, set these in the project settings
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || 'https://fbyainbqdpwvhwoariaq.supabase.co';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || 'sb_publishable_EMIdTK5ICYqqEbQPP4qlCA_XRb9g9Hu';

const isPlaceholder = (url: string) => 
  !url || url.includes('your-project-url') || url.includes('YOUR_PROJECT_URL');

export const isConfigured = !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseAnonKey);

export const supabase = isConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
