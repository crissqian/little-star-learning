import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fscnzyihywubexjydxpz.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZzY256eWloeXd1YmV4anlkeHB6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2NTkyMTksImV4cCI6MjExMTIzNTIxOX0.BYC-aAgb2IrSuoIde0QMNETp78CdF0wjc_yAkSjY0CQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const SUPABASE_CONFIG = {
  url: SUPABASE_URL,
  anonKey: SUPABASE_ANON_KEY,
};

export function isValidFamilyCode(code: string): boolean {
  return /^[A-Z0-9]{8}$/.test(code);
}
