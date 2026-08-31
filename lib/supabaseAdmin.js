import { createClient } from "@supabase/supabase-js";

// Vytvorí Supabase klienta so service_role kľúčom.
// Používa sa VÝHRADNE na serveri (v API routes) – nikdy nie v prehliadači.
export function getAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Chýba SUPABASE_URL alebo SUPABASE_SERVICE_ROLE_KEY v premenných prostredia."
    );
  }
  return createClient(url, key, { auth: { persistSession: false } });
}
