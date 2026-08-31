"use client";

import React, { useState, useEffect, useCallback } from "react";

/* Palette matched to bezeckytrener.sk — brand red on clean light. */
const C = {
  paper: "#F7F7F8",
  card: "#FFFFFF",
  ink: "#191B1F",
  inkSoft: "#6B6E76",
  line: "#E6E6EA",
  brand: "#EF4444",
  brandDeep: "#B91C1C",
  brandSoft: "#FDECEC",
  brandLine: "#F5C9C9",
  mutedBg: "#F1F1F3",
  mutedText: "#83868E",
};

const COACH = process.env.NEXT_PUBLIC_COACH_NAME || "Tréner";
const SERVICE = process.env.NEXT_PUBLIC_COACH_SERVICE || "Bežecký tréning";

const DAYS = ["Ne", "Po", "Ut", "St", "Št", "Pi", "So"];
const MONTHS = [
  "januára", "februára", "marca", "apríla", "mája", "júna",
  "júla", "augusta", "septembra", "októbra", "novembra", "decembra",
];

function fmtDayLabel(iso) {
  const d = new Date(iso + "T00:00:00");
  return `${DAYS[d.getDay()]} · ${d.getDate()}. ${MONTHS[d.getMonth()]}`;
}
function isPast(iso, time) {
  return new Date(`${iso}T${time || "00:00"}:00`).getTime() < Date.now();
}
function groupByDay(list) {
  const map = {};
  for (const s of list) (map[s.date] = map[s.date] || []).push(s);
  return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
}

/* ================================================================== */
export default function Page() {
  const [tab, setTab] = useState("book");
  const [freeSlots, setFreeSlots] = useState([]);
  const [adminSlots, setAdminSlots] = useState([]);
  const [coachCode, setCoachCode] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [lastSeen, setLastSeen] = useState(0);

  const loadFree = useCallback(async () => {
    try {
      const r = await fetch("/api/slots?t=" + Date.now(), { cache: "no-store" });
      const j = await r.json();
      if (r.ok) setFreeSlots(j.slots || []);
    } catch {}
  }, []);

  const loadAdmin = useCallback(async () => {
    if (!unlocked || !coachCode) return;
    try {
      const r = await fetch("/api/admin/slots", {
        cache: "no-store",
        headers: { "x-coach-code": coachCode },
      });
      const j = await r.json();
      if (r.ok) setAdminSlots(j.slots || []);
    } catch {}
  }, [unlocked, coachCode]);

  useEffect(() => {
    try {
      setLastSeen(Number(localStorage.getItem("runbook:lastSeen") || 0));
    } catch {}
  }, []);

  useEffect(() => {
    loadFree();
    loadAdmin();
    const t = setInterval(() => {
      loadFree();
      loadAdmin();
    }, 8000);
    return () => clearInterval(t);
  }, [loadFree, loadAdmin]);

  const markSeen = () => {
    const now = Date.now();
    setLastSeen(now);
    try {
      localStorage.setItem("runbook:lastSeen", String(now));
    } catch {}
  };

  const newBookings = adminSlots.filter(
    (s) =>
      s.status === "booked" &&
      new Date(s.booked_at || 0).getTime() > lastSeen
  ).length;

  /* actions */
  const book = async (slotId, client) => {
    const r = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId, ...client }),
    });
    await loadFree();
    return r.ok;
  };

  const addSlots = async (rows) => {
    await fetch("/api/admin/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-coach-code": coachCode },
      body: JSON.stringify({ slots: rows }),
    });
    await Promise.all([loadAdmin(), loadFree()]);
  };
  const deleteSlot = async (id) => {
    await fetch(`/api/admin/slots/${id}`, {
      method: "DELETE",
      headers: { "x-coach-code": coachCode },
    });
    await Promise.all([loadAdmin(), loadFree()]);
  };
  const freeSlot = async (id) => {
    await fetch(`/api/admin/slots/${id}`, {
      method: "PATCH",
      headers: { "x-coach-code": coachCode },
    });
    await Promise.all([loadAdmin(), loadFree()]);
  };

  return (
    <div style={{ minHeight: "100vh", color: C.ink }}>
      <div style={{ maxWidth: 760, margin: "0 auto" }}>
        <Header
          tab={tab}
          setTab={setTab}
          newBookings={unlocked ? newBookings : 0}
        />
        <div style={{ padding: "0 20px 40px" }}>
          {tab === "book" ? (
            <ClientView slots={freeSlots} onBook={book} />
          ) : unlocked ? (
            <CoachView
              slots={adminSlots}
              newBookings={newBookings}
              onAdd={addSlots}
              onDelete={deleteSlot}
              onFree={freeSlot}
              onMarkSeen={markSeen}
            />
          ) : (
            <PinGate
              onSubmit={async (code) => {
                const r = await fetch("/api/admin/slots", {
                  headers: { "x-coach-code": code },
                });
                if (r.ok) {
                  setCoachCode(code);
                  setUnlocked(true);
                  markSeen();
                  return true;
                }
                return false;
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Header({ tab, setTab, newBookings }) {
  const Tab = ({ id, label, badge }) => {
    const active = tab === id;
    return (
      <button
        onClick={() => setTab(id)}
        className="rb-btn"
        style={{
          position: "relative",
          border: "none",
          cursor: "pointer",
          background: active ? C.brand : "transparent",
          color: active ? "#fff" : "#C7C9CF",
          fontWeight: active ? 700 : 500,
          fontSize: 14,
          padding: "8px 16px",
          borderRadius: 999,
        }}
      >
        {label}
        {badge > 0 && (
          <span
            style={{
              position: "absolute", top: -6, right: -6, background: "#fff",
              color: C.brand, borderRadius: 999, fontSize: 11, fontWeight: 800,
              minWidth: 18, height: 18, lineHeight: "18px", padding: "0 4px",
              border: `1.5px solid ${C.brand}`,
            }}
          >
            {badge}
          </span>
        )}
      </button>
    );
  };
  return (
    <div
      style={{
        background: C.ink, color: "#fff", padding: "26px 20px 20px",
        borderRadius: "0 0 22px 22px", marginBottom: 24,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 10, height: 10, borderRadius: 999, background: C.brand, display: "inline-block" }} />
        <span style={{ fontSize: 13, letterSpacing: ".04em", color: "#B7B9C0" }}>{SERVICE}</span>
      </div>
      <h1 style={{ margin: "6px 0 2px", fontSize: 27, fontWeight: 800, letterSpacing: "-0.02em" }}>
        Konzultácie · {COACH}
      </h1>
      <p style={{ margin: "0 0 18px", color: "#A9ABB3", fontSize: 14 }}>
        Vyber si voľný termín a rezervuj si svoje miesto.
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <Tab id="book" label="Rezervácia" />
        <Tab id="coach" label="Pre trénera" badge={newBookings} />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function PinGate({ onSubmit }) {
  const [v, setV] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div style={{ ...cardStyle, textAlign: "center", padding: 30 }}>
      <p style={{ fontWeight: 700, marginTop: 0 }}>Zadaj kód trénera</p>
      <input
        value={v}
        onChange={(e) => { setV(e.target.value.replace(/\D/g, "").slice(0, 4)); setErr(false); }}
        inputMode="numeric"
        style={{
          ...inputStyle, textAlign: "center", letterSpacing: "0.5em", fontSize: 22,
          maxWidth: 180, margin: "0 auto", borderColor: err ? C.brand : C.line,
        }}
      />
      {err && <p style={{ color: C.brand, fontSize: 13 }}>Nesprávny kód, skús znova.</p>}
      <div>
        <button
          className="rb-btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            const ok = await onSubmit(v);
            setBusy(false);
            if (!ok) setErr(true);
          }}
          style={{ ...primaryBtn, marginTop: 16 }}
        >
          {busy ? "Overujem…" : "Odomknúť"}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function ClientView({ slots, onBook }) {
  const [booking, setBooking] = useState(null);
  const [done, setDone] = useState(null);
  const [form, setForm] = useState({ name: "", contact: "", note: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const free = slots
    .filter((s) => s.status === "free" && !isPast(s.date, s.time))
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const byDay = groupByDay(free);

  if (done) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", padding: 34 }}>
        <div style={{
          width: 54, height: 54, borderRadius: 999, background: C.brand,
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 14px", fontSize: 26, color: "#fff", fontWeight: 800,
        }}>✓</div>
        <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>Rezervácia potvrdená</h2>
        <p style={{ color: C.inkSoft, margin: "0 0 14px" }}>
          {fmtDayLabel(done.date)} o {done.time} · {COACH}
        </p>
        <p style={{ color: C.inkSoft, fontSize: 14 }}>
          Tréner dostal tvoju rezerváciu. Uvidíme sa na tréningu!
        </p>
        <button className="rb-btn"
          onClick={() => { setDone(null); setForm({ name: "", contact: "", note: "" }); }}
          style={{ ...ghostBtn, marginTop: 10 }}>
          Späť na termíny
        </button>
      </div>
    );
  }

  if (booking) {
    const canSend = form.name.trim() && form.contact.trim();
    return (
      <div style={cardStyle}>
        <button className="rb-btn" onClick={() => setBooking(null)} style={{ ...ghostBtn, marginBottom: 14 }}>← Späť</button>
        <h2 style={{ margin: "0 0 2px", fontSize: 19 }}>{fmtDayLabel(booking.date)} · {booking.time}</h2>
        <p style={{ color: C.inkSoft, marginTop: 0, fontSize: 14 }}>
          {booking.duration} min{booking.note ? ` · ${booking.note}` : ""}
        </p>
        <Field label="Meno a priezvisko">
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={inputStyle} />
        </Field>
        <Field label="Kontakt (telefón alebo e-mail)">
          <input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} style={inputStyle} />
        </Field>
        <Field label="Poznámka (nepovinné)">
          <textarea value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })}
            rows={2} placeholder="napr. cieľ, aktuálny týždenný objem…"
            style={{ ...inputStyle, resize: "vertical" }} />
        </Field>
        {err && <p style={{ color: C.brand, fontSize: 13 }}>{err}</p>}
        <button className="rb-btn" disabled={!canSend || busy}
          onClick={async () => {
            setBusy(true); setErr("");
            const ok = await onBook(booking.id, {
              name: form.name.trim(), contact: form.contact.trim(), note: form.note.trim(),
            });
            setBusy(false);
            if (ok) setDone(booking);
            else { setErr("Tento termín si medzitým zabral niekto iný. Vyber prosím iný."); setBooking(null); }
          }}
          style={{ ...primaryBtn, width: "100%", opacity: canSend && !busy ? 1 : 0.5, cursor: canSend && !busy ? "pointer" : "not-allowed" }}>
          {busy ? "Rezervujem…" : "Rezervovať termín"}
        </button>
      </div>
    );
  }

  if (free.length === 0) {
    return (
      <div style={{ ...cardStyle, textAlign: "center", color: C.inkSoft, padding: 34 }}>
        Momentálne nie sú voľné žiadne termíny. Skús to prosím neskôr.
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {byDay.map(([day, items]) => (
        <div key={day}>
          <p style={{ margin: "0 0 8px", fontWeight: 700, fontSize: 15, color: C.ink }}>{fmtDayLabel(day)}</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 10 }}>
            {items.map((s) => (
              <button key={s.id} className="rb-btn" onClick={() => setBooking(s)}
                style={{ background: C.card, border: `1.5px solid ${C.line}`, borderRadius: 14, padding: "12px 10px", cursor: "pointer", textAlign: "left" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ width: 7, height: 7, borderRadius: 999, background: C.brand, display: "inline-block" }} />
                  <span style={{ fontWeight: 800, fontSize: 17 }}>{s.time}</span>
                </div>
                <span style={{ fontSize: 12.5, color: C.inkSoft }}>{s.duration} min voľné</span>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
function CoachView({ slots, newBookings, onAdd, onDelete, onFree, onMarkSeen }) {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState("17:00");
  const [duration, setDuration] = useState(45);
  const [note, setNote] = useState("");
  const [count, setCount] = useState(1);
  const [gap, setGap] = useState(15);

  const upcoming = slots
    .filter((s) => !isPast(s.date, s.time) || s.status === "booked")
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const booked = upcoming.filter((s) => s.status === "booked");
  const freeCount = slots.filter((s) => s.status === "free" && !isPast(s.date, s.time)).length;

  const addSeries = () => {
    if (!date || !time) return;
    const out = [];
    let [h, m] = time.split(":").map(Number);
    for (let i = 0; i < Math.max(1, Number(count)); i++) {
      const t = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      out.push({ date, time: t, duration: Number(duration), note: note.trim() });
      const total = h * 60 + m + Number(duration) + Number(gap);
      h = Math.floor(total / 60) % 24;
      m = total % 60;
    }
    onAdd(out);
    setNote("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <ShareBanner />

      <div style={{ ...cardStyle, borderColor: newBookings ? C.brand : C.line }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <p style={{ margin: 0, fontWeight: 800, fontSize: 16 }}>
            Nové rezervácie{newBookings ? ` · ${newBookings}` : ""}
          </p>
          {newBookings > 0 && (
            <button className="rb-btn" onClick={onMarkSeen} style={ghostBtn}>Označiť ako prečítané</button>
          )}
        </div>
        {booked.length === 0 ? (
          <p style={{ color: C.inkSoft, fontSize: 14, margin: "8px 0 0" }}>
            Zatiaľ žiadne rezervácie. Keď si klient vyberie termín, objaví sa tu.
          </p>
        ) : (
          <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
            {booked.map((s) => (
              <div key={s.id} style={{ background: C.brandSoft, border: `1px solid ${C.brandLine}`, borderRadius: 12, padding: "10px 12px", display: "flex", justifyContent: "space-between", gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {s.client_name}{" "}
                    <span style={{ color: C.inkSoft, fontWeight: 500, fontSize: 13 }}>· {s.client_contact}</span>
                  </div>
                  <div style={{ fontSize: 13, color: C.inkSoft }}>
                    {fmtDayLabel(s.date)} o {s.time} · {s.duration} min
                  </div>
                  {s.client_note && (
                    <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 2 }}>„{s.client_note}“</div>
                  )}
                </div>
                <button className="rb-btn" onClick={() => onFree(s.id)} title="Uvoľniť termín"
                  style={{ ...ghostBtn, color: C.brand, alignSelf: "flex-start" }}>Zrušiť</button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={cardStyle}>
        <p style={{ margin: "0 0 12px", fontWeight: 800, fontSize: 16 }}>Pridať voľné termíny</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Field label="Dátum">
            <input type="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Začiatok">
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Dĺžka (min)">
            <input type="number" min={10} step={5} value={duration} onChange={(e) => setDuration(e.target.value)} style={inputStyle} />
          </Field>
          <Field label="Počet termínov za sebou">
            <input type="number" min={1} max={12} value={count} onChange={(e) => setCount(e.target.value)} style={inputStyle} />
          </Field>
        </div>
        {count > 1 && (
          <Field label="Pauza medzi termínmi (min)">
            <input type="number" min={0} step={5} value={gap} onChange={(e) => setGap(e.target.value)} style={{ ...inputStyle, maxWidth: 140 }} />
          </Field>
        )}
        <Field label="Poznámka k termínu (nepovinné)">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="napr. online / na dráhe" style={inputStyle} />
        </Field>
        <button className="rb-btn" onClick={addSeries} style={{ ...primaryBtn, width: "100%" }}>
          {count > 1 ? `Pridať ${count} termíny` : "Pridať termín"}
        </button>
      </div>

      <div style={cardStyle}>
        <p style={{ margin: "0 0 4px", fontWeight: 800, fontSize: 16 }}>Prehľad termínov</p>
        <p style={{ margin: "0 0 12px", color: C.inkSoft, fontSize: 13 }}>
          {freeCount} voľných · {booked.length} obsadených
        </p>
        {upcoming.length === 0 ? (
          <p style={{ color: C.inkSoft, fontSize: 14 }}>Žiadne nadchádzajúce termíny.</p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {upcoming.map((s) => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 4px", borderBottom: `1px solid ${C.line}`, gap: 10 }}>
                <div style={{ fontSize: 14 }}>
                  <span style={{ fontWeight: 700 }}>{fmtDayLabel(s.date)} · {s.time}</span>{" "}
                  <span style={{ color: C.inkSoft }}>({s.duration}m)</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, padding: "3px 9px", borderRadius: 999, background: s.status === "booked" ? C.mutedBg : C.brandSoft, color: s.status === "booked" ? C.mutedText : C.brandDeep }}>
                    {s.status === "booked" ? `Obsadené · ${s.client_name}` : "Voľné"}
                  </span>
                  <button className="rb-btn" onClick={() => onDelete(s.id)} title="Odstrániť"
                    style={{ ...ghostBtn, padding: "4px 8px", color: C.inkSoft }}>✕</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
function ShareBanner() {
  return (
    <div style={{ background: C.brandSoft, border: `1px solid ${C.brandLine}`, borderRadius: 14, padding: "12px 14px", fontSize: 13.5, color: C.ink }}>
      <b>Ako to zdieľať:</b> pošli klientom odkaz na túto stránku (alebo ju vlož
      na web). Otvorí sa im záložka <b>Rezervácia</b> s voľnými termínmi. Správa
      termínov je chránená tvojím kódom.
    </div>
  );
}

/* ------------------------------------------------------------------ */
function Field({ label, children }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "block", fontSize: 13, color: C.inkSoft, marginBottom: 5 }}>{label}</span>
      {children}
    </label>
  );
}

const inputStyle = {
  width: "100%", padding: "10px 12px", border: `1.5px solid ${C.line}`,
  borderRadius: 10, fontSize: 15, color: C.ink, background: "#fff",
};
const cardStyle = { background: C.card, border: `1px solid ${C.line}`, borderRadius: 18, padding: 18 };
const primaryBtn = {
  background: C.brand, color: "#fff", border: "none", borderRadius: 12,
  padding: "12px 20px", fontSize: 15, fontWeight: 800, cursor: "pointer",
};
const ghostBtn = {
  background: "transparent", border: `1.5px solid ${C.line}`, borderRadius: 10,
  padding: "6px 12px", fontSize: 13, fontWeight: 600, color: C.ink, cursor: "pointer",
};
