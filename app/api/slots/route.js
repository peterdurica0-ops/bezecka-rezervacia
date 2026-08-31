import { getAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const NO_STORE = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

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

    if (error)
      return Response.json({ error: error.message }, { status: 500, headers: NO_STORE });
    return Response.json({ slots: data || [] }, { headers: NO_STORE });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500, headers: NO_STORE });
  }
}
