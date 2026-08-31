import { getAdmin } from "@/lib/supabaseAdmin";

export const dynamic = "force-dynamic";

function authed(request) {
  const code = request.headers.get("x-coach-code");
  return Boolean(code) && code === process.env.COACH_CODE;
}

// Odstrániť termín.
export async function DELETE(request, { params }) {
  if (!authed(request))
    return Response.json({ error: "Neautorizované." }, { status: 401 });
  try {
    const supabase = getAdmin();
    const { error } = await supabase.from("slots").delete().eq("id", params.id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}

// Uvoľniť obsadený termín späť na voľný (zrušiť rezerváciu).
export async function PATCH(request, { params }) {
  if (!authed(request))
    return Response.json({ error: "Neautorizované." }, { status: 401 });
  try {
    const supabase = getAdmin();
    const { error } = await supabase
      .from("slots")
      .update({
        status: "free",
        client_name: null,
        client_contact: null,
        client_note: null,
        booked_at: null,
      })
      .eq("id", params.id);
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}
