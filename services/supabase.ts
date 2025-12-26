
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.7';

// Your Supabase credentials
const supabaseUrl = 'https://fbyainbqdpwvhwoariaq.supabase.co';
const supabaseAnonKey = 'sb_publishable_EMIdTK5ICYqqEbQPP4qlCA_XRb9g9Hu';

// Check if we have real credentials or if we are still using placeholders
const isPlaceholder = (url: string) => 
  !url || url.includes('your-project-url') || url.includes('YOUR_PROJECT_URL');

// Export a flag so the UI can adapt
export const isConfigured = !isPlaceholder(supabaseUrl) && !isPlaceholder(supabaseAnonKey);

// Initialize client only if configured to avoid "Failed to fetch" on startup
export const supabase = isConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
