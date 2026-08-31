import { getAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

function authed(request) {
  const code = request.headers.get("x-coach-code");
  return Boolean(code) && code === process.env.COACH_CODE;
}

// Úplný zoznam termínov vrátane rezervácií (len pre trénera).
export async function GET(request) {
  if (!authed(request))
    return Response.json({ error: "Neautorizované." }, { status: 401 });
  try {
    const supabase = getAdmin();
    const { data, error } = await supabase
      .from("slots")
      .select("*")
      .order("date", { ascending: true })
      .order("time", { ascending: true });
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ slots: data || [] });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// Pridanie jedného alebo viacerých voľných termínov.
export async function POST(request) {
  if (!authed(request))
    return Response.json({ error: "Neautorizované." }, { status: 401 });
  try {
    const body = await request.json();
    const rows = (body.slots || [])
      .filter((s) => s && s.date && s.time)
      .map((s) => ({
        date: s.date,
        time: s.time,
        duration: Number(s.duration) || 45,
        note: String(s.note || "").slice(0, 200),
        status: "free",
      }));
    if (rows.length === 0)
      return Response.json({ error: "Žiadne termíny na pridanie." }, { status: 400 });

    const supabase = getAdmin();
    const { error } = await supabase.from("slots").insert(rows);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true, added: rows.length });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
