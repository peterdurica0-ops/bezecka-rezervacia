import { getAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Neplatné dáta." }, { status: 400 });
  }

  const { slotId, name, contact, note } = body || {};
  if (!slotId || !name || !contact) {
    return Response.json({ error: "Chýba meno alebo kontakt." }, { status: 400 });
  }

  const supabase = getAdmin();

  // Podmienený update: obsadíme termín IBA ak je ešte voľný.
  // Ak si ho medzitým vzal niekto iný, vráti sa 0 riadkov → 409.
  const { data, error } = await supabase
    .from("slots")
    .update({
      status: "booked",
      client_name: String(name).slice(0, 120),
      client_contact: String(contact).slice(0, 160),
      client_note: String(note || "").slice(0, 500),
      booked_at: new Date().toISOString(),
    })
    .eq("id", slotId)
    .eq("status", "free")
    .select();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!data || data.length === 0) {
    return Response.json(
      { error: "Termín je už obsadený. Vyber prosím iný." },
      { status: 409 }
    );
  }

  const slot = data[0];
  // Bez e-mailu: rezervácia sa uloží do databázy a tréner ju vidí v appke.
  return Response.json({ ok: true, slot: { date: slot.date, time: slot.time } });
}
