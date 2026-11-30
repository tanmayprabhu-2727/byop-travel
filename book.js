/* TOURLY Book — compare and book flights, trains, buses, hotels, resorts and hostels without leaving the app.
   Live prices and bookings come from /api/travel when a connector key is set on the server
   (Duffel for flights, LiteAPI for stays). Everything else shows clearly labelled estimates,
   and bookings made on estimates are saved as demo bookings: no ticket is issued, nothing is charged. */
(function(){
  const K_BOOK = "tfl_bookings";
  const CATS = [
    {k:"flights", t:"Flights", icon:'<path d="M2.5 14.5 21 7.8c.9-.3 1.4.9.6 1.4L9 16.6l-2.7 4.1-.9-4.6-2.9-1.6z"/>'},
    {k:"trains",  t:"Trains",  icon:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l-2-4M15 21l2-4M9 7h6"/>'},
    {k:"buses",   t:"Buses",   icon:'<rect x="4" y="3.5" width="16" height="14" rx="2.5"/><path d="M4 11h16M7.5 20.5v-3M16.5 20.5v-3"/><circle cx="8" cy="14.3" r=".6"/><circle cx="16" cy="14.3" r=".6"/>'},
    {k:"hotel",   t:"Hotels",  icon:'<path d="M3 20V6.5h10V20M13 10h8v10M6 9.5h1.5M9.5 9.5H11M6 13h1.5M9.5 13H11M16 13.5h2M16 16.5h2M2 20h20"/>'},
    {k:"resort",  t:"Resorts", icon:'<path d="M12 21V11M5 9.5c1.5-3.5 5-4.5 7-1.5 2-3 5.5-2 7 1.5"/><path d="M12 8c-1-2.5-.5-4.5 1-5.5M4 21h16"/>'},
    {k:"hostel",  t:"Hostels", icon:'<path d="M3 19v-8.5h18V19M3 15h18M7 10.5V7.5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v3"/>'}
  ];
  const STAY = ["hotel", "resort", "hostel"], isStay = c => STAY.includes(c);
  const AIRPORTS = [["DEL","Delhi",28.556,77.1],["BOM","Mumbai",19.089,72.866],["BLR","Bengaluru",13.198,77.706],["MAA","Chennai",12.99,80.169],
    ["CCU","Kolkata",22.654,88.447],["HYD","Hyderabad",17.24,78.429],["GOI","Goa",15.38,73.831],["GOX","Goa (Mopa)",15.744,73.861],["JAI","Jaipur",26.824,75.812],
    ["IXB","Bagdogra",26.681,88.329],["SXR","Srinagar",33.987,74.774],["COK","Kochi",10.152,76.402],["TRV","Thiruvananthapuram",8.482,76.92],
    ["IXL","Leh",34.136,77.546],["KUU","Kullu",31.877,77.154],["DED","Dehradun",30.19,78.18],["UDR","Udaipur",24.618,73.896],["JDH","Jodhpur",26.251,73.049],
    ["IXZ","Port Blair",11.641,92.73],["GAU","Guwahati",26.106,91.586],["SHL","Shillong",25.704,91.979],["VNS","Varanasi",25.452,82.859],["AMD","Ahmedabad",23.077,72.634],
    ["PNQ","Pune",18.582,73.919],["IXE","Mangaluru",12.961,74.89],["MYQ","Mysuru",12.23,76.656],["IXM","Madurai",9.834,78.093],["CJB","Coimbatore",11.03,77.043],
    ["ATQ","Amritsar",31.708,74.799],["IXC","Chandigarh",30.673,76.788],["DHM","Dharamshala",32.165,76.263],["AGR","Agra",27.156,77.961],["IXU","Aurangabad",19.863,75.398],
    ["HBX","Hubballi",15.362,75.085],["BBI","Bhubaneswar",20.244,85.818],["PAT","Patna",25.591,85.088],["IXA","Agartala",23.887,91.24],["DIB","Dibrugarh",27.484,95.017],
    ["TEZ","Tezpur",26.709,92.784],["IMF","Imphal",24.76,93.897],["BHO","Bhopal",23.288,77.337],["IDR","Indore",22.722,75.801],["NAG","Nagpur",21.092,79.047],
    ["LKO","Lucknow",26.761,80.889],["RPR","Raipur",21.18,81.739],["IXR","Ranchi",23.314,85.322],["VTZ","Visakhapatnam",17.721,83.225],["TIR","Tirupati",13.632,79.543],
    ["CCJ","Kozhikode",11.137,75.955],["CNN","Kannur",11.918,75.547],["IXJ","Jammu",32.689,74.838],["SAG","Shirdi",19.688,74.379],["PYG","Puttaparthi",14.149,77.791]];
  const kmTo = (a, b) => { const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
  const cityNames = () => [...new Set([...Object.keys(CITY_COORDS || {}), ...Object.keys(PLACES || {}).filter(k => PLACES[k].ll)])].sort();
  function coordOf(name){
    const n = String(name || "").trim().toLowerCase(); if(!n) return null;
    for(const [k, v] of Object.entries(CITY_COORDS || {})) if(k.toLowerCase() === n) return v;
    for(const [k, v] of Object.entries(PLACES || {})) if(v.ll && (k.toLowerCase() === n || (v.aka || []).some(a => a.toLowerCase() === n))) return v.ll;
    const a = AIRPORTS.find(x => x[1].toLowerCase() === n); return a ? [a[2], a[3]] : null;
  }
  const nearestAirport = ll => AIRPORTS.map(a => ({code:a[0], name:a[1], km:kmTo(ll, [a[2], a[3]])})).sort((x, y) => x.km - y.km)[0];
  const r100 = n => Math.max(100, Math.round(n / 100) * 100), r10 = n => Math.max(10, Math.round(n / 10) * 10);
  const hm = mins => `${Math.floor(mins / 60)}h ${String(Math.round(mins % 60)).padStart(2, "0")}m`;
  const nightsOf = q => Math.max(1, Math.round((new Date(q.checkout) - new Date(q.checkin)) / 864e5) || 1);

  /* ---------- estimates (used when no connector is set, and always for trains and buses) ---------- */
  function estimate(cat, q){
    if(isStay(cat)){
      const ll = coordOf(q.to); if(!ll) return {err:`We don't know “${q.to}” yet. Try a city or a TOURLY place.`};
      const n = nightsOf(q), pax = q.pax, rooms = Math.ceil(pax / 2);
      const rows = {
        hostel:[["Dorm bed", "Shared dorm, lockers, common kitchen", 750, "bed"], ["Private room", "Private room in a hostel, shared lounge", 1800, "room"], ["Homestay", "Room with a local family, breakfast included", 2200, "room"]],
        hotel:[["Budget hotel", "Clean room, attached bath, Wi-Fi", 1900, "room"], ["3★ hotel", "Breakfast, AC, central location", 3600, "room"], ["4★ hotel", "Breakfast, pool or gym, room service", 6800, "room"]],
        resort:[["Nature resort", "Cottages, breakfast and dinner", 7500, "room"], ["Premium resort", "Pool, spa, all meals", 13500, "room"], ["Luxury resort", "Villa or suite, all inclusive", 24000, "room"]]
      }[cat];
      return {options:rows.map(([t, sub, rate, per], i) => {
        const units = per === "bed" ? pax : rooms;
        return {id:`est-${cat}-${i}`, title:t, sub:`${sub} · ${n} night${n > 1 ? "s" : ""} · ${units} ${per}${units > 1 ? "s" : ""}`, price:r100(rate * n * units), currency:"INR", unit:"total", est:true};
      })};
    }
    const a = coordOf(q.from), b = coordOf(q.to);
    if(!a || !b) return {err:`Pick cities we know: we couldn't place “${!a ? q.from : q.to}”.`};
    const km = kmTo(a, b); if(km < 15) return {err:"Those two are the same place. Pick a different city to travel to."};
    const pax = q.pax;
    if(cat === "flights"){
      const fa = nearestAirport(a), fb = nearestAirport(b);
      if(fa.code === fb.code || km < 250) return {err:`${q.from} and ${q.to} are only ${Math.round(km)} km apart. A train or bus will be quicker than flying.`};
      const big = ["DEL","BOM","BLR","MAA","CCU","HYD","GOI","COK","AMD","PNQ"], direct = big.includes(fa.code) || big.includes(fb.code), base = 3200 + km * 4.5, fly = km / 720 * 60 + 50;
      const extra = [fa, fb].filter(x => x.km > 40).map(x => `${Math.round(x.km)} km from ${x.name} airport`).join(", ");
      return {from:fa, to:fb, options:[
        {id:"est-f-0", title:`Economy · ${direct ? "non-stop" : "1 stop"}`, sub:`${fa.code} → ${fb.code} · about ${hm(direct ? fly : fly + 110)}${extra ? " · " + extra : ""}`, price:r100(base * (direct ? 1 : .88)) * pax, currency:"INR", unit:"total", est:true},
        {id:"est-f-1", title:"Economy · flexible fare", sub:`${fa.code} → ${fb.code} · free date change, 15 kg bag`, price:r100(base * 1.22) * pax, currency:"INR", unit:"total", est:true},
        {id:"est-f-2", title:"Premium economy", sub:`${fa.code} → ${fb.code} · extra legroom, meal`, price:r100(base * 1.9) * pax, currency:"INR", unit:"total", est:true}]};
    }
    if(cat === "trains"){
      const rk = km * 1.25, hrs = rk / 55 * 60;
      const cls = [["Sleeper (SL)", .48, 150], ["AC 3 Economy (3E)", 1.12, 450], ["AC 3 Tier (3A)", 1.3, 520], ["AC 2 Tier (2A)", 1.9, 780], ["AC First Class (1A)", 3.2, 1300]];
      if(rk < 650) cls.unshift(["AC Chair Car (CC)", 1.05, 300]);
      return {options:cls.map(([t, perKm, min], i) => ({id:`est-t-${i}`, title:t, sub:`About ${Math.round(rk)} km by rail · ${hm(hrs)}`, price:r10(Math.max(min, rk * perKm)) * pax, currency:"INR", unit:"total", est:true}))};
    }
    const rd = km * 1.3; if(rd > 1400) return {err:`${q.from} to ${q.to} is about ${Math.round(rd)} km by road, too far for a bus. Try a train or a flight.`};
    const hrs = rd / 45 * 60;
    return {options:[["Non-AC seater", 1.05, 150], ["AC seater (Volvo)", 1.65, 300], ["AC sleeper", 2.2, 450]].map(([t, perKm, min], i) =>
      ({id:`est-b-${i}`, title:t, sub:`About ${Math.round(rd)} km by road · ${hm(hrs)}${hrs > 600 ? " · overnight" : ""}`, price:r10(Math.max(min, rd * perKm)) * pax, currency:"INR", unit:"total", est:true}))};
  }

  /* ---------- server connector ---------- */
  let conn = null;
  async function connectors(){ if(conn) return conn; try{ conn = await (await fetch("/api/travel")).json(); }catch(_){ conn = {flights:false, stays:false}; } return conn; }
  async function api(body){
    if(typeof sb === "undefined" || !sb) throw new Error("offline");
    const {data} = await sb.auth.getSession(), token = data && data.session && data.session.access_token; if(!token) throw new Error("Sign in again to book");
    const r = await fetch("/api/travel", {method:"POST", headers:{"content-type":"application/json", authorization:"Bearer " + token}, body:JSON.stringify(body)});
    let j = {}; try{ j = await r.json(); }catch(_){}
    if(!r.ok){ const e = new Error(j.error || "HTTP " + r.status); e.status = r.status; throw e; } return j;
  }
  const liveFor = c => conn && (c === "flights" ? conn.flights : isStay(c) ? conn.stays : false);

  /* ---------- bookings (saved per account, synced like trips) ---------- */
  const allB = () => { try{ const v = JSON.parse(localStorage.getItem(K_BOOK) || "{}"); return v && typeof v === "object" ? v : {}; }catch(_){ return {}; } };
  const myB = () => { const u = currentUser(); return u ? (allB()[u.id] || []).filter(b => b && b.id) : []; };
  function saveB(list){ const u = currentUser(); if(!u) return; const a = allB(); a[u.id] = list.slice(-100); lsSet(K_BOOK, a); }

  /* ---------- state ---------- */
  let bk = null;
  function initState(){
    const u = currentUser(), p = u && getProfile(u.id), qs = new URLSearchParams((location.hash.split("?")[1] || ""));
    const trips = typeof decidedTrips === "function" ? decidedTrips() : [], t = trips[trips.length - 1], it = t && itinById(t.selectedItineraryId);
    const start = t ? t.startDate : addDays(todayStr(), 14), days = it ? Math.max(1, it.days) : 3;
    bk = {cat:qs.get("cat") || "flights", busy:false, res:null, err:"",
      q:{from:(p && p.homeCity) || "", to:qs.get("to") || (it ? it.place : ""), date:start, checkin:start, checkout:addDays(start, Math.max(1, days - 1) || 1), pax:t ? t.travellers : 1}};
    if(!CATS.some(c => c.k === bk.cat)) bk.cat = "flights";
  }

  /* ---------- view ---------- */
  const ic = c => `<svg viewBox="0 0 24 24" aria-hidden="true">${c.icon}</svg>`;
  const money = (n, cur) => cur && cur !== "INR" ? `${cur} ${Math.round(n).toLocaleString("en-IN")}` : fmtINR(Math.round(n));
  function formHtml(){
    const q = bk.q, c = bk.cat, dl = `<datalist id="bkCities">${cityNames().map(n => `<option value="${esc(n)}">`).join("")}</datalist>`;
    const fld = (id, label, inner) => `<label class="bk-f" for="${id}"><span>${label}</span>${inner}</label>`;
    const inp = (id, k, type, extra) => `<input id="${id}" class="plain-in" type="${type}" value="${esc(q[k])}" ${extra || ""} oninput="bkSet('${k}',this.value)">`;
    if(isStay(c)) return `${dl}<div class="bk-form stay">
      ${fld("bkTo", "Where", inp("bkTo", "to", "text", 'list="bkCities" placeholder="City or place" autocomplete="off"'))}
      ${fld("bkIn", "Check in", inp("bkIn", "checkin", "date", `min="${todayStr()}"`))}
      ${fld("bkOut", "Check out", inp("bkOut", "checkout", "date", `min="${todayStr()}"`))}
      ${fld("bkPax", "Guests", inp("bkPax", "pax", "number", 'min="1" max="9" inputmode="numeric"'))}
      <button class="btn dark bk-go" type="button" onclick="bkSearch()">Search ${CATS.find(x => x.k === c).t.toLowerCase()}</button></div>`;
    return `${dl}<div class="bk-form">
      ${fld("bkFrom", "From", inp("bkFrom", "from", "text", 'list="bkCities" placeholder="Your city" autocomplete="off"'))}
      <button class="bk-swap" type="button" onclick="bkSwap()" aria-label="Swap from and to">⇄</button>
      ${fld("bkTo", "To", inp("bkTo", "to", "text", 'list="bkCities" placeholder="Destination" autocomplete="off"'))}
      ${fld("bkDate", "Date", inp("bkDate", "date", "date", `min="${todayStr()}"`))}
      ${fld("bkPax", "Travellers", inp("bkPax", "pax", "number", 'min="1" max="9" inputmode="numeric"'))}
      <button class="btn dark bk-go" type="button" onclick="bkSearch()">Search ${CATS.find(x => x.k === c).t.toLowerCase()}</button></div>`;
  }
  function resultsHtml(){
    if(bk.busy) return `<div class="bk-res"><div class="bk-skel"></div><div class="bk-skel"></div><div class="bk-skel"></div></div>`;
    if(bk.err) return `<p class="bk-err">${esc(bk.err)}</p>`;
    if(!bk.res) return `<p class="bk-hint">${isStay(bk.cat) ? "Pick a place and dates to compare stays." : "Pick where you're going and when to compare fares."}</p>`;
    const r = bk.res;
    if(!r.options.length) return `<p class="bk-err">No ${CATS.find(x => x.k === bk.cat).t.toLowerCase()} found for those dates. Try other dates or a nearby city.</p>`;
    const note = r.live ? `<p class="bk-src live">Live prices${r.test ? " from a test account" : ""}. Book here; the confirmation lands in My bookings.</p>`
      : `<p class="bk-src">Estimated prices${bk.cat === "trains" || bk.cat === "buses" ? " (Indian Railways and bus operators don't offer a public booking connector)" : ""}. Bookings on estimates are saved as demo bookings: no ticket is issued and nothing is charged.</p>`;
    return `${note}<div class="bk-res">${r.options.map((o, i) => `<article class="bk-o">
        ${o.image ? `<img src="${esc(o.image)}" alt="" loading="lazy" onerror="this.remove()">` : `<i class="bk-oi">${ic(CATS.find(x => x.k === bk.cat))}</i>`}
        <div class="bk-ot"><b>${esc(o.title)}</b><small>${esc(o.sub || "")}</small>${o.address ? `<small>${esc(o.address)}</small>` : ""}${o.refundable ? `<small class="ok">Free cancellation</small>` : ""}</div>
        <div class="bk-op"><b>${money(o.price, o.currency)}</b><small>${o.est ? "estimated, " : ""}total for ${bk.q.pax}</small><button class="btn" type="button" onclick="bkPick(${i})">${o.est ? "Book (demo)" : "Book"}</button></div>
      </article>`).join("")}</div>`;
  }
  function bookingsHtml(){
    const list = myB().slice().reverse(); if(!list.length) return "";
    return `<section class="bk-mine"><h2 class="sec-h">My bookings</h2><div class="bk-ml">${list.map(b => `<div class="bk-m">
      <i class="bk-oi">${ic(CATS.find(x => x.k === b.cat) || CATS[0])}</i>
      <div class="bk-ot"><b>${esc(b.title)}</b><small>${esc(b.route)} · ${esc(b.when)}</small><small>${b.live ? `Ref ${esc(b.ref)} · ${esc(b.status)}` : `Demo ref ${esc(b.ref)} · no ticket issued`}</small></div>
      <div class="bk-op"><b>${money(b.price, b.currency)}</b>${b.live ? "" : `<button class="lnk" type="button" onclick="bkRemove('${b.id}')">Remove</button>`}</div></div>`).join("")}</div></section>`;
  }
  window.viewBook = function(){
    if(!bk || bk.uid !== (currentUser() || {}).id){ initState(); bk.uid = (currentUser() || {}).id; }
    if(!conn) connectors().then(() => { if(location.hash.startsWith("#/app/book")) paint(); });
    return shell("book", `<section class="bk">
      <header class="bk-h"><h1 class="mega">Book travel and stays</h1><p>Compare fares and rooms, and book them right here. Trip prices elsewhere in TOURLY exclude these, so this is where travel and stay get added.</p></header>
      <div class="bk-cats" role="tablist" aria-label="What to book">${CATS.map(c => `<button type="button" role="tab" class="bk-cat${bk.cat === c.k ? " on" : ""}" aria-selected="${bk.cat === c.k}" onclick="bkCat('${c.k}')">${ic(c)}<span>${c.t}</span>${liveFor(c.k) ? `<em>Live</em>` : ""}</button>`).join("")}</div>
      <div id="bkForm">${formHtml()}</div>
      <div id="bkRes" aria-live="polite">${resultsHtml()}</div>
      ${bookingsHtml()}</section>`);
  };
  function paint(){ const f = document.getElementById("bkRes"); if(!f) return; const y = scrollY; render(); scrollTo(0, y); }
  window.bkSet = (k, v) => { bk.q[k] = k === "pax" ? Math.min(9, Math.max(1, parseInt(v, 10) || 1)) : v; };
  window.bkCat = k => { bk.cat = k; bk.res = null; bk.err = ""; paint(); };
  window.bkSwap = () => { const q = bk.q; [q.from, q.to] = [q.to, q.from]; paint(); };
  window.bkSearch = async function(){
    const q = bk.q, c = bk.cat;
    if(isStay(c)){ if(!q.to.trim()) return bkFail("Where are you staying?"); if(!q.checkin || !q.checkout || q.checkout <= q.checkin) return bkFail("Check-out has to be after check-in."); }
    else { if(!q.from.trim() || !q.to.trim()) return bkFail("Add where you're leaving from and where you're going."); if(!q.date) return bkFail("Pick a travel date."); }
    if((isStay(c) ? q.checkin : q.date) < todayStr()) return bkFail("That date is in the past.");
    bk.err = ""; bk.busy = true; paint();
    await connectors();
    try{
      if(liveFor(c)){
        let body;
        if(c === "flights"){
          const a = coordOf(q.from), b = coordOf(q.to); if(!a || !b) throw new Error(`We couldn't place “${!a ? q.from : q.to}”.`);
          body = {op:"search", cat:c, from:nearestAirport(a).code, to:nearestAirport(b).code, date:q.date, pax:q.pax};
        } else body = {op:"search", cat:c, city:q.to, ll:coordOf(q.to), checkin:q.checkin, checkout:q.checkout, pax:q.pax};
        try{ const j = await api(body); bk.res = {live:true, test:c === "flights" ? conn.testMode.flights : conn.testMode.stays, options:j.options}; }
        catch(e){ if(e.status === 404){ const est = estimate(c, q); bk.res = est.err ? null : {live:false, options:est.options}; bk.err = est.err || ""; } else throw e; }
      } else { const est = estimate(c, q); if(est.err) throw new Error(est.err); bk.res = {live:false, options:est.options}; }
    }catch(e){ bk.res = null; bk.err = e.message || "Search failed. Try again."; }
    bk.busy = false; paint();
  };
  function bkFail(m){ bk.err = m; bk.res = null; paint(); }
  window.bkRemove = id => { saveB(myB().filter(b => b.id !== id)); paint(); toast("Removed"); };

  /* ---------- booking sheet ---------- */
  window.bkPick = function(i){
    const o = bk.res && bk.res.options[i]; if(!o) return;
    const u = currentUser(), q = bk.q, c = bk.cat, nm = (u && u.name || "").split(/\s+/), flightLive = !o.est && c === "flights";
    const route = isStay(c) ? q.to : `${q.from} → ${q.to}`, when = isStay(c) ? `${fmtDate(q.checkin)} – ${fmtDate(q.checkout)}` : fmtDate(q.date);
    const pax = flightLive ? Array.from({length:(o.passengerIds || [1]).length}, (_, k) => `<fieldset class="bk-px"><legend>Passenger ${k + 1}</legend>
        <div class="bk-2"><input class="plain-in" data-k="given" placeholder="First name" value="${k ? "" : esc(nm[0] || "")}"><input class="plain-in" data-k="family" placeholder="Last name" value="${k ? "" : esc(nm.slice(1).join(" "))}"></div>
        <div class="bk-2"><input class="plain-in" data-k="born" type="date" aria-label="Date of birth"><select class="plain-in" data-k="gender" aria-label="Gender"><option value="m">Male</option><option value="f">Female</option></select></div>
        <div class="bk-2"><input class="plain-in" data-k="email" type="email" placeholder="Email" value="${k ? "" : esc(u.email || "")}"><input class="plain-in" data-k="phone" type="tel" placeholder="+919800000000"></div></fieldset>`).join("")
      : `<fieldset class="bk-px"><legend>${isStay(c) ? "Lead guest" : "Lead traveller"}</legend><div class="bk-2"><input class="plain-in" data-k="given" placeholder="First name" value="${esc(nm[0] || "")}"><input class="plain-in" data-k="family" placeholder="Last name" value="${esc(nm.slice(1).join(" "))}"></div>
        <input class="plain-in" data-k="email" type="email" placeholder="Email" value="${esc(u.email || "")}" style="margin-top:8px"></fieldset>`;
    openSheet(`<div class="bk-sheet"><p class="bk-k">${esc(CATS.find(x => x.k === c).t)} · ${esc(route)}</p><h2>${esc(o.title)}</h2><p class="note">${esc(o.sub || "")}</p>
      <dl class="bk-sum"><div><dt>When</dt><dd>${esc(when)}</dd></div><div><dt>${isStay(c) ? "Guests" : "Travellers"}</dt><dd>${q.pax}</dd></div><div><dt>Total</dt><dd><b>${money(o.price, o.currency)}</b>${o.est ? " (estimate)" : ""}</dd></div></dl>
      <div id="bkPax">${pax}</div>
      ${o.est ? `<p class="bk-demo">Demo booking. This fare is an estimate, so no ticket is issued and nothing is charged. It's saved to My bookings so you can plan around it.</p>`
        : `<p class="bk-demo live">${(c === "flights" ? conn.testMode.flights : conn.testMode.stays) ? "Test-mode booking with the provider: a real reservation flow, but no real ticket." : "This books with the provider and charges the TOURLY account."} The price is checked again before it's confirmed.</p>`}
      <small class="err" id="bkErr" aria-live="polite"></small>
      <div class="stack-btns"><button class="btn dark" id="bkConfirm" type="button" onclick="bkConfirm(${i})">${o.est ? "Save demo booking" : "Confirm booking · " + money(o.price, o.currency)}</button><button class="btn ghost" type="button" onclick="closeModal()">Cancel</button></div></div>`, "Book " + o.title);
    bk.pending = {route, when};
  };
  window.bkConfirm = async function(i){
    const o = bk.res && bk.res.options[i], c = bk.cat, e = document.getElementById("bkErr"), btn = document.getElementById("bkConfirm"); if(!o) return;
    const people = [...document.querySelectorAll("#bkPax .bk-px")].map(fs => Object.fromEntries([...fs.querySelectorAll("[data-k]")].map(x => [x.dataset.k, x.value.trim()])));
    const lead = people[0] || {};
    if(!lead.given || !lead.family) { e.textContent = "Add the first and last name."; return; }
    if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email || "")) { e.textContent = "Add a valid email for the confirmation."; return; }
    const rec = {id:"bk_" + rid(8), cat:c, title:o.title, route:bk.pending.route, when:bk.pending.when, pax:bk.q.pax, price:o.price, currency:o.currency || "INR", createdAt:new Date().toISOString()};
    if(o.est){ saveB([...myB(), {...rec, live:false, ref:"DEMO-" + rid(6).toUpperCase(), status:"demo"}]); closeModal(); paint(); toast("Saved to My bookings (demo)"); return; }
    btn.disabled = true; btn.textContent = "Booking…"; e.textContent = "";
    try{
      const body = c === "flights" ? {op:"book", cat:c, offerId:o.id, passengers:people} : {op:"book", cat:c, offerId:o.id, guest:lead};
      const j = await api(body);
      saveB([...myB(), {...rec, live:true, ref:String(j.ref || j.providerId), status:j.status || "confirmed", price:j.price || o.price, currency:j.currency || rec.currency}]);
      closeModal(); paint(); toast("Booked. Reference " + (j.ref || j.providerId));
    }catch(err){ btn.disabled = false; btn.textContent = "Try again"; e.textContent = err.message || "Booking failed."; }
  };
})();
