import { getAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

// Verejné: vráti iba VOĽNÉ nadchádzajúce termíny a len nekritické stĺpce.
// Zámerne nevraciame meno/kontakt klientov – tie ostávajú súkromné.
export async function GET() {
  try {
    const supabase = getAdmin();
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("slots")
      .select("id,date,time,duration,note,status")
      .eq("status", "free")
      .gte("date", today)
      .order("date", { ascending: true })
      .order("time", { ascending: true });

    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ slots: data || [] });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
