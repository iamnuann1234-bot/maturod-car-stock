import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://jrwluhjgesuimpbkxvgq.supabase.co';

const supabaseKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'sb_publishable_kz70BehRuawr7OTdr6Cxog_ScWLAEyf';

export const supabase = createClient(supabaseUrl, supabaseKey);