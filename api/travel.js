// TOURLY Book — travel and stay connectors. Keys stay on the server; only signed-in users can call it.
//   Flights: Duffel (DUFFEL_ACCESS_TOKEN, a duffel_test_… token books test orders)
//   Hotels, resorts, hostels: LiteAPI (LITEAPI_KEY, a sandbox key books test reservations)
//   Trains and buses: India has no public booking API, so the app shows estimated fares for those.
// With no key set, the app falls back to clearly labelled estimates for that category.
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
const DUFFEL = process.env.DUFFEL_ACCESS_TOKEN || "";
const LITE = process.env.LITEAPI_KEY || "";
const bad = (status, error) => Response.json({ error }, { status });
const str = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const DATE = /^\d{4}-\d{2}-\d{2}$/, IATA = /^[A-Z]{3}$/;

async function signedIn(request) {
  const m = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") || "");
  if (!m) return null;
  const { data, error } = await supabase.auth.getUser(m[1]);
  return error ? null : data.user;
}
const connectors = () => ({ flights: !!DUFFEL, stays: !!LITE, testMode: { flights: DUFFEL.startsWith("duffel_test_"), stays: LITE.startsWith("sand_") } });

/* ---------- Duffel ---------- */
async function duffel(path, body) {
  const r = await fetch("https://api.duffel.com" + path, {
    method: body ? "POST" : "GET",
    headers: { authorization: "Bearer " + DUFFEL, "duffel-version": "v2", "content-type": "application/json", accept: "application/json" },
    body: body ? JSON.stringify({ data: body }) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.errors && j.errors[0] && (j.errors[0].message || j.errors[0].title)) || "Flight provider error " + r.status);
  return j.data;
}
const isoMins = d => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(d || ""); return m ? (+m[1] || 0) * 60 + (+m[2] || 0) : 0; };
async function flightSearch(q) {
  if (!IATA.test(q.from) || !IATA.test(q.to) || !DATE.test(q.date)) throw new Error("Pick both cities and a date");
  const n = Math.min(9, Math.max(1, q.pax | 0));
  const data = await duffel("/air/offer_requests?return_offers=true&supplier_timeout=15000", {
    slices: [{ origin: q.from, destination: q.to, departure_date: q.date }],
    passengers: Array.from({ length: n }, () => ({ type: "adult" })), cabin_class: "economy",
  });
  return (data.offers || []).sort((a, b) => +a.total_amount - +b.total_amount).slice(0, 12).map(o => {
    const s = o.slices[0], seg = s.segments, a = seg[0], z = seg[seg.length - 1];
    return {
      id: o.id, title: o.owner.name, carrier: o.owner.iata_code,
      sub: `${a.departing_at.slice(11, 16)} → ${z.arriving_at.slice(11, 16)} · ${Math.floor(isoMins(s.duration) / 60)}h ${isoMins(s.duration) % 60}m · ${seg.length === 1 ? "Non-stop" : seg.length - 1 + " stop" + (seg.length > 2 ? "s" : "")}`,
      price: +o.total_amount, currency: o.total_currency, unit: "total",
      passengerIds: o.passengers.map(p => p.id), expires: o.expires_at,
    };
  });
}
async function flightBook(b) {
  const offer = await duffel("/air/offers/" + encodeURIComponent(str(b.offerId, 80)));   // re-read: fresh price + passenger ids
  const px = Array.isArray(b.passengers) ? b.passengers : [];
  if (px.length !== offer.passengers.length) throw new Error("Passenger details missing");
  const passengers = offer.passengers.map((p, i) => {
    const x = px[i] || {};
    if (!str(x.given, 40) || !str(x.family, 40) || !DATE.test(x.born) || !/^\+\d{8,15}$/.test(str(x.phone, 20)) || !/@/.test(str(x.email, 120))) throw new Error("Check passenger " + (i + 1) + " details");
    return { id: p.id, given_name: str(x.given, 40), family_name: str(x.family, 40), born_on: x.born, gender: x.gender === "f" ? "f" : "m",
      title: x.gender === "f" ? "ms" : "mr", email: str(x.email, 120), phone_number: str(x.phone, 20) };
  });
  const order = await duffel("/air/orders", { type: "instant", selected_offers: [offer.id], passengers,
    payments: [{ type: "balance", currency: offer.total_currency, amount: offer.total_amount }] });
  return { ref: order.booking_reference, providerId: order.id, price: +order.total_amount, currency: order.total_currency, status: "confirmed" };
}

/* ---------- LiteAPI ---------- */
async function lite(base, path, body) {
  const r = await fetch(base + path, {
    method: body ? "POST" : "GET",
    headers: { "x-api-key": LITE, "content-type": "application/json", accept: "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((j.error && (j.error.message || j.error.description)) || "Stay provider error " + r.status);
  return j;
}
const API = "https://api.liteapi.travel/v3.0", BOOK = "https://book.liteapi.travel/v3.0";
async function staySearch(q) {
  if (!DATE.test(q.checkin) || !DATE.test(q.checkout) || q.checkout <= q.checkin) throw new Error("Pick check-in and check-out dates");
  const ll = Array.isArray(q.ll) && q.ll.length === 2 && q.ll.every(Number.isFinite) ? q.ll : null;
  const where = ll ? `latitude=${ll[0]}&longitude=${ll[1]}&radius=25000` : `countryCode=IN&cityName=${encodeURIComponent(str(q.city, 60))}`;
  const list = (await lite(API, `/data/hotels?${where}&limit=60`)).data || [];
  const kind = q.kind, name = h => String(h.name || "").toLowerCase();
  const pick = list.filter(h => kind === "hostel" ? /hostel|backpack|dorm|zostel/.test(name(h)) || (h.stars || 0) <= 2
    : kind === "resort" ? /resort|retreat|spa|villa/.test(name(h)) || (h.stars || 0) >= 5
    : !/hostel|dorm/.test(name(h))).slice(0, 25);
  if (!pick.length) return [];
  const rates = (await lite(API, "/hotels/rates", { hotelIds: pick.map(h => h.id), occupancies: [{ adults: Math.min(6, Math.max(1, q.pax | 0)) }],
    currency: "INR", guestNationality: "IN", checkin: q.checkin, checkout: q.checkout })).data || [];
  const byId = new Map(pick.map(h => [h.id, h]));
  return rates.map(r => {
    const h = byId.get(r.hotelId) || {}, room = (r.roomTypes || []).sort((a, b) => (a.offerRetailRate?.amount || 9e9) - (b.offerRetailRate?.amount || 9e9))[0];
    if (!room) return null;
    const rate = (room.rates || [])[0] || {};
    return { id: room.offerId, title: h.name || "Stay", sub: [h.stars ? h.stars + "★" : "", rate.name || "", rate.boardName || ""].filter(Boolean).join(" · "),
      address: h.address || "", image: h.main_photo || h.thumbnail || "", price: +room.offerRetailRate.amount, currency: room.offerRetailRate.currency || "INR", unit: "total",
      refundable: rate.cancellationPolicies?.refundableTag === "RFN" };
  }).filter(Boolean).sort((a, b) => a.price - b.price).slice(0, 15);
}
async function stayBook(b) {
  const g = b.guest || {};
  if (!str(g.given, 40) || !str(g.family, 40) || !/@/.test(str(g.email, 120))) throw new Error("Check the guest details");
  const pre = (await lite(BOOK, "/rates/prebook", { offerId: str(b.offerId, 400), usePaymentSdk: false })).data;
  const holder = { firstName: str(g.given, 40), lastName: str(g.family, 40), email: str(g.email, 120) };
  const done = (await lite(BOOK, "/rates/book", { prebookId: pre.prebookId, holder, payment: { method: "ACC_CREDIT_CARD" },
    guests: [{ occupancyNumber: 1, ...holder }] })).data;
  return { ref: done.bookingId, providerId: done.supplierBookingId || done.bookingId, price: +(done.price || pre.price || 0), currency: done.currency || pre.currency || "INR", status: String(done.status || "confirmed").toLowerCase() };
}

export function GET() { return Response.json(connectors()); }

export async function POST(request) {
  if (!(await signedIn(request))) return bad(401, "Sign in to search and book");
  let body; try { body = await request.json(); } catch { return bad(400, "Bad request"); }
  const op = str(body.op, 20);
  try {
    if (op === "search" && body.cat === "flights") { if (!DUFFEL) return bad(404, "no connector"); return Response.json({ live: true, options: await flightSearch(body) }); }
    if (op === "search" && ["hotel", "resort", "hostel"].includes(body.cat)) { if (!LITE) return bad(404, "no connector"); return Response.json({ live: true, options: await staySearch({ ...body, kind: body.cat }) }); }
    if (op === "book" && body.cat === "flights") { if (!DUFFEL) return bad(404, "no connector"); return Response.json(await flightBook(body)); }
    if (op === "book" && ["hotel", "resort", "hostel"].includes(body.cat)) { if (!LITE) return bad(404, "no connector"); return Response.json(await stayBook(body)); }
    return bad(400, "Unknown request");
  } catch (e) {
    return bad(502, String(e.message || e).slice(0, 200));
  }
}
