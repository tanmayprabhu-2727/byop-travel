/* ============================================================
   TOURLY PRO
   Membership, the demo checkout (TOURLY Pay), Hidden India gating and the five Pro features:
     1 Sky & Light   golden hour, blue hour, moon and Milky Way for every night of a trip (computed on-device)
     2 Weather Shield live forecast for the trip dates; reorders the days so outdoor days land on dry days
     3 Trip Trailer   renders the trip as a vertical video with an original score (canvas + Web Audio + MediaRecorder)
     4 Echo Live      hands-free voice conversation with Echo (speech recognition + speech synthesis)
     5 Travel DNA     swipes decoded into a travel personality, radar, soulmate places and a share card
   Storage: tfl_pro {userId: {plan, since, until, autoRenew, orderId, payId, method, amount, paidAt, history[], dna{}}}, synced.
   The checkout is a DEMO. It only accepts published test cards and test UPI IDs, and nothing typed leaves the browser.
   Loaded after SECTION 3 of index.html and before the router.
   ============================================================ */

/* ---------- membership ---------- */
const K_PRO = "tfl_pro";
const PRO_PLANS = {
  month:{key:"month", name:"Monthly", price:149, per:"month", sub:"Billed monthly. Cancel anytime."},
  year:{key:"year", name:"Yearly", price:999, per:"year", sub:"Just ₹83 a month, billed yearly.", save:"Save 44%"}
};
function proRec(){ const u = currentUser(); if(!u) return null; const r = lsObj(K_PRO)[u.id]; return isObj(r) ? r : null; }
function proState(){ const r = proRec(); return r && PRO_PLANS[r.plan] && isStr(r.until) && (r.until >= todayStr() || r.autoRenew) ? r : null; }
const isPro = () => !!proState();
function saveProRec(r){ const u = currentUser(); if(!u) return; const all = lsObj(K_PRO); if(r) all[u.id] = r; else delete all[u.id]; lsSet(K_PRO, all); }
function addMonths(s, n){ const d = new Date(s + "T00:00:00"); d.setMonth(d.getMonth() + n); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }

const PRO_FEATS = {
  sky:    {icon:"🌗", name:"Sky & Light",    line:"Golden hour, blue hour, moonrise and the Milky Way, timed for every night of your trip.", run:(...a) => openSky(...a)},
  shield: {icon:"🛡️", name:"Weather Shield", line:"Live forecast for your dates. It reshuffles your days so the outdoor ones land on dry days.", run:(...a) => openShield(...a)},
  trailer:{icon:"🎬", name:"Trip Trailer",   line:"One tap turns your trip into a cinematic vertical film with its own score, ready for Reels.", run:(...a) => openTrailer(...a)},
  live:   {icon:"🎙️", name:"Echo Live",      line:"Talk to Echo out loud, hands-free, and hear it answer like a friend who's been everywhere.", run:() => echoLive()},
  dna:    {icon:"🧬", name:"Travel DNA",     line:"Your swipes decoded into a travel personality, with the places you're most likely to fall for.", run:() => openDNA()}
};
const PRO_PICK = new Set(["sky", "shield", "trailer"]);   // these need a trip or a place
function proGo(k, ...args){ if(!isPro()){ openCheckout(null, k, args); return; } PRO_FEATS[k].run(...args); }
function proPick(k){
  if(!isPro()){ openCheckout(null, k); return; }
  const trips = decidedTrips().slice().reverse();
  const opt = i => `<option value="${i.id}">${esc(i.place)} · ${i.days} ${i.days === 1 ? "day" : "days"}${i.pro ? " · Hidden India" : ""}</option>`;
  openSheet(`<div class="mega" style="font-size:2rem">${PRO_FEATS[k].icon} ${PRO_FEATS[k].name}</div>
    ${trips.length ? `<p class="note">Your trips</p><div class="pk-list">${trips.map(t => { const it = itinById(t.selectedItineraryId); return `<button class="pk" type="button" onclick="closeModal();PRO_FEATS['${k}'].run(${it.id},'${t.id}')">${it.image ? `<img src="${esc(it.image)}" alt="">` : `<i>${it.emoji}</i>`}<span><b>${esc(it.place)}</b><small>${fmtDate(t.startDate)} · ${it.days} ${it.days === 1 ? "day" : "days"}</small></span></button>`; }).join("")}</div>` : ""}
    <label class="pk-sel"><span>${trips.length ? "Or any place" : "Choose a place"}</span><select id="pkSel">${ITINERARIES.map(opt).join("")}</select></label>
    <div class="stack-btns"><button class="btn dark" type="button" onclick="const v=Number(document.getElementById('pkSel').value);closeModal();PRO_FEATS['${k}'].run(v)">Open</button></div>`, PRO_FEATS[k].name);
}
const proLL = it => (placeInfo(it) || {}).ll || (typeof CITY_COORDS !== "undefined" && CITY_COORDS[it.place]) || null;
function tripItin(t, it){   // the decided itinerary with any Weather Shield reorder applied
  const o = t && Array.isArray(t.shieldOrder) ? t.shieldOrder : null;
  if(!it || !o || o.length !== it.plan.length || [...o].sort((a, b) => a - b).some((v, i) => v !== i)) return it;
  return {...it, plan:o.map((di, pos) => ({...it.plan[di], day:pos + 1}))};
}

/* ---------- shared UI bits used by index.html ---------- */
const PRO_PILL = `<span class="pro-pill">PRO</span>`;
function proBanner(){
  if(isPro()) return `<a class="pro-banner on" href="#/app/pro"><span class="pb-crown">👑</span><span><b>You're Pro</b><small>Open your superpowers and Hidden India</small></span><i>→</i></a>`;
  return `<a class="pro-banner" href="#/app/pro"><span class="pb-crown">👑</span><span><b>TOURLY Pro</b><small>12 hidden places + 5 superpowers. From ₹83 a month.</small></span><i>→</i></a>`;
}
function proBar(itId, tid){
  const p = isPro(), a = tid ? `,'${tid}'` : "", b = (k, label) => `<button type="button" onclick="proGo('${k}',${itId}${a})"><i>${PRO_FEATS[k].icon}</i>${label}${p ? "" : `<em>🔒</em>`}</button>`;
  return `<div class="probar"><div class="probar-h">${PRO_PILL}<b>Trip superpowers</b></div>
    <div class="probar-b">${b("sky", "Sky & Light")}${b("shield", "Weather Shield")}${b("trailer", "Trip Trailer")}</div>
    ${p ? "" : `<p>Part of TOURLY Pro, from ₹83 a month.</p>`}</div>`;
}
function proLockedItin(it){
  const g = placeInfo(it), days = `${it.days} ${it.days === 1 ? "day" : "days"}`;
  return `<div class="phone st-itin">${hdr("#/app/home", esc(it.place))}<main><div class="gx">
    <header class="gx-head"><p class="gx-crumb"><a href="#/app/home">Discover</a><span>/</span>Hidden India</p><h1>${esc(it.place)}</h1>
      <p class="gx-meta"><span>${esc(it.region)}</span><span>${days}</span><span>~${fmtINR(it.costPerPerson)} per person, ${EXCL}</span><span>TOURLY Pro</span></p></header>
    <div class="ihero gx-photo">${itinPhoto(it)}</div>
    <div class="gx-cols">
      <article class="gx-main">
        <p class="blurb">${esc(it.blurb)}</p>
        ${g ? `<h3 class="sub-h">About ${esc(it.place)}</h3><p class="gabout">${esc(g.about)}</p>` : ""}
        <div class="pro-veil"><div class="pro-veil-blur" aria-hidden="true">${guideTop(g, it.place).replace(/<h3 class="sub-h">About[\s\S]*?<\/p>/, "")}<ol class="plan">${it.plan.map(d => `<li><span class="dn">Day ${d.day}</span><div><b>${esc(d.title)}</b></div></li>`).join("")}</ol></div>
          <div class="pro-veil-cta"><b>The full guide, day-by-day plan and swipe deck for ${esc(it.place)} come with TOURLY Pro.</b>
            <button class="btn gold" type="button" onclick="openCheckout('year')">Unlock Hidden India</button><small>12 offbeat places · from ₹83 a month</small></div></div>
      </article>
      <aside class="gx-side"><div class="gx-card">
        <div class="gx-price"><b>~${fmtINR(it.costPerPerson)}</b><span>per person, ${days}</span><small>Excludes travel and stay.</small></div>
        <dl><div><dt>Collection</dt><dd>Hidden India</dd></div>${g?.days ? `<div><dt>Ideal trip</dt><dd>${esc(g.days)}</dd></div>` : ""}</dl>
        <div class="tags"><span class="tag pro">Pro</span>${it.tags.filter(t => !STYLE_KEYS.includes(t)).map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      </div></aside>
    </div></div></main></div>`;
}

/* ============================================================
   TOURLY Pay (demo checkout)
   ============================================================ */
let pay = null;
const COUPONS = {TOURLY20:{pct:20}, STUDENT50:{pct:50}};
const TEST_CARDS = {"4242424242424242":"ok", "5555555555554444":"ok", "4000000000003220":"otp", "4000000000000002":"declined"};
const UPI_TEST = {"success@tourly":"ok", "failure@tourly":"upi_declined"};
function luhn(n){ let s = 0, alt = false; for(let i = n.length - 1; i >= 0; i--){ let d = +n[i]; if(alt){ d *= 2; if(d > 9) d -= 9; } s += d; alt = !alt; } return s % 10 === 0; }
const cardBrand = n => /^4/.test(n) ? "Visa" : /^(5[1-5]|2[2-7])/.test(n) ? "Mastercard" : /^(60|65|81|82|508)/.test(n) ? "RuPay" : /^3[47]/.test(n) ? "Amex" : "";
function payAmt(){ const p = PRO_PLANS[pay.plan].price, c = pay.coupon && COUPONS[pay.coupon], off = c ? Math.round(p * c.pct / 100) : 0, total = p - off, base = Math.round(total / 1.18); return {p, off, total, gst:total - base}; }

function openCheckout(plan, feat, args){
  if(!currentUser()){ go("/login"); return; }
  closeModal();
  pay = {plan:plan || "year", feat:feat || null, args:args || [], step:"plan", method:"upi", upiMode:"qr", coupon:null, couponMsg:"", seed:rid(10)};
  let el = document.getElementById("payx");
  if(!el){ el = document.createElement("div"); el.id = "payx"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "TOURLY Pro checkout"); document.body.appendChild(el); }
  document.documentElement.classList.add("pro-lock");
  payPaint();
}
function closeCheckout(){
  if(pay){ clearInterval(pay.timer); clearInterval(pay.qrTimer); clearTimeout(pay.wait); }
  pay = null; const el = document.getElementById("payx"); if(el) el.remove();
  if(!document.getElementById("propanel")) document.documentElement.classList.remove("pro-lock");
}
function payStep(s){ pay.step = s; payPaint(); }
function payPaint(){
  const el = document.getElementById("payx"); if(!el || !pay) return;
  clearInterval(pay.qrTimer);
  const a = payAmt(), busy = pay.step === "processing" || pay.step === "upiwait", body = {plan:payPlanHtml, pay:payMethodHtml, otp:payOtpHtml, upiwait:payWaitHtml, processing:payProcHtml, done:payDoneHtml, fail:payFailHtml}[pay.step](a);
  const back = ["pay", "fail"].includes(pay.step) ? `<button class="px-back" type="button" onclick="payStep('${pay.step === "pay" ? "plan" : "pay"}')" aria-label="Back">←</button>` : "";
  el.innerHTML = `<div class="px-bg"${busy || pay.step === "done" ? "" : ` onclick="closeCheckout()"`}></div>
    <div class="px-card"><header class="px-top">${back}<div class="px-brand"><span class="px-lockic">🔒</span>TOURLY Pay<em>Demo</em></div>${busy || pay.step === "done" ? "" : `<button class="px-x" type="button" onclick="closeCheckout()" aria-label="Close checkout">✕</button>`}</header>
      <div class="px-body">${body}</div>
      <footer class="px-foot">🧪 Demo gateway for this prototype. No real money moves and nothing you type leaves this device.</footer></div>`;
  if(pay.step === "pay" && pay.method === "upi" && pay.upiMode === "qr"){
    const end = (pay.qrEnd = pay.qrEnd || Date.now() + 300000);
    const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)), t = document.getElementById("pxQrT"); if(t) t.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
    tick(); pay.qrTimer = setInterval(tick, 1000);
  }
  const f = el.querySelector(".px-body input:not([type=hidden])") || el.querySelector(".px-body .btn") ; if(f && pay.step !== "plan") f.focus({preventScroll:true});
}
function payPlanHtml(a){
  const f = pay.feat && PRO_FEATS[pay.feat];
  return `<div class="px-hero"><span class="px-crown">👑</span><h2>TOURLY <b>PRO</b></h2>
      <p>${f ? `${f.icon} <b>${f.name}</b> is a Pro superpower. ${esc(f.line)}` : "12 hidden places and five superpowers no other travel app has."}</p></div>
    <div class="px-plans" role="radiogroup" aria-label="Choose a plan">${Object.values(PRO_PLANS).map(p => `<button type="button" role="radio" aria-checked="${pay.plan === p.key}" class="px-plan${pay.plan === p.key ? " on" : ""}" onclick="pay.plan='${p.key}';payPaint()">
      ${p.save ? `<em>${p.save}</em>` : ""}<b>${p.name}</b><span class="px-price">${fmtINR(p.price)}<small>/${p.per}</small></span><small>${p.sub}</small></button>`).join("")}</div>
    <ul class="px-incl"><li>12 Hidden India places with full guides and trips</li><li>Sky & Light, Weather Shield and Trip Trailer on every trip</li><li>Echo Live voice concierge and your Travel DNA</li></ul>
    <div class="px-sum"><div><span>TOURLY Pro, ${PRO_PLANS[pay.plan].name.toLowerCase()}</span><span>${fmtINR(a.p)}</span></div>
      ${a.off ? `<div class="px-off"><span>Coupon ${esc(pay.coupon)}</span><span>−${fmtINR(a.off)}</span></div>` : ""}
      <div class="px-gst"><span>Includes 18% GST</span><span>${fmtINR(a.gst)}</span></div>
      <div class="px-tot"><span>Total today</span><b>${fmtINR(a.total)}</b></div></div>
    <form class="px-coupon" onsubmit="event.preventDefault();payCoupon(this.c.value)"><input name="c" placeholder="Coupon code" value="${esc(pay.coupon || "")}" autocomplete="off" aria-label="Coupon code"><button type="submit">Apply</button></form>
    <p class="px-msg${pay.couponOk ? " ok" : ""}">${esc(pay.couponMsg)}</p>
    <button class="btn gold block" type="button" onclick="payStep('pay')">Continue · ${fmtINR(a.total)}</button>
    <p class="px-fine">Try coupon <b>TOURLY20</b>. Renews automatically; cancel anytime from the Pro page.</p>`;
}
function payCoupon(v){
  const c = String(v || "").trim().toUpperCase();
  if(!c){ pay.coupon = null; pay.couponMsg = ""; }
  else if(COUPONS[c]){ pay.coupon = c; pay.couponOk = true; pay.couponMsg = `${COUPONS[c].pct}% off applied`; }
  else { pay.couponOk = false; pay.couponMsg = "That coupon isn't valid."; }
  payPaint();
}
function payMethodHtml(a){
  const tab = (k, l) => `<button type="button" role="tab" aria-selected="${pay.method === k}" class="${pay.method === k ? "on" : ""}" onclick="pay.method='${k}';payPaint()">${l}</button>`;
  let inner;
  if(pay.method === "upi"){
    const seg = (k, l) => `<button type="button" class="${pay.upiMode === k ? "on" : ""}" onclick="pay.upiMode='${k}';payPaint()">${l}</button>`;
    inner = `<div class="px-seg">${seg("qr", "Scan QR")}${seg("id", "UPI ID")}</div>` + (pay.upiMode === "qr"
      ? `<div class="px-qr">${fakeQR(pay.seed)}<p>Scan with any UPI app</p><small>Demo QR · expires in <b id="pxQrT">5:00</b></small></div>
         <button class="btn gold block" type="button" onclick="payProcess('ok','UPI · QR')">I've paid · simulate the scan</button>`
      : `<label class="px-f"><span>UPI ID</span><input id="pxUpi" placeholder="name@bank" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="email"></label>
         <div class="px-test"><b>Test UPI IDs</b><button type="button" onclick="document.getElementById('pxUpi').value='success@tourly'">success@tourly · pays</button><button type="button" onclick="document.getElementById('pxUpi').value='failure@tourly'">failure@tourly · fails</button></div>
         <p class="px-msg" id="pxErr"></p><button class="btn gold block" type="button" onclick="payUpiId()">Pay ${fmtINR(a.total)}</button>`);
  } else {
    inner = `<label class="px-f"><span>Card number</span><span class="px-cn"><input id="pxCard" inputmode="numeric" autocomplete="off" placeholder="1234 5678 9012 3456" maxlength="23" oninput="payFmtCard(this)"><em id="pxBrand"></em></span></label>
      <div class="px-row"><label class="px-f"><span>Expiry</span><input id="pxExp" inputmode="numeric" autocomplete="off" placeholder="MM/YY" maxlength="5" oninput="payFmtExp(this)"></label>
        <label class="px-f"><span>CVV</span><input id="pxCvv" type="password" inputmode="numeric" autocomplete="off" placeholder="•••" maxlength="4"></label></div>
      <label class="px-f"><span>Name on card</span><input id="pxName" autocomplete="off" value="${esc(currentUser().name)}"></label>
      <div class="px-test"><b>Test cards</b><button type="button" onclick="payFill('4242424242424242')">4242 4242 4242 4242 · pays</button><button type="button" onclick="payFill('4000000000003220')">4000 0000 0000 3220 · asks for an OTP</button><button type="button" onclick="payFill('4000000000000002')">4000 0000 0000 0002 · declined</button></div>
      <p class="px-msg" id="pxErr"></p><button class="btn gold block" type="button" onclick="payCard()">Pay ${fmtINR(a.total)}</button>`;
  }
  return `<div class="px-amtline"><span>TOURLY Pro, ${PRO_PLANS[pay.plan].name.toLowerCase()}</span><b>${fmtINR(a.total)}</b></div>
    <div class="px-tabs" role="tablist">${tab("upi", "UPI")}${tab("card", "Card")}</div>${inner}`;
}
function payFmtCard(i){ const d = i.value.replace(/\D/g, "").slice(0, 19); i.value = d.replace(/(.{4})/g, "$1 ").trim(); const b = document.getElementById("pxBrand"); if(b) b.textContent = cardBrand(d); }
function payFmtExp(i){ let d = i.value.replace(/\D/g, "").slice(0, 4); if(d.length >= 3) d = d.slice(0, 2) + "/" + d.slice(2); i.value = d; }
function payFill(n){ const c = document.getElementById("pxCard"); c.value = n; payFmtCard(c); document.getElementById("pxExp").value = "12/" + String((new Date().getFullYear() + 3) % 100).padStart(2, "0"); document.getElementById("pxCvv").value = "123"; document.getElementById("pxErr").textContent = ""; }
function payErr(m){ const e = document.getElementById("pxErr"); if(e) e.textContent = m; }
function payCard(){
  const ci = document.getElementById("pxCard"), n = ci.value.replace(/\D/g, ""), ex = document.getElementById("pxExp").value, cvv = document.getElementById("pxCvv").value, nm = document.getElementById("pxName").value.trim();
  if(n.length < 12 || !luhn(n)) return payErr("That card number doesn't look right.");
  const kind = TEST_CARDS[n];
  if(!kind){ ci.value = ""; document.getElementById("pxCvv").value = ""; document.getElementById("pxBrand").textContent = ""; return payErr("This demo only accepts the test cards below. Please never type a real card here."); }
  const m = ex.match(/^(\d{2})\/(\d{2})$/); if(!m || +m[1] < 1 || +m[1] > 12) return payErr("Enter the expiry as MM/YY.");
  const now = new Date(), yy = now.getFullYear() % 100; if(+m[2] < yy || (+m[2] === yy && +m[1] < now.getMonth() + 1)) return payErr("That card has expired.");
  if(!/^\d{3,4}$/.test(cvv)) return payErr("Enter the 3-digit CVV.");
  if(!nm) return payErr("Enter the name on the card.");
  const label = `${cardBrand(n) || "Card"} •••• ${n.slice(-4)}`;
  if(kind === "otp"){ pay.label = label; payStep("otp"); return; }
  payProcess(kind, label);
}
function payUpiId(){
  const v = document.getElementById("pxUpi").value.trim().toLowerCase();
  if(!/^[\w.\-]{2,}@[a-z]{2,}$/.test(v)) return payErr("Enter a UPI ID like name@bank.");
  if(!UPI_TEST[v]) return payErr("This demo only accepts the test UPI IDs above.");
  pay.label = "UPI · " + v; pay.upiOut = UPI_TEST[v]; payStep("upiwait");
  pay.wait = setTimeout(() => { if(pay && pay.step === "upiwait") payProcess(pay.upiOut, pay.label); }, 3800);
}
function payOtpHtml(a){
  return `<div class="px-otp"><div class="px-bank">🏦 Demo Bank · Secure check</div><p>Paying <b>${fmtINR(a.total)}</b> to TOURLY Pay with ${esc(pay.label)}.</p>
    <p class="px-hint">We sent a one-time code to your phone ending ••89. For this demo, the code is <b>123456</b>.</p>
    <label class="px-f"><span>One-time code</span><input id="pxOtp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" class="px-otp-in"></label>
    <p class="px-msg" id="pxErr"></p>
    <button class="btn gold block" type="button" onclick="document.getElementById('pxOtp').value.trim()==='123456'?payProcess('ok',pay.label):payErr('That code is wrong. Use 123456.')">Verify and pay</button>
    <button class="px-link" type="button" onclick="payProcess('cancelled',pay.label)">Cancel payment</button></div>`;
}
function payWaitHtml(a){
  return `<div class="px-wait"><div class="px-phone"><i></i></div><h3>Approve ${fmtINR(a.total)} in your UPI app</h3><p>We sent a collect request to <b>${esc(pay.label.replace("UPI · ", ""))}</b>. In this demo it answers by itself in a few seconds.</p>
    <button class="px-link" type="button" onclick="clearTimeout(pay.wait);payProcess('cancelled',pay.label)">Cancel</button></div>`;
}
const PAY_STAGES = ["Securing the connection", "Talking to your bank", "Confirming the payment"];
function payProcHtml(){
  return `<div class="px-proc"><div class="px-ring"></div><h3>Processing</h3><ul>${PAY_STAGES.map((s, i) => `<li class="${i < pay.stage ? "done" : i === pay.stage ? "now" : ""}">${s}</li>`).join("")}</ul><p class="px-hint">Don't close this screen.</p></div>`;
}
function payProcess(outcome, label){
  clearTimeout(pay.wait); pay.label = label; pay.stage = 0; payStep("processing");
  pay.timer = setInterval(() => {
    if(!pay) return;
    pay.stage++;
    if(pay.stage < PAY_STAGES.length){ payPaint(); return; }
    clearInterval(pay.timer);
    if(outcome === "ok") payDone(); else { pay.why = outcome; payStep("fail"); }
  }, 820);
}
function payDone(){
  const a = payAmt(), since = todayStr(), prev = proRec() || {};
  const r = {...prev, plan:pay.plan, since, until:addMonths(since, pay.plan === "year" ? 12 : 1), autoRenew:true,
    orderId:"TRLY-" + rid(8).toUpperCase(), payId:"pay_demo_" + rid(14), method:pay.label, amount:a.total, paidAt:new Date().toISOString()};
  r.history = (Array.isArray(prev.history) ? prev.history : []).concat({orderId:r.orderId, payId:r.payId, plan:r.plan, amount:r.amount, method:r.method, at:r.paidAt}).slice(-20);
  saveProRec(r); pay.rec = r; payStep("done"); proConfetti();
}
function payDoneHtml(){
  const r = pay.rec, f = pay.feat && PRO_FEATS[pay.feat], row = (k, v) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  return `<div class="px-done"><div class="px-check"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l7.5 7.5L38 19"/></svg></div>
    <h2>You're Pro!</h2><p>Payment successful. Welcome to TOURLY Pro.</p>
    <dl class="px-rcpt">${row("Amount", fmtINR(r.amount))}${row("Plan", PRO_PLANS[r.plan].name)}${row("Paid with", r.method)}${row("Order ID", r.orderId)}${row("Payment ID", r.payId)}${row("Renews on", fmtDate(r.until))}</dl>
    <button class="btn gold block" type="button" onclick="payFinish()">${f ? `Open ${f.name}` : "Explore Pro"}</button></div>`;
}
function payFailHtml(){
  const why = {declined:"Your bank declined this payment. (That's what test card 0002 does.)", upi_declined:"The UPI request was declined. (That's what failure@tourly does.)", cancelled:"You cancelled the payment."}[pay.why] || "Something went wrong.";
  return `<div class="px-done fail"><div class="px-check"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M18 18l16 16M34 18 18 34"/></svg></div>
    <h2>Payment failed</h2><p>${why} No money was taken.</p>
    <button class="btn gold block" type="button" onclick="payStep('pay')">Try again</button><button class="px-link" type="button" onclick="closeCheckout()">Not now</button></div>`;
}
function payFinish(){
  const f = pay && pay.feat, args = (pay && pay.args) || [];
  closeCheckout();
  if(!f){
    const path = curPath();
    if(path === "/plan" && pl && pl.view === "pro"){ pl.view = "step"; finishPlan(); }   // unlocked a Hidden India destination: deal the deck
    else if(/^\/itinerary\//.test(path)) render();                                         // unlocked from a Hidden India page: show it
    else go("/app/pro");
    return;
  }
  render();
  if(args.length) PRO_FEATS[f].run(...args); else if(PRO_PICK.has(f)) proPick(f); else PRO_FEATS[f].run();
}
function fakeQR(seed){   // a decorative, deterministic QR-style pattern (not scannable)
  let h = 0; for(const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const rnd = () => (h = (h * 1664525 + 1013904223) >>> 0) / 4294967296, N = 29; let r = "";
  const finder = (x, y) => (x < 7 && y < 7) || (x >= N - 7 && y < 7) || (x < 7 && y >= N - 7);
  for(let y = 0; y < N; y++) for(let x = 0; x < N; x++){
    if(finder(x, y) || (x > 10 && x < 18 && y > 10 && y < 18)) continue;
    if(rnd() < .5) r += `M${x} ${y}h1v1h-1z`;
  }
  const f = (x, y) => `<path d="M${x} ${y}h7v7h-7z M${x + 1} ${y + 1}v5h5v-5z" fill-rule="evenodd"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  return `<svg viewBox="-2 -2 33 33" role="img" aria-label="Demo payment QR code"><rect x="-2" y="-2" width="33" height="33" fill="#fff"/><g fill="#16181d"><path d="${r}"/>${f(0, 0)}${f(N - 7, 0)}${f(0, N - 7)}</g><text x="14.5" y="16.4" text-anchor="middle" font-size="6">👑</text></svg>`;
}
function proConfetti(){
  const box = document.createElement("div"); box.className = "confetti"; box.setAttribute("aria-hidden", "true");
  const cols = ["#ff2f7a", "#ff8a3d", "#f9d77e", "#f0b545", "#16d39a", "#2f9bff"];
  box.innerHTML = Array.from({length:90}, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cols[i % cols.length]};animation-delay:${(Math.random() * .5).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.4).toFixed(2)}s;--dx:${(Math.random() * 160 - 80).toFixed(0)}px;--r:${(Math.random() * 720 - 360).toFixed(0)}deg"></i>`).join("");
  document.body.appendChild(box); setTimeout(() => box.remove(), 3600);
}

/* ============================================================
   Pro page (#/app/pro)
   ============================================================ */
let proResetAsk = false;
function viewPro(){
  const s = proState(), hidden = ITINERARIES.filter(i => i.pro);
  const feats = Object.entries(PRO_FEATS).map(([k, f]) => `<button class="pf" type="button" onclick="${PRO_PICK.has(k) ? `proPick('${k}')` : `proGo('${k}')`}">
    <span class="pf-ic pf-${k}">${f.icon}</span><span class="pf-t"><b>${f.name}</b><small>${f.line}</small></span><span class="pf-go">${s ? "Open" : "🔒"}</span></button>`).join("");
  const strip = `<div class="hscroll pro-strip">${hidden.map(itinCard).join("")}</div>`;
  if(s){
    const P = PRO_PLANS[s.plan], hist = (s.history || []).slice().reverse();
    return shell("pro", `<section class="pro-card"><span class="pro-kick">👑 TOURLY Pro member</span><h1>${P.name} plan</h1>
        <p>${s.autoRenew ? `Renews on ${fmtDate(s.until)} for ${fmtINR(P.price)}.` : `Ends on ${fmtDate(s.until)}. Auto-renew is off.`}</p>
        <div class="pro-card-b">${s.plan === "month" ? `<button class="btn gold" type="button" onclick="openCheckout('year')">Switch to yearly · save 44%</button>` : ""}
          <button class="btn ghost" type="button" onclick="proRenew(${!s.autoRenew})">${s.autoRenew ? "Cancel auto-renew" : "Turn auto-renew back on"}</button></div></section>
      <h2 class="sec-h">Your superpowers</h2><div class="pf-list">${feats}</div>
      <h2 class="sec-h">Hidden India <span class="pro-pill">Unlocked</span></h2><p class="sec-sub">12 offbeat places with full guides. They also show up in your swipe decks now.</p>${strip}
      <h2 class="sec-h">Billing</h2>
      <ul class="members pro-hist">${hist.map(h => `<li><span><b>${fmtINR(h.amount)}</b> · ${esc(PRO_PLANS[h.plan] ? PRO_PLANS[h.plan].name : "")}<small>${esc(h.method)} · ${esc(h.orderId)}</small></span><span>${fmtDate(String(h.at).slice(0, 10))}</span></li>`).join("") || `<li>No payments yet</li>`}</ul>
      <p class="note" style="margin-top:.8rem">Payments here went through TOURLY Pay's demo mode, so no money moved.</p>
      <div class="pro-reset">${proResetAsk ? `<span class="confirm">Remove Pro from this account?<button type="button" onclick="proReset(true)">Remove</button><button type="button" onclick="proReset(false)">Keep</button></span>` : `<button type="button" class="lnk" onclick="proReset()">Reset demo (remove Pro)</button>`}</div>`);
  }
  return shell("pro", `<section class="pro-hero"><div class="pro-glow" aria-hidden="true"></div><span class="pro-kick">Introducing</span><h1>TOURLY<b>PRO</b></h1>
      <p>Travel with superpowers. 12 hidden places and five features no other travel app has.</p>
      <button class="btn gold" type="button" onclick="openCheckout('year')">Get Pro · ₹83 a month</button><small>₹999 billed yearly, or ₹149 monthly</small></section>
    <h2 class="sec-h">Five superpowers</h2><div class="pf-list">${feats}</div>
    <h2 class="sec-h">Hidden India</h2><p class="sec-sub">12 offbeat places with full guides and trips, from Ziro's rice terraces to Lakshadweep's lagoons.</p>${strip}
    <h2 class="sec-h">Pick your plan</h2>
    <div class="pro-plans">${Object.values(PRO_PLANS).map(p => `<button type="button" class="px-plan${p.save ? " on" : ""}" onclick="openCheckout('${p.key}')">${p.save ? `<em>${p.save}</em>` : ""}<b>${p.name}</b><span class="px-price">${fmtINR(p.price)}<small>/${p.per}</small></span><small>${p.sub}</small></button>`).join("")}</div>
    <table class="pro-cmp"><thead><tr><th></th><th>Free</th><th>Pro</th></tr></thead><tbody>
      ${[["Places with full guides", "54", "66"], ["Swipe decks and group trips", "✓", "✓"], ["Echo chat", "✓", "✓"], ["Echo Live voice", "—", "✓"], ["Sky & Light", "—", "✓"], ["Weather Shield", "—", "✓"], ["Trip Trailer", "—", "✓"], ["Travel DNA", "—", "✓"]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><b>${r[2]}</b></td></tr>`).join("")}</tbody></table>
    <div class="pro-faq">
      <details><summary>Is the payment real?</summary><p>No. TOURLY Pay is a demo gateway built for this prototype. It only accepts test cards and test UPI IDs, and no money moves.</p></details>
      <details><summary>Can I cancel?</summary><p>Yes, anytime from this page. Pro stays on until the end of the period you paid for.</p></details>
      <details><summary>Does Weather Shield work for any date?</summary><p>Within 16 days it uses the live forecast. Further out, it shows what the weather did on the same dates last year, then switches to live by itself.</p></details>
    </div>`);
}
function proRenew(on){ const r = proRec(); if(!r) return; r.autoRenew = !!on; saveProRec(r); toast(on ? "Auto-renew is back on" : `Pro stays on until ${fmtDate(r.until)}`); keepScroll(render); }
function proReset(go){ if(go === undefined){ proResetAsk = true; keepScroll(render); return; } proResetAsk = false; if(go){ saveProRec(null); toast("Pro removed. You can run the demo again."); } keepScroll(render); }

/* ============================================================
   Full-screen panel shared by the features
   ============================================================ */
let ppKill = null;   // cleanup for the open panel (audio, mic, recorder)
function proPanel(title, inner, dark){
  proPanelClose();
  const el = document.createElement("div"); el.id = "propanel"; el.className = "pp" + (dark ? " dark" : "");
  el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", title);
  el.innerHTML = `<div class="pp-top"><button class="pp-x" type="button" onclick="proPanelClose()" aria-label="Close">←</button><b>${esc(title)}</b>${PRO_PILL}</div><div class="pp-body" id="ppBody">${inner}</div>`;
  document.body.appendChild(el); document.documentElement.classList.add("pro-lock");
  el.querySelector(".pp-x").focus({preventScroll:true});
  return el;
}
function proPanelClose(){
  const k = ppKill; ppKill = null; if(k){ try{ k(); }catch(e){ console.error(e); } }
  const el = document.getElementById("propanel"); if(el) el.remove();
  if(!document.getElementById("payx")) document.documentElement.classList.remove("pro-lock");
}
const ppBody = () => document.getElementById("ppBody");
document.addEventListener("keydown", e => {
  if(e.key !== "Escape") return;
  if(document.getElementById("payx") && pay && !["processing", "upiwait", "done"].includes(pay.step)) closeCheckout();
  else if(document.getElementById("propanel") && !document.getElementById("modal")) proPanelClose();
});
window.addEventListener("hashchange", () => { proPanelClose(); if(pay && !["processing", "upiwait"].includes(pay.step)) closeCheckout(); });

/* ============================================================
   1 · SKY & LIGHT  (sun and moon maths after V. Agafonkin's SunCalc, BSD-2)
   ============================================================ */
const SKY = (() => {
  const rad = Math.PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545, e = rad * 23.4397, J0 = 0.0009;
  const toDays = d => d.valueOf() / dayMs - 0.5 + J1970 - J2000, fromJ = j => new Date((j + 0.5 - J1970) * dayMs);
  const ra = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
  const decl = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
  const alt = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = (H, phi, dec) => Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi));
  const sidereal = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;
  const refr = h => { if(h < 0) h = 0; return 0.0002967 / Math.tan(h + 0.00312536 / (h + 0.08901179)); };
  const sMA = d => rad * (357.5291 + 0.98560028 * d);
  const eLong = M => M + rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)) + rad * 102.9372 + Math.PI;
  const sunC = d => { const L = eLong(sMA(d)); return {dec:decl(L, 0), ra:ra(L, 0)}; };
  function sunTimes(date, lat, lng){
    const lw = rad * -lng, phi = rad * lat, d = toDays(date), n = Math.round(d - J0 - lw / (2 * Math.PI));
    const ds = J0 + lw / (2 * Math.PI) + n, M = sMA(ds), L = eLong(M), dec = decl(L, 0);
    const transit = (a) => J2000 + a + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L), Jnoon = transit(ds);
    const out = {noon:fromJ(Jnoon)};
    for(const [h, r, s] of [[-0.833, "sunrise", "sunset"], [-6, "dawn", "dusk"], [-18, "astroDawn", "astroDusk"], [6, "goldenEnd", "goldenStart"], [-4, "blueEnd", "blueStart"]]){
      const w = Math.acos((Math.sin(h * rad) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec)));
      const Jset = transit(J0 + (w + lw) / (2 * Math.PI) + n);
      out[s] = fromJ(Jset); out[r] = fromJ(Jnoon - (Jset - Jnoon));
    }
    return out;
  }
  const moonC = d => { const L = rad * (218.316 + 13.176396 * d), M = rad * (134.963 + 13.064993 * d), F = rad * (93.272 + 13.229350 * d),
    l = L + rad * 6.289 * Math.sin(M), b = rad * 5.128 * Math.sin(F); return {ra:ra(l, b), dec:decl(l, b), dist:385001 - 20905 * Math.cos(M)}; };
  function moonIllum(date){
    const d = toDays(date), s = sunC(d), m = moonC(d), sd = 149598000;
    const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
    const inc = Math.atan2(sd * Math.sin(phi), m.dist - sd * Math.cos(phi));
    const ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
    return {fraction:(1 + Math.cos(inc)) / 2, phase:0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI};
  }
  function moonAlt(date, lat, lng){ const d = toDays(date), c = moonC(d), H = sidereal(d, rad * -lng) - c.ra; const h = alt(H, rad * lat, c.dec); return (h + refr(h)) / rad; }
  function starPos(date, lat, lng, raDeg, decDeg){ const d = toDays(date), H = sidereal(d, rad * -lng) - raDeg * rad; return {alt:alt(H, rad * lat, decDeg * rad) / rad, az:(az(H, rad * lat, decDeg * rad) / rad + 180) % 360}; }
  return {sunTimes, moonIllum, moonAlt, starPos};
})();
const fmtT = d => d && !isNaN(d) ? d.toLocaleTimeString("en-IN", {hour:"numeric", minute:"2-digit", timeZone:"Asia/Kolkata"}).replace(/\s?(am|pm)/i, (m, x) => " " + x.toLowerCase()) : "—";
const istPct = d => (((d.getTime() / 60000 + 330) % 1440 + 1440) % 1440) / 14.4;
const compass = deg => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round((((deg % 360) + 360) % 360) / 45) % 8];
function moonName(p){ const i = Math.round(p * 8) % 8; return [["New moon", "🌑"], ["Waxing crescent", "🌒"], ["First quarter", "🌓"], ["Waxing gibbous", "🌔"], ["Full moon", "🌕"], ["Waning gibbous", "🌖"], ["Last quarter", "🌗"], ["Waning crescent", "🌘"]][i]; }

function skyDay(dateStr, ll){
  const [lat, lng] = ll, st = SKY.sunTimes(new Date(dateStr + "T12:00:00+05:30"), lat, lng), nx = SKY.sunTimes(new Date(addDays(dateStr, 1) + "T12:00:00+05:30"), lat, lng);
  const mi = SKY.moonIllum(new Date(dateStr + "T21:00:00+05:30")), [mName, mEmoji] = moonName(mi.phase);
  let rise = null, set = null, prev = null;   // moonrise / moonset: scan the local day in 10-minute steps
  const day0 = new Date(dateStr + "T00:00:00+05:30").getTime();
  for(let m = 0; m <= 1440; m += 10){ const a = SKY.moonAlt(new Date(day0 + m * 60000), lat, lng) - 0.133; if(prev !== null){ if(prev < 0 && a >= 0 && !rise) rise = new Date(day0 + (m - 10 * a / (a - prev)) * 60000); if(prev >= 0 && a < 0 && !set) set = new Date(day0 + (m - 10 * a / (a - prev)) * 60000); } prev = a; }
  let dark = 0, total = 0, dStart = null, dEnd = null, mw = {alt:-90};   // moonless astronomical night
  for(let t = st.astroDusk.getTime(); t <= nx.astroDawn.getTime(); t += 600000){
    const d = new Date(t), moonUp = SKY.moonAlt(d, lat, lng) > 0 && mi.fraction > 0.12; total++;
    if(!moonUp){ dark++; if(!dStart) dStart = d; dEnd = d; const g = SKY.starPos(d, lat, lng, 266.405, -28.936); if(g.alt > mw.alt) mw = {...g, t:d}; }
  }
  return {date:dateStr, st, moon:{fraction:mi.fraction, name:mName, emoji:mEmoji, rise, set}, darkH:dark / 6, nightH:total / 6, dStart, dEnd, mw};
}
function skyBar(st){
  const seg = [[0, "#0b1033"], [istPct(st.astroDawn), "#1b2257"], [istPct(st.dawn), "#3b5bd6"], [istPct(st.blueEnd), "#ff9a6b"], [istPct(st.sunrise), "#ffc15a"], [istPct(st.goldenEnd), "#9fd3ff"],
    [istPct(st.goldenStart), "#ffc15a"], [istPct(st.sunset), "#ff8a6b"], [istPct(st.blueStart), "#3b5bd6"], [istPct(st.dusk), "#1b2257"], [istPct(st.astroDusk), "#0b1033"]];
  const stops = seg.map((s, i) => `${s[1]} ${s[0].toFixed(2)}% ${(i + 1 < seg.length ? seg[i + 1][0] : 100).toFixed(2)}%`).join(",");
  return `<div class="sky-bar" style="background:linear-gradient(90deg,${stops})"><i class="sun" style="left:${istPct(st.noon).toFixed(1)}%"></i>
    ${[6, 12, 18].map(h => `<span style="left:${h / 24 * 100}%">${h === 12 ? "noon" : h < 12 ? h + " am" : h - 12 + " pm"}</span>`).join("")}</div>`;
}
let sky = null;
function openSky(itId, tid){
  const it = itinById(itId); if(!it) return;
  const ll = proLL(it); if(!ll){ toast("We don't have coordinates for this place yet.", "error"); return; }
  const t = tid ? getTrip(tid) : null;
  sky = {it:tid ? tripItin(t, it) : it, ll, tid, start:t && t.startDate >= todayStr() ? t.startDate : todayStr(), wx:null};
  proPanel("Sky & Light", "", false); skyPaint(); skyWx();
}
async function skyWx(){ const ref = sky; try{ const dates = sky.it.plan.map((_, i) => addDays(sky.start, i)); const w = await wxFetch(sky.ll, dates); if(sky === ref){ sky.wx = w; skyPaint(); } }catch(_){} }
function skyPaint(){
  const b = ppBody(); if(!b || !sky) return;
  const {it, ll} = sky, g = placeInfo(it), city = g && g.theme === "cities";
  const days = it.plan.map((d, i) => ({plan:d, ...skyDay(addDays(sky.start, i), ll)}));
  days.forEach(d => {
    const w = sky.wx && sky.wx[d.date], cloud = w && w.cloud != null ? w.cloud / 100 : null;
    let score = Math.min(1, d.darkH / 7) * 70 + (cloud == null ? 18 : (1 - cloud) * 30); if(city) score *= .55;
    d.cloud = cloud; d.score = Math.round(Math.max(3, Math.min(99, score)));
  });
  const best = days.reduce((a, d) => d.score > a.score ? d : a, days[0]);
  const lvl = s => s >= 75 ? ["Excellent", "ex"] : s >= 55 ? ["Good", "gd"] : s >= 35 ? ["Fair", "fr"] : ["Poor", "pr"];
  b.innerHTML = `<div class="sky-head" style="--img:url('${esc(it.image || "")}')"><div><small>${esc(it.region)}</small><h2>${esc(it.place)}</h2><p>Light and sky for each day, worked out for ${ll[0].toFixed(2)}°N ${ll[1].toFixed(2)}°E. Times in IST.</p></div></div>
    <label class="pp-date"><span>Trip starts</span><input type="date" value="${sky.start}" onchange="if(this.value){sky.start=this.value;sky.wx=null;skyPaint();skyWx()}"></label>
    <div class="sky-sum"><div><b>${best.moon.emoji} Day ${best.plan.day}</b><span>Best night for stars · ${best.score}/100</span></div><div><b>${fmtT(days[0].st.goldenStart)}</b><span>Day 1 golden hour starts</span></div></div>
    ${days.map(d => { const L = lvl(d.score), cand = d.plan.stops.filter(s => !/depart|dinner|lunch|breakfast|meal|thali|arriv|drive|fly |permits/i.test(s)), last = cand.filter(s => OUT_RE.test(s)).pop() || cand.pop() || d.plan.title;
      const mw = d.mw.alt > 10 ? `Milky Way core up to ${Math.round(d.mw.alt)}° high around ${fmtT(d.mw.t)}, looking ${compass(d.mw.az)}.` : d.mw.alt > 0 ? `Milky Way core stays low (${Math.round(d.mw.alt)}°) this time of year.` : "The Milky Way core is below the horizon during dark hours this time of year.";
      return `<article class="sky-day">
        <header><span class="dn">DAY ${d.plan.day}</span><b>${esc(d.plan.title)}</b><small>${fmtDate(d.date)}</small></header>
        ${skyBar(d.st)}
        <div class="sky-grid">
          <div><i>🌅</i><span>Sunrise</span><b>${fmtT(d.st.sunrise)}</b><small>Golden till ${fmtT(d.st.goldenEnd)}</small></div>
          <div><i>🌇</i><span>Sunset</span><b>${fmtT(d.st.sunset)}</b><small>Golden from ${fmtT(d.st.goldenStart)}</small></div>
          <div><i>🔵</i><span>Blue hour</span><b>${fmtT(d.st.blueStart)}–${fmtT(d.st.dusk)}</b><small>Dawn ${fmtT(d.st.dawn)}–${fmtT(d.st.blueEnd)}</small></div>
          <div><i>${d.moon.emoji}</i><span>${d.moon.name}</span><b>${Math.round(d.moon.fraction * 100)}% lit</b><small>Rise ${fmtT(d.moon.rise)} · set ${fmtT(d.moon.set)}</small></div>
        </div>
        <p class="sky-tip">📸 Be at <b>${esc(last)}</b> by ${fmtT(new Date(d.st.goldenStart.getTime() - 10 * 60000))} for the warm light.</p>
        <div class="sky-stars ${L[1]}"><div class="ring" style="--p:${d.score}"><b>${d.score}</b></div><div><b>Stargazing: ${L[0]}</b>
          <small>${d.darkH >= .5 ? `${d.darkH.toFixed(1)} h of moonless dark, ${fmtT(d.dStart)}–${fmtT(d.dEnd)}.` : "The moon is up for most of the night."} ${d.cloud == null ? "" : `Cloud ${Math.round(d.cloud * 100)}%${sky.wx && sky.wx[d.date] && sky.wx[d.date].src === "live" ? " (live)" : " (last year)"}.`} ${city ? "City lights wash out faint stars." : ""}</small>
          <small>✨ ${mw}</small></div></div>
      </article>`; }).join("")}
    <p class="note">Sun and moon positions are calculated on your phone. Cloud cover comes from Open-Meteo when available.</p>`;
}

/* ============================================================
   2 · WEATHER SHIELD
   ============================================================ */
const wxCache = {};
async function wxFetch(ll, dates){
  const today = todayStr(), lim = addDays(today, 15), out = {};
  const live = dates.filter(d => d >= today && d <= lim), old = dates.filter(d => !(d >= today && d <= lim));
  const get = async url => { if(wxCache[url]) return wxCache[url]; const r = await fetch(url); if(!r.ok) throw new Error("weather " + r.status); return (wxCache[url] = await r.json()); };
  const url = (base, a, b, vars) => `${base}?latitude=${ll[0]}&longitude=${ll[1]}&daily=${vars}&timezone=Asia%2FKolkata&start_date=${a}&end_date=${b}`;
  const put = (j, src, back) => { const d = j.daily || {}; (d.time || []).forEach((t, i) => (back ? back[t] || [] : [t]).forEach(k => { out[k] = {code:d.weather_code?.[i], tmax:d.temperature_2m_max?.[i], tmin:d.temperature_2m_min?.[i], pop:d.precipitation_probability_max ? d.precipitation_probability_max[i] : null, rain:d.precipitation_sum?.[i] || 0, cloud:d.cloud_cover_mean ? d.cloud_cover_mean[i] : null, src}; })); };
  if(live.length) put(await get(url("https://api.open-meteo.com/v1/forecast", live[0], live[live.length - 1], "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,cloud_cover_mean")), "live");
  if(old.length){
    const cut = addDays(today, -6), back = {};
    old.forEach(d => { let s = d.replace(/-02-29$/, "-02-28"); while(s > cut) s = (Number(s.slice(0, 4)) - 1) + s.slice(4); (back[s] = back[s] || []).push(d); });
    const ks = Object.keys(back).sort();
    put(await get(url("https://archive-api.open-meteo.com/v1/archive", ks[0], ks[ks.length - 1], "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,cloud_cover_mean")), "past", back);
  }
  return out;
}
function wxIcon(c){ return c == null ? ["❔", "No data"] : c === 0 ? ["☀️", "Clear"] : c <= 2 ? ["🌤️", "Mostly clear"] : c === 3 ? ["☁️", "Overcast"] : c <= 48 ? ["🌫️", "Fog"] : c <= 57 ? ["🌦️", "Drizzle"] : c <= 67 ? ["🌧️", "Rain"] : c <= 77 ? ["❄️", "Snow"] : c <= 82 ? ["🌦️", "Showers"] : c <= 86 ? ["🌨️", "Snow showers"] : ["⛈️", "Thunderstorms"]; }
const wxRisk = w => !w ? .3 : Math.min(1, Math.max(w.pop != null ? w.pop / 100 : 0, w.rain / 12, [61, 63, 65, 80, 81, 82, 95, 96, 99].includes(w.code) ? .55 : [51, 53, 55].includes(w.code) ? .3 : 0));
const OUT_RE = /trek|hike|climb|summit|peak|beach|swim|snorkel|div(e|ing)|kayak|raft|surf|boat|ferry|cruise|shikara|safari|jeep|camel|sunrise|sunset|viewpoint|lake|falls|waterfall|meadow|valley|\bpass\b|cycle|ride|garden|walk|trail|camp|paraglid|dune|island|river|picnic|cliff|bugyal|zipline|gondola|ridge|stargaz|lagoon|glacier|desert|orchard/i;
const IN_RE = /museum|temple|church|mosque|monastery|palace|fort|market|bazaar|caf[eé]|cooking|workshop|shopping|gallery|spa|massage|show|tasting|haveli|tomb|satra|mahal/i;
function outScore(day){ const st = day.stops.concat(day.title); return Math.min(1, st.filter(s => OUT_RE.test(s)).length / Math.max(2, day.stops.length)); }
function shieldPlan(plan, risks){
  const n = plan.length, out = plan.map(outScore), cost = o => o.reduce((s, di, pos) => s + out[di] * risks[pos], 0), base = plan.map((_, i) => i);
  let best = base, bestC = cost(base);
  if(n >= 3 && n - 2 <= 7){   // arrival and departure days stay put; try every order of the days between
    const perm = (a, l) => { if(l === a.length){ const o = [0, ...a, n - 1], c = cost(o); if(c < bestC - 1e-9){ bestC = c; best = o; } return; } for(let i = l; i < a.length; i++){ [a[l], a[i]] = [a[i], a[l]]; perm(a, l + 1); [a[l], a[i]] = [a[i], a[l]]; } };
    perm(base.slice(1, -1), 0);
  }
  const sumOut = out.reduce((s, x) => s + x, 0) || 1;
  if((cost(base) - bestC) / sumOut < .05){ best = base; bestC = cost(base); }   // not worth reshuffling for under 5 points
  return {order:best, before:cost(base) / sumOut, after:bestC / sumOut, out};
}
let shield = null;
function openShield(itId, tid){
  const it = itinById(itId); if(!it) return;
  const ll = proLL(it); if(!ll){ toast("We don't have coordinates for this place yet.", "error"); return; }
  const t = tid ? getTrip(tid) : null;
  shield = {it, ll, tid, start:t && t.startDate >= todayStr() ? t.startDate : todayStr(), wx:null, err:null};
  proPanel("Weather Shield", "", false); shieldLoad();
}
async function shieldLoad(){
  const ref = shield; shield.wx = null; shield.err = null; shieldPaint();
  try{ const w = await wxFetch(shield.ll, shield.it.plan.map((_, i) => addDays(shield.start, i))); if(shield === ref){ shield.wx = w; shieldPaint(); } }
  catch(e){ if(shield === ref){ shield.err = true; shieldPaint(); } }
}
function shieldPaint(){
  const b = ppBody(); if(!b || !shield) return;
  const {it, wx} = shield, t = shield.tid ? getTrip(shield.tid) : null;
  const head = `<div class="sky-head shield" style="--img:url('${esc(it.image || "")}')"><div><small>${esc(it.region)}</small><h2>${esc(it.place)}</h2><p>Your days, matched to the weather. Outdoor plans go to the driest days; arrival and departure stay put.</p></div></div>
    <label class="pp-date"><span>Trip starts</span><input type="date" value="${shield.start}" onchange="if(this.value){shield.start=this.value;shieldLoad()}"></label>`;
  if(shield.err){ b.innerHTML = head + `<div class="pp-err">Couldn't reach the weather service. Check your connection and <button class="lnk" type="button" onclick="shieldLoad()">try again</button>.</div>`; return; }
  if(!wx){ b.innerHTML = head + `<div class="pp-load"><span class="spin"></span>Reading the sky over ${esc(it.place)}…</div>`; return; }
  const dates = it.plan.map((_, i) => addDays(shield.start, i)), risks = dates.map(d => wxRisk(wx[d])), plan = shieldPlan(it.plan, risks);
  const live = dates.every(d => wx[d] && wx[d].src === "live"), anyLive = dates.some(d => wx[d] && wx[d].src === "live");
  const moved = plan.order.some((di, pos) => di !== pos), gain = Math.round((plan.before - plan.after) * 100);
  const applied = t && Array.isArray(t.shieldOrder) && t.shieldOrder.join() === plan.order.join() && moved;
  const tmin = Math.min(...dates.map(d => wx[d] ? wx[d].tmin : 99)), tmax = Math.max(...dates.map(d => wx[d] ? wx[d].tmax : -99)), wet = risks.some(r => r >= .45);
  const pack = [tmin < 6 && "Thermals, gloves and a warm hat", tmin >= 6 && tmin < 14 && "A fleece or light jacket for the evenings", tmax > 33 && "Sunscreen, a cap and electrolytes", wet && "A rain jacket and a dry bag for your phone", risks.every(r => r < .2) && "Sunglasses; it looks dry all trip"].filter(Boolean);
  const dayRow = (pos, di, mark) => { const d = dates[pos], w = wx[d], [ic, lab] = wxIcon(w && w.code), p = it.plan[di], o = plan.out[di], r = risks[pos];
    return `<li class="${mark && di !== pos ? "moved" : ""}${o >= .5 && r >= .45 ? " wet" : ""}"><div class="sh-w"><i>${ic}</i><b>${w ? Math.round(w.tmax) + "°" : "—"}</b><small>${w ? Math.round(w.tmin) + "°" : ""}</small></div>
      <div class="sh-d"><small>${fmtDate(d)} · ${lab}${w ? ` · ${w.pop != null ? w.pop + "% rain chance" : w.rain.toFixed(1) + " mm rain"}` : ""}</small><b>Day ${pos + 1}: ${esc(p.title)}</b>
      <span class="sh-tag ${o >= .5 ? "out" : "in"}">${o >= .5 ? "Outdoor" : "Rain-friendly"}</span>${mark && di !== pos ? `<span class="sh-tag mv">Was day ${di + 1}</span>` : ""}</div></li>`; };
  const g = placeInfo(it), indoor = g ? g.see.filter(s => IN_RE.test(s)).slice(0, 2) : [];
  b.innerHTML = head + `<p class="sh-src ${live ? "live" : ""}">${live ? "● Live forecast from Open-Meteo" : anyLive ? "● Live forecast for the next 16 days, and last year's weather for the rest" : `Your dates are more than 16 days away, so this uses what the weather did on the same dates last year. The live forecast switches on 16 days before you go.`}</p>
    <div class="sh-score"><div><small>Outdoor time at rain risk</small><b>${Math.round(plan.before * 100)}%${moved ? ` <i>→</i> ${Math.round(plan.after * 100)}%` : ""}</b></div>
      <p>${moved ? `Shield found a better order that cuts rain exposure on your outdoor plans by ${gain} percentage points.` : plan.before < .2 ? "Your plan is already weather-proof. Enjoy it." : it.plan.length < 3 ? "This trip is too short to reshuffle, so here's how to stay dry." : "Your order is already about as dry as these dates allow, so here's how to stay dry."}</p></div>
    <h3 class="sub-h">${moved ? "Your weather-proof plan" : "Day by day"}</h3>
    <ol class="sh-list">${plan.order.map((di, pos) => dayRow(pos, di, moved)).join("")}</ol>
    ${moved ? (shield.tid ? `<div class="stack-btns">${applied ? `<p class="sh-ok">✓ Saved to your trip</p><button class="btn ghost" type="button" onclick="shieldApply(false)">Go back to the original order</button>` : `<button class="btn gold" type="button" onclick="shieldApply(true)">Use this order for my trip</button>`}</div>` : `<p class="note">Plan this trip to save the new order to it.</p>`) : ""}
    ${wet && indoor.length ? `<h3 class="sub-h">If it pours</h3><p class="gabout">Swap in ${indoor.map(esc).join(" or ")}, and keep ${esc(g.eat[0])} for a rainy lunch.</p>` : ""}
    <h3 class="sub-h">Pack for this forecast</h3><ul class="gtips">${pack.map(p => `<li>${p}</li>`).join("")}</ul>
    <p class="note">Weather data by Open-Meteo.com (CC BY 4.0).</p>`;
}
function shieldApply(on){
  const t = getTrip(shield.tid); if(!t) return;
  const dates = shield.it.plan.map((_, i) => addDays(shield.start, i)), plan = shieldPlan(shield.it.plan, dates.map(d => wxRisk(shield.wx[d])));
  if(on) t.shieldOrder = plan.order; else delete t.shieldOrder;
  saveTrip(t); toast(on ? "Saved. Your trip now follows the weather." : "Back to the original order"); shieldPaint();
  if(/\/decided$/.test(curPath())) keepScroll(render);
}

/* ============================================================
   3 · TRIP TRAILER
   ============================================================ */
const easeOut = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
const fmtSec = s => `0:${String(Math.floor(Math.max(0, s))).padStart(2, "0")}`;
function closeAC(ac){ try{ if(ac && ac.state !== "closed") ac.close().catch(() => {}); }catch(_){} }
function loadImg(src){ return new Promise(res => { if(!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
function kmBetween(a, b){ const r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r, x = Math.sin(dl / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(x))); }
function openTrailer(itId){
  const it = itinById(itId); if(!it) return;
  proPanel("Trip Trailer", `<div class="tr"><div class="tr-stage"><canvas id="trCv" width="720" height="1280" aria-label="Trailer preview"></canvas>
      <div class="tr-cover" id="trCover" style="--img:url('${esc(it.image || "")}')"><span class="tr-kick">A TOURLY original</span><b>${esc(it.place)}</b>
        <p>A ${Math.min(it.plan.length, 5) + 4}-scene vertical film with its own soundtrack, made right here in about 20 seconds.</p>
        <button class="btn gold" type="button" id="trGo">🎬 Roll camera</button><small>Sound on. Keep this screen open while it records.</small></div></div>
    <div class="tr-bar"><i id="trProg"></i></div><p class="tr-status" id="trStatus"></p><div class="tr-acts" id="trActs"></div></div>`, true);
  document.getElementById("trGo").onclick = () => trailerRun(it);
}
async function trailerRun(it){
  const cv = document.getElementById("trCv"); if(!cv) return;
  const c = cv.getContext("2d"), W = 720, H = 1280, status = document.getElementById("trStatus"), prog = document.getElementById("trProg");
  document.getElementById("trCover").hidden = true; document.getElementById("trActs").innerHTML = ""; status.textContent = "Loading your photos…";
  let ac = null; try{ ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); }catch(_){}   // created inside the tap so audio is allowed
  const img = await loadImg(it.image);
  try{ await Promise.race([Promise.all(['120px "Anton"', '800 40px "Plus Jakarta Sans"', '600 30px "Plus Jakarta Sans"'].map(f => document.fonts.load(f))), sleepMs(1500)]); }catch(_){}
  const g = placeInfo(it), prof = getProfile(currentUser().id) || {}, dest = proLL(it);
  const hc = prof.homeCity && Object.keys(CITY_COORDS).find(k => k.toLowerCase() === String(prof.homeCity).trim().toLowerCase());
  const home = hc && dest && kmBetween(CITY_COORDS[hc], dest) > 30 ? {name:hc, ll:CITY_COORDS[hc]} : null;
  const days = it.plan.slice(0, 5), scenes = [];
  if(dest) scenes.push({k:"map", d:3.2});
  scenes.push({k:"title", d:3.2}); days.forEach((d, i) => scenes.push({k:"day", i, d:2.8})); scenes.push({k:"stats", d:2.8}, {k:"outro", d:3.4});
  let acc = 0; scenes.forEach(s => { s.t0 = acc; acc += s.d; }); const total = acc;
  const o = {it, g, img, days, home, dest};
  let ad = null;
  if(ac){ try{ ad = ac.createMediaStreamDestination ? ac.createMediaStreamDestination() : null; trailerScore(ac, ad, total, scenes.slice(1).map(s => s.t0)); }catch(e){ console.error(e); } }
  let rec = null, chunks = [], mime = "";
  if(window.MediaRecorder && cv.captureStream){
    const stream = cv.captureStream(30); if(ad) ad.stream.getAudioTracks().forEach(t => stream.addTrack(t));
    mime = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find(m => { try{ return MediaRecorder.isTypeSupported(m); }catch(_){ return false; } }) || "";
    try{ rec = new MediaRecorder(stream, mime ? {mimeType:mime, videoBitsPerSecond:6e6} : {}); rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); }; rec.start(250); }catch(e){ rec = null; }
  }
  let alive = true, url = null;
  ppKill = () => { alive = false; try{ if(rec && rec.state !== "inactive") rec.stop(); }catch(_){} closeAC(ac); if(url) URL.revokeObjectURL(url); };
  const t0 = performance.now();
  const frame = now => {
    if(!alive) return;
    const t = Math.min(total, (now - t0) / 1000);
    drawTrailer(c, W, H, t, scenes, o);
    prog.style.width = (t / total * 100).toFixed(1) + "%";
    status.textContent = `${rec ? "● Recording" : "▶ Playing"} · ${fmtSec(t)} / ${fmtSec(total)}`;
    if(t < total) requestAnimationFrame(frame); else done();
  };
  requestAnimationFrame(frame);
  function done(){
    const acts = document.getElementById("trActs"), again = `<button class="btn ghost" type="button" onclick="trailerRun(itinById(${it.id}))">Play again</button>`;
    setTimeout(() => { closeAC(ac); }, 400);
    if(!rec){ status.textContent = "Your browser can't save video, but you just watched your trailer."; acts.innerHTML = again; return; }
    rec.onstop = () => {
      if(!alive) return;
      const type = (mime || "video/webm").split(";")[0], blob = new Blob(chunks, {type}), ext = type.includes("mp4") ? "mp4" : "webm";
      url = URL.createObjectURL(blob);
      const name = `TOURLY-${it.place.replace(/[^a-z0-9]+/gi, "-")}-trailer.${ext}`, file = window.File ? new File([blob], name, {type}) : null;
      const stage = document.querySelector(".tr-stage"); stage.innerHTML = `<video src="${url}" controls playsinline loop autoplay></video>`;
      status.textContent = `Your trailer is ready · ${(blob.size / 1048576).toFixed(1)} MB ${ext.toUpperCase()}`;
      const canShare = file && navigator.canShare && navigator.canShare({files:[file]});
      acts.innerHTML = `<a class="btn gold" href="${url}" download="${esc(name)}">Download</a>${canShare ? `<button class="btn ghost" type="button" id="trShare">Share</button>` : ""}<button class="btn ghost" type="button" onclick="openTrailer(${it.id})">Make another</button>`;
      if(canShare) document.getElementById("trShare").onclick = () => navigator.share({files:[file], title:`${it.place} · TOURLY`}).catch(() => {});
    };
    setTimeout(() => { try{ rec.stop(); }catch(_){} }, 150);
  }
}
function cover(c, img, W, H, zoom, fx, fy){
  if(!img){ const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#ff2f7a"); g.addColorStop(1, "#ff8a3d"); c.fillStyle = g; c.fillRect(0, 0, W, H); return; }
  const ir = img.width / img.height, cr = W / H; let sw, sh; if(ir > cr){ sh = img.height; sw = sh * cr; } else { sw = img.width; sh = sw / cr; }
  sw /= zoom; sh /= zoom; c.drawImage(img, (img.width - sw) * fx, (img.height - sh) * fy, sw, sh, 0, 0, W, H);
}
function shade(c, W, H, top, bot){ const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(0,0,0,${top})`); g.addColorStop(.45, "rgba(0,0,0,0.05)"); g.addColorStop(1, `rgba(0,0,0,${bot})`); c.fillStyle = g; c.fillRect(0, 0, W, H); }
function fitFont(c, txt, size, maxW, face){ c.font = `${size}px ${face}`; const w = c.measureText(txt).width; return w > maxW ? Math.floor(size * maxW / w) : size; }
function wrap(c, txt, maxW){ const out = []; let line = ""; for(const w of String(txt).split(" ")){ const t = line ? line + " " + w : w; if(c.measureText(t).width > maxW && line){ out.push(line); line = w; } else line = t; } if(line) out.push(line); return out; }
const ANTON = 'Anton, Impact, "Arial Narrow", sans-serif', JAK = '"Plus Jakarta Sans", -apple-system, "Segoe UI", sans-serif';
function drawTrailer(c, W, H, t, scenes, o){
  c.save(); c.globalAlpha = 1; c.fillStyle = "#07070c"; c.fillRect(0, 0, W, H);
  const s = scenes.find(x => t >= x.t0 && t < x.t0 + x.d) || scenes[scenes.length - 1], lt = Math.min(s.d, t - s.t0), p = lt / s.d;
  c.globalAlpha = Math.max(0, Math.min(1, lt / .35, (s.d - lt) / .3));
  c.textAlign = "center"; c.textBaseline = "alphabetic";
  TRAILER_SCENES[s.k](c, W, H, lt, p, s, o);
  c.restore();
  c.save(); c.globalAlpha = .9; c.fillStyle = "#fff"; c.font = `800 22px ${JAK}`; c.textAlign = "left"; c.fillText("TOURLY", 36, 62); c.restore();
}
const TRAILER_SCENES = {
  map(c, W, H, lt, p, s, o){
    const S = 19, X = lng => 72 + (lng - 67.5) * S, Y = lat => 190 + (37.5 - lat) * S;
    const rg = c.createRadialGradient(W / 2, H * .42, 40, W / 2, H * .42, 720); rg.addColorStop(0, "rgba(255,63,108,.28)"); rg.addColorStop(1, "rgba(7,7,12,0)"); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    Object.values(PLACES).forEach((g, i) => { const tw = .35 + .65 * Math.abs(Math.sin(lt * 2.2 + i * 1.7)); c.fillStyle = `rgba(255,255,255,${(.18 + .5 * tw) * Math.min(1, lt * 1.6)})`; c.beginPath(); c.arc(X(g.ll[1]), Y(g.ll[0]), g.pro ? 3.6 : 2.8, 0, 7); c.fill(); });
    const dx = X(o.dest[1]), dy = Y(o.dest[0]);
    if(o.home){
      const hx = X(o.home.ll[1]), hy = Y(o.home.ll[0]), mx = (hx + dx) / 2, my = Math.min(hy, dy) - 150, k = easeOut((lt - .4) / 1.6);
      c.strokeStyle = "#ffb03a"; c.lineWidth = 5; c.lineCap = "round"; c.shadowColor = "#ff8a3d"; c.shadowBlur = 18; c.beginPath();
      for(let q = 0; q <= k + 1e-6; q += .02){ const a = Math.min(q, k), x = (1 - a) ** 2 * hx + 2 * (1 - a) * a * mx + a * a * dx, y = (1 - a) ** 2 * hy + 2 * (1 - a) * a * my + a * a * dy; q ? c.lineTo(x, y) : c.moveTo(x, y); }
      c.stroke(); c.shadowBlur = 0; c.fillStyle = "#fff"; c.beginPath(); c.arc(hx, hy, 8, 0, 7); c.fill();
    }
    const ph = (lt * 1.1) % 1; c.strokeStyle = `rgba(255,63,108,${1 - ph})`; c.lineWidth = 4; c.beginPath(); c.arc(dx, dy, 12 + 34 * ph, 0, 7); c.stroke();
    c.fillStyle = "#ff3f6c"; c.beginPath(); c.arc(dx, dy, 10, 0, 7); c.fill();
    const k2 = easeOut((lt - .9) / .8); c.globalAlpha *= k2;
    c.fillStyle = "rgba(255,255,255,.8)"; c.font = `700 28px ${JAK}`; c.fillText(o.home ? `${o.home.name.toUpperCase()}  →  ${o.it.place.toUpperCase()}` : "NEXT STOP", W / 2, 1010);
    c.fillStyle = "#fff"; const big = o.home ? `${kmBetween(o.home.ll, o.dest).toLocaleString("en-IN")} KM` : o.it.place.toUpperCase();
    c.font = `${fitFont(c, big, 150, W - 90, ANTON)}px ${ANTON}`; c.fillText(big, W / 2, 1160 + (1 - k2) * 30);
  },
  title(c, W, H, lt, p, s, o){
    cover(c, o.img, W, H, 1.05 + .15 * p, .5, .5); shade(c, W, H, .25, .85);
    const k = easeOut(lt / .9), name = o.it.place.toUpperCase();
    c.globalAlpha *= Math.min(1, lt / .6); c.fillStyle = "rgba(255,255,255,.85)"; c.font = `700 24px ${JAK}`; c.fillText("T O U R L Y   P R E S E N T S", W / 2, H * .66);
    c.fillStyle = "#fff"; c.shadowColor = "rgba(0,0,0,.45)"; c.shadowBlur = 30;
    c.font = `${fitFont(c, name, 170, W - 70, ANTON)}px ${ANTON}`; c.fillText(name, W / 2, H * .79 + (1 - k) * 50); c.shadowBlur = 0;
    c.globalAlpha *= easeOut((lt - .6) / .7); c.font = `600 30px ${JAK}`; c.fillStyle = "rgba(255,255,255,.92)";
    c.fillText(`${o.it.region}  ·  ${o.it.days} ${o.it.days === 1 ? "day" : "days"}`, W / 2, H * .85);
  },
  day(c, W, H, lt, p, s, o){
    const F = [[.1, .9], [.9, .2], [.25, .75], [.75, .3], [.5, .95]][s.i % 5], d = o.days[s.i];
    cover(c, o.img, W, H, 1.3 + .12 * p, F[0] + (F[1] - F[0]) * p, .45); shade(c, W, H, .55, .9);
    c.textAlign = "left"; const k = easeOut(lt / .7);
    c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.95)"; c.font = `210px ${ANTON}`; c.strokeText(`DAY ${d.day}`, 46 - (1 - k) * 60, 340);
    c.fillStyle = "rgba(255,255,255,.14)"; c.fillText(`DAY ${d.day}`, 46 - (1 - k) * 60, 340);
    c.fillStyle = "#fff"; c.font = `800 54px ${JAK}`; const lines = wrap(c, d.title, W - 100);
    lines.slice(0, 2).forEach((l, i) => c.fillText(l, 50, 860 + i * 64));
    c.font = `600 32px ${JAK}`;
    d.stops.slice(0, 4).forEach((st, j) => { const a = easeOut((lt - .45 - j * .3) / .45); if(a <= 0) return; c.save(); c.globalAlpha *= a; c.fillStyle = "#ffb03a"; c.fillRect(50 - (1 - a) * 30, 960 + lines.length * 10 + j * 56 - 22, 16, 4); c.fillStyle = "#fff"; const txt = wrap(c, st, W - 140)[0]; c.fillText(txt, 80 - (1 - a) * 30, 960 + lines.length * 10 + j * 56 - 10); c.restore(); });
  },
  stats(c, W, H, lt, p, s, o){
    const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#ff2f7a"); g.addColorStop(.5, "#ff4f63"); g.addColorStop(1, "#ff8a3d"); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha *= .16; cover(c, o.img, W, H, 1.2, .5, .5); c.restore();
    const stops = o.it.plan.reduce((n, d) => n + d.stops.length, 0);
    const rows = [[`${o.it.days}`, o.it.days === 1 ? "DAY" : "DAYS"], [`₹${Math.round(o.it.costPerPerson * Math.min(1, easeOut(lt / 1.2))).toLocaleString("en-IN")}`, "PER PERSON · EXCL. TRAVEL & STAY"], [`${stops}`, "STOPS"]];
    if(o.g) rows.push([shortBest(o.g.best).toUpperCase(), "BEST TIME"]);
    rows.forEach((r, i) => { const a = easeOut((lt - i * .3) / .5); if(a <= 0) return; c.save(); c.globalAlpha *= a; const y = 330 + i * 250 + (1 - a) * 40;
      c.fillStyle = "#fff"; c.font = `${fitFont(c, r[0], 150, W - 100, ANTON)}px ${ANTON}`; c.fillText(r[0], W / 2, y); c.font = `800 28px ${JAK}`; c.fillStyle = "rgba(255,255,255,.85)"; c.fillText(r[1], W / 2, y + 52); c.restore(); });
  },
  outro(c, W, H, lt, p, s, o){
    c.save(); c.filter = "blur(14px) brightness(.45)"; cover(c, o.img, W, H, 1.25 + .05 * p, .5, .5); c.restore();
    c.fillStyle = "rgba(7,7,12,.35)"; c.fillRect(0, 0, W, H);
    const k = easeOut(lt / .8), g = c.createLinearGradient(W * .15, 0, W * .85, 0); g.addColorStop(0, "#ff2f7a"); g.addColorStop(.5, "#ff4f63"); g.addColorStop(1, "#ff8a3d");
    c.fillStyle = g; c.font = `190px ${ANTON}`; c.fillText("TOURLY", W / 2, H * .5 + (1 - k) * 40);
    c.globalAlpha *= easeOut((lt - .5) / .6); c.fillStyle = "#fff"; c.font = `800 30px ${JAK}`; c.fillText("S W I P E   R I G H T   O N   I N D I A", W / 2, H * .5 + 80);
    c.fillStyle = "#f9d77e"; c.font = `700 24px ${JAK}`; c.fillText(`👑 ${o.it.place} trailer · made with TOURLY Pro`, W / 2, H - 120);
  }
};
function trailerScore(ac, out, total, cuts){
  const master = ac.createGain(), t0 = ac.currentTime + .05; master.connect(ac.destination); if(out) master.connect(out);
  master.gain.setValueAtTime(0, t0); master.gain.linearRampToValueAtTime(.55, t0 + 1); master.gain.setValueAtTime(.55, t0 + total - 1.4); master.gain.linearRampToValueAtTime(0, t0 + total);
  const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.setValueAtTime(600, t0); lp.frequency.linearRampToValueAtTime(2200, t0 + total * .7); lp.connect(master);
  const chords = [[146.83, 220, 293.66, 369.99], [110, 164.81, 220, 277.18], [123.47, 185, 246.94, 293.66], [98, 146.83, 196, 246.94]], bar = 2.4;
  const kick = (t, v) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + .18); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .35); o.connect(g); g.connect(master); o.start(t); o.stop(t + .4); };
  for(let b = 0, t = t0; t < t0 + total; b++, t += bar){
    const ch = chords[b % 4];
    ch.forEach(f => [-5, 5].forEach(det => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sawtooth"; o.frequency.value = f; o.detune.value = det; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.03, t + .5); g.gain.linearRampToValueAtTime(0, t + bar + .4); o.connect(g); g.connect(lp); o.start(t); o.stop(t + bar + .5); }));
    for(let k = 0; k < 8; k++){ const tt = t + k * bar / 8, o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.value = ch[(k * 3) % 4] * 2; g.gain.setValueAtTime(.0001, tt); g.gain.exponentialRampToValueAtTime(.07, tt + .01); g.gain.exponentialRampToValueAtTime(.0001, tt + .26); o.connect(g); g.connect(master); o.start(tt); o.stop(tt + .3); }
    if(b > 0) for(let k = 0; k < 4; k++) kick(t + k * bar / 4, k % 2 ? .25 : .45);
  }
  cuts.forEach(c => { const t = t0 + c, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(30, t + 1.2); g.gain.setValueAtTime(.55, t); g.gain.exponentialRampToValueAtTime(.001, t + 1.4); o.connect(g); g.connect(master); o.start(t); o.stop(t + 1.5); });
}

/* ============================================================
   4 · ECHO LIVE (voice)
   ============================================================ */
let live = null;
function echoLive(){
  if(!currentUser()) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  proPanel("Echo Live", `<div class="lv">
    <button class="lv-orb" id="lvOrb" type="button" data-state="idle" onclick="liveTap()" aria-label="Talk to Echo"><i></i><i></i><i></i><span></span></button>
    <p class="lv-state" id="lvState" aria-live="polite">${SR ? "Tap the orb and ask anything" : "Ask anything below"}</p>
    <p class="lv-you" id="lvYou"></p><p class="lv-echo" id="lvEcho"></p>
    <div class="lv-try" id="lvTry">${["What should I pack for my trip?", "Is Goa worth it in July?", "Plan a lazy Sunday in Kochi"].map(q => `<button type="button" onclick="liveAsk(this.textContent)">${q}</button>`).join("")}</div>
    <form class="lv-type" onsubmit="event.preventDefault();liveAsk(this.q.value);this.q.value=''"><input name="q" placeholder="${SR ? "Or type here" : "Type a question; Echo answers out loud"}" autocomplete="off" aria-label="Ask Echo"><button type="submit" aria-label="Send">↑</button></form>
    ${SR ? "" : `<p class="lv-note">This browser can't listen, so type instead. Echo still talks back.</p>`}</div>`, true);
  live = {SR, rec:null, state:"idle", stream:null, an:null, ac:null, raf:0, lvl:0, pulse:0, busy:false, auto:false};
  ppKill = liveStop;
  try{ speechSynthesis.getVoices(); }catch(_){}
  liveLoop();
}
function liveLoop(){
  if(!live) return;
  let v = .04 + .03 * Math.sin(performance.now() / 600);
  if(live.state === "listening" && live.an){ const a = new Uint8Array(live.an.fftSize); live.an.getByteTimeDomainData(a); let m = 0; for(const x of a) m = Math.max(m, Math.abs(x - 128)); v = Math.min(1, m / 60); }
  else if(live.state === "listening") v = .2 + .1 * Math.sin(performance.now() / 180);
  else if(live.state === "speaking"){ v = .22 + .14 * Math.abs(Math.sin(performance.now() / 130)) + live.pulse; live.pulse *= .88; }
  else if(live.state === "thinking") v = .12 + .08 * Math.sin(performance.now() / 120);
  live.lvl += (v - live.lvl) * .22;
  const o = document.getElementById("lvOrb"); if(o) o.style.setProperty("--lvl", live.lvl.toFixed(3));
  live.raf = requestAnimationFrame(liveLoop);
}
function liveSet(state, text){ if(!live) return; live.state = state; const o = document.getElementById("lvOrb"), s = document.getElementById("lvState"); if(o) o.dataset.state = state; if(s) s.textContent = text; }
function liveTap(){
  if(!live) return;
  if(live.state === "speaking"){ speechSynthesis.cancel(); liveListen(); }
  else if(live.state === "listening"){ try{ live.rec && live.rec.stop(); }catch(_){} }
  else if(live.state === "idle") liveListen();
}
async function liveListen(){
  if(!live) return;
  if(!live.SR){ const i = document.querySelector(".lv-type input"); if(i) i.focus(); return; }
  live.auto = true;
  if(!live.stream && navigator.mediaDevices && navigator.mediaDevices.getUserMedia){
    try{ live.stream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true}}); live.ac = new (window.AudioContext || window.webkitAudioContext)(); const src = live.ac.createMediaStreamSource(live.stream); live.an = live.ac.createAnalyser(); live.an.fftSize = 512; src.connect(live.an); }
    catch(_){ /* level meter is optional; recognition asks for the mic itself */ }
    if(!live) return;
  }
  const r = new live.SR(); live.rec = r; r.lang = "en-IN"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let fin = "";
  r.onresult = e => { let tmp = ""; for(let i = e.resultIndex; i < e.results.length; i++){ const x = e.results[i]; if(x.isFinal) fin += x[0].transcript; else tmp += x[0].transcript; } const y = document.getElementById("lvYou"); if(y) y.textContent = (fin + " " + tmp).trim(); };
  r.onerror = e => { if(!live || live.rec !== r) return; live.rec = null; live.auto = false; liveSet("idle", e.error === "not-allowed" || e.error === "service-not-allowed" ? "The microphone is blocked. Allow it in your browser, or type below." : e.error === "no-speech" ? "I didn't catch that. Tap the orb to try again." : "Listening stopped. Tap the orb to try again."); };
  r.onend = () => { if(!live || live.rec !== r) return; live.rec = null; if(fin.trim()) liveAsk(fin.trim()); else if(live.state === "listening"){ live.auto = false; liveSet("idle", "Tap the orb and ask anything"); } };
  try{ r.start(); const y = document.getElementById("lvYou"); if(y) y.textContent = ""; liveSet("listening", "Listening…"); }catch(_){ liveSet("idle", "Tap the orb to talk"); }
}
async function liveAsk(text){
  text = String(text || "").trim(); if(!live || !text || live.busy) return;
  if(live.rec){ const r = live.rec; live.rec = null; try{ r.abort(); }catch(_){} }
  try{ speechSynthesis.cancel(); }catch(_){}
  live.busy = true; const tr = document.getElementById("lvTry"); if(tr) tr.remove();
  document.getElementById("lvYou").textContent = "“" + text + "”"; document.getElementById("lvEcho").textContent = "";
  liveSet("thinking", "Thinking…");
  const u = currentUser(), msgs = getChat(u.id); msgs.push({role:"user", content:text, ts:Date.now()}); saveChat(u.id, msgs);
  let reply;
  try{
    const s = echoState(); let ctx = msgs.slice(-12).map(m => ({role:m.role, content:m.content})); while(ctx.length && ctx[0].role !== "user") ctx.shift();
    try{ reply = await callEcho({mode:"chat", context:echoSystem(s) + "\n\nVOICE MODE: the traveller is talking to Echo out loud and the reply will be read aloud. Keep it to two to four short, warm, conversational sentences, with no lists, symbols or markdown.", messages:ctx}); if(!reply) throw new Error("empty"); }
    catch(e){ if(e instanceof TypeError) throw e; reply = echoRule(text, s); }
  }catch(e){ reply = "I can't reach the network right now. Check your connection and ask me again."; }
  const cur = getChat(u.id); cur.push({role:"assistant", content:reply, ts:Date.now()}); saveChat(u.id, cur);
  if(!live) return; live.busy = false; liveSpeak(reply);
}
function liveVoice(){
  const vs = speechSynthesis.getVoices();
  for(const re of [/Serena/i, /Samantha/i, /Google UK English Female/i, /Sonia/i, /Libby/i, /Kate/i, /Moira/i, /Karen/i, /Tessa/i, /Female/i]){ const v = vs.find(v => re.test(v.name) && /^en/i.test(v.lang)); if(v) return v; }
  return vs.find(v => /^en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
}
function liveSpeak(text){
  const box = document.getElementById("lvEcho"); if(!box) return;
  const parts = text.split(/(\s+)/); box.innerHTML = parts.map(w => /^\s+$/.test(w) ? w : `<span>${esc(w)}</span>`).join("");
  const spans = [...box.querySelectorAll("span")], lightTo = f => { const n = Math.round(f * spans.length); spans.forEach((s, i) => { if(i < n) s.classList.add("on"); }); };
  if(!window.speechSynthesis){ lightTo(1); liveSet("idle", "Ask another question"); return; }
  let say = text.replace(/\*\*/g, "").replace(/^\s*-\s+/gm, "").replace(/https?:\/\/\S+/g, "").replace(/₹\s?([\d,]+)/g, "$1 rupees").replace(/\s+/g, " ").trim();
  if(say.length > 700){ const cut = say.slice(0, 700).lastIndexOf(". "); say = say.slice(0, cut > 200 ? cut + 1 : 700); }
  const sents = say.match(/[^.!?]+[.!?]*\s*/g) || [say], v = liveVoice(); let off = 0;
  speechSynthesis.cancel(); liveSet("speaking", "Echo is speaking · tap to interrupt");
  sents.forEach((sn, i) => {
    const u = new SpeechSynthesisUtterance(sn), base = off; off += sn.length;
    if(v){ u.voice = v; u.lang = v.lang; } else u.lang = "en-GB"; u.rate = 1.02; u.pitch = 1.04;
    u.onstart = () => lightTo(base / say.length);
    u.onboundary = e => { if(live) live.pulse = .3; lightTo((base + (e.charIndex || 0)) / say.length); };
    if(i === sents.length - 1) u.onend = () => { lightTo(1); if(!live || live.state !== "speaking") return; liveSet("idle", live.SR ? "Tap the orb to reply" : "Ask another question"); if(live.SR && live.auto) setTimeout(() => { if(live && live.state === "idle") liveListen(); }, 350); };
    speechSynthesis.speak(u);
  });
}
function liveStop(){
  if(!live) return; const L = live; live = null;
  try{ L.rec && L.rec.abort(); }catch(_){} try{ speechSynthesis.cancel(); }catch(_){}
  cancelAnimationFrame(L.raf); if(L.stream) L.stream.getTracks().forEach(t => t.stop()); closeAC(L.ac);
  if(curPath() === "/app/echo") setTimeout(render, 0);
}

/* ============================================================
   5 · TRAVEL DNA
   ============================================================ */
const DNA_COL = {mountains:"#4a7bd1", beaches:"#16b3c6", heritage:"#e0913a", wild:"#3f9a5a", spiritual:"#a35bd6", cities:"#ff3f6c"};
const DNA_NAME = {mountains:["Summit Seeker", "thin air and big views"], beaches:["Tide Chaser", "salt air and slow days"], heritage:["Ruin Romantic", "old stone and old stories"], wild:["Wild Tracker", "places that are still wild"], spiritual:["Soul Wanderer", "quiet, sacred places"], cities:["Street-Food Sleuth", "city buzz and street food"]};
const INTEREST_THEME = {trekking:"mountains", "road trips":"mountains", photography:"mountains", beaches:"beaches", heritage:"heritage", wildlife:"wild", spiritual:"spiritual", food:"cities", nightlife:"cities", shopping:"cities"};
function dnaSwipes(){
  const out = {};
  for(const t of getTrips()){ const k = viewerKey(t); if(!k) continue; const m = t.swipes[k] || {}; for(const id in m) if(m[id] === "R" || m[id] === "L") out[id] = m[id]; }
  const r = proRec(); if(r && isObj(r.dna)) for(const id in r.dna) if(r.dna[id] === "R" || r.dna[id] === "L") out[id] = r.dna[id];
  return out;
}
function dnaCompute(){
  const sw = dnaSwipes(), prof = getProfile(currentUser().id) || {}, th = {}, tagW = {}, likes = []; let n = 0;
  THEMES.forEach(t => th[t.key] = 0);
  for(const id in sw){ const it = itinById(id); if(!it) continue; n++; const w = sw[id] === "R" ? 1 : -.45; th[itinTheme(it)] += w; it.tags.forEach(t => tagW[t] = (tagW[t] || 0) + w); if(w > 0) likes.push(it); }
  (prof.interests || []).forEach(i => { tagW[i] = (tagW[i] || 0) + .8; if(INTEREST_THEME[i]) th[INTEREST_THEME[i]] += .7; });
  if(prof.travelStyle) tagW[prof.travelStyle] = (tagW[prof.travelStyle] || 0) + 1;
  const vals = Object.values(th), mn = Math.min(...vals), mx = Math.max(...vals), norm = {};
  for(const k in th) norm[k] = mx > mn ? .14 + .86 * (th[k] - mn) / (mx - mn) : .5;
  const order = THEMES.map(t => t.key).sort((a, b) => norm[b] - norm[a]);
  const med = a => { if(!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const cost = med(likes.map(i => i.costPerPerson)), days = med(likes.map(i => i.days)), liked = new Set(likes.map(i => i.place));
  const cands = Object.entries(PLACES).map(([name, g]) => {
    const its = ITINERARIES.filter(i => i.place === name), it = its[0]; if(!it) return null;
    const tagS = Math.max(...its.map(i => i.tags.reduce((s, t) => s + (tagW[t] || 0), 0) / i.tags.length));
    const cs = cost ? 1 - Math.min(1, Math.abs(it.costPerPerson - cost) / Math.max(cost, 8000)) : .5;
    return {name, g, it, raw:norm[g.theme] * 2 + tagS * .5 + cs * .5 - (liked.has(name) ? .5 : 0) + (g.pro ? .06 : 0)};
  }).filter(Boolean).sort((a, b) => b.raw - a.raw);
  const r0 = cands[0].raw, rN = cands[cands.length - 1].raw, top = cands.slice(0, 5);
  top.forEach(c => c.pct = Math.round(72 + 26 * (c.raw - rN) / ((r0 - rN) || 1)));
  const adv = (tagW.adventurous || 0) - (tagW.relaxed || 0);
  return {n, norm, order, cost, days, top, adv};
}
function dnaRadar(norm, size){
  const cx = size / 2, cy = size / 2, R = size * .36, pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r]; };
  const ring = r => THEMES.map((_, i) => pt(i, r).map(v => v.toFixed(1)).join(",")).join(" ");
  const poly = THEMES.map((t, i) => pt(i, norm[t.key]).map(v => v.toFixed(1)).join(",")).join(" ");
  return `<svg class="dna-radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Travel DNA radar: ${THEMES.map(t => `${t.label} ${Math.round(norm[t.key] * 100)}`).join(", ")}">
    <defs><linearGradient id="dnaG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff2f7a" stop-opacity=".75"/><stop offset="1" stop-color="#ff8a3d" stop-opacity=".6"/></linearGradient></defs>
    ${[.25, .5, .75, 1].map(r => `<polygon points="${ring(r)}" fill="none" stroke="currentColor" stroke-opacity=".12"/>`).join("")}
    ${THEMES.map((_, i) => { const [x, y] = pt(i, 1); return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity=".12"/>`; }).join("")}
    <polygon class="dna-poly" points="${poly}" fill="url(#dnaG)" stroke="#ff3f6c" stroke-width="2.5" stroke-linejoin="round"/>
    ${THEMES.map((t, i) => { const [x, y] = pt(i, norm[t.key]); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${DNA_COL[t.key]}" stroke="#fff" stroke-width="2"/>`; }).join("")}
    ${THEMES.map((t, i) => { const [x, y] = pt(i, 1.24); return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="${size * .042}" font-weight="700" fill="currentColor">${t.emoji} ${Math.round(norm[t.key] * 100)}</text>`; }).join("")}
  </svg>`;
}
const dnaCode = D => D.order.map(k => k[0].toUpperCase() + Math.round(D.norm[k] * 99)).join("·");
function openDNA(){ proPanel("Travel DNA", dnaHtml(), false); }
function dnaHtml(updated){
  const D = dnaCompute(), [a, b] = D.order, title = DNA_NAME[a][0], sub = `with a soft spot for ${DNA_NAME[b][1]}`;
  const sumN = THEMES.reduce((s, t) => s + D.norm[t.key], 0);
  return `<section class="dna-hero"><span class="pro-kick">${updated ? "✨ DNA updated" : "Your travel DNA"}</span><h2>${title}</h2><p>${sub}</p>
      <div class="dna-strip" aria-hidden="true">${D.order.map(k => `<i style="flex:${D.norm[k] / sumN};background:${DNA_COL[k]}"></i>`).join("")}</div><code>${dnaCode(D)}</code></section>
    ${dnaRadar(D.norm, 320)}
    <div class="dna-facts"><div><b>${D.cost ? fmtINR(D.cost) : "—"}</b><span>Your price sweet spot per person, excl. travel & stay</span></div><div><b>${D.days ? D.days + (D.days === 1 ? " day" : " days") : "—"}</b><span>Your ideal trip length</span></div>
      <div><b>${D.adv > .5 ? "Thrill-seeker" : D.adv < -.5 ? "Slow traveller" : "Balanced"}</b><span>Adventure vs. calm</span></div><div><b>${D.n}</b><span>Swipes decoded</span></div></div>
    ${D.n < 8 ? `<p class="note">The more you swipe, the sharper this gets. ${D.n ? `${D.n} swipe${D.n === 1 ? "" : "s"} so far, plus your persona.` : "Right now it's built from your persona."}</p>` : ""}
    <button class="btn ghost block" type="button" onclick="dnaCalibrate()">Sharpen it · 10 quick swipes</button>
    <h3 class="sub-h">Your soulmate places</h3>
    <ol class="dna-mates">${D.top.map(c => `<li><button type="button" onclick="proPanelClose();location.hash='#/itinerary/${c.it.id}'">
      ${c.it.image ? `<img src="${esc(c.it.image)}" alt="" loading="lazy">` : `<i>${c.it.emoji}</i>`}<span><b>${esc(c.name)}${c.g.pro ? ` <span class="pro-pill">Hidden</span>` : ""}</b><small>${esc(c.g.region)} · for your love of ${esc(DNA_NAME[c.g.theme][1])}</small></span>
      <em class="dna-pct" style="--p:${c.pct}">${c.pct}%</em></button></li>`).join("")}</ol>
    <button class="btn gold block" type="button" onclick="dnaShare()">Share my DNA card</button>`;
}
let dnaCal = null;
function dnaCalibrate(){
  const sw = dnaSwipes(), by = {};
  ITINERARIES.forEach(i => { if(sw[i.id]) return; (by[itinTheme(i)] = by[itinTheme(i)] || []).push(i); });
  Object.values(by).forEach(a => a.sort(() => Math.random() - .5));
  const deck = []; for(let r = 0; deck.length < 10 && r < 20; r++) for(const t of THEMES){ const a = by[t.key]; if(a && a[r] && deck.length < 10) deck.push(a[r]); }
  if(!deck.length){ toast("You've swiped every place already!"); return; }
  dnaCal = {deck, i:0}; dnaCalPaint();
}
function dnaCalPaint(){
  const b = ppBody(); if(!b) return;
  const it = dnaCal && dnaCal.deck[dnaCal.i];
  if(!it){ dnaCal = null; b.innerHTML = dnaHtml(true); b.scrollTop = 0; return; }
  b.innerHTML = `<div class="dcal"><p class="dcal-n">${dnaCal.i + 1} of ${dnaCal.deck.length} · would you go?</p>
    <div class="dcal-card">${it.image ? `<img src="${esc(it.image)}" alt="">` : ""}<div><b>${esc(it.place)}</b><small>${esc(it.region)}</small><p>${esc(it.blurb)}</p></div></div>
    <div class="dcal-btns"><button class="nope" type="button" onclick="dnaVote('L')" aria-label="Nope">${SW_X}</button><button class="like" type="button" onclick="dnaVote('R')" aria-label="Like">${SW_HEART}</button></div>
    <button class="lnk" type="button" onclick="dnaCal=null;ppBody().innerHTML=dnaHtml(true)">Stop and show my DNA</button></div>`;
}
function dnaVote(dir){ const r = proRec(); if(!r) return; r.dna = isObj(r.dna) ? r.dna : {}; r.dna[dnaCal.deck[dnaCal.i].id] = dir; saveProRec(r); dnaCal.i++; dnaCalPaint(); }
async function dnaShare(){
  const D = dnaCompute(), W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d");
  try{ await Promise.race([Promise.all(['100px "Anton"', '800 40px "Plus Jakarta Sans"'].map(f => document.fonts.load(f))), sleepMs(1200)]); }catch(_){}
  const bg = c.createLinearGradient(0, 0, W, H); bg.addColorStop(0, "#14101f"); bg.addColorStop(1, "#2a1020"); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  const gl = c.createRadialGradient(W * .8, 160, 20, W * .8, 160, 700); gl.addColorStop(0, "rgba(255,63,108,.35)"); gl.addColorStop(1, "rgba(255,63,108,0)"); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  c.textAlign = "left"; c.fillStyle = "#f9d77e"; c.font = `800 30px ${JAK}`; c.fillText("MY TRAVEL DNA  ·  TOURLY PRO", 80, 120);
  c.fillStyle = "#fff"; c.font = `${fitFont(c, DNA_NAME[D.order[0]][0].toUpperCase(), 130, W - 160, ANTON)}px ${ANTON}`; c.fillText(DNA_NAME[D.order[0]][0].toUpperCase(), 80, 260);
  c.font = `600 36px ${JAK}`; c.fillStyle = "rgba(255,255,255,.8)"; c.fillText(`with a soft spot for ${DNA_NAME[D.order[1]][1]}`, 80, 320);
  const cx = W / 2, cy = 640, R = 220, pt = (i, r) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [cx + Math.cos(a) * R * r, cy + Math.sin(a) * R * r]; };
  c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2;
  [.25, .5, .75, 1].forEach(r => { c.beginPath(); THEMES.forEach((_, i) => { const [x, y] = pt(i, r); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.stroke(); });
  const pg = c.createLinearGradient(cx - R, cy - R, cx + R, cy + R); pg.addColorStop(0, "rgba(255,47,122,.8)"); pg.addColorStop(1, "rgba(255,138,61,.7)");
  c.beginPath(); THEMES.forEach((t, i) => { const [x, y] = pt(i, D.norm[t.key]); i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.closePath(); c.fillStyle = pg; c.fill(); c.strokeStyle = "#ff3f6c"; c.lineWidth = 5; c.stroke();
  c.textAlign = "center"; c.fillStyle = "#fff"; c.font = `700 30px ${JAK}`;
  THEMES.forEach((t, i) => { const [x, y] = pt(i, 1.3); c.fillText(`${t.emoji} ${Math.round(D.norm[t.key] * 100)}`, x, y + 10); });
  const sumN = THEMES.reduce((s, t) => s + D.norm[t.key], 0); let x0 = 80;
  D.order.forEach(k => { const w = (W - 160) * D.norm[k] / sumN; c.fillStyle = DNA_COL[k]; c.fillRect(x0, 960, w - 4, 22); x0 += w; });
  c.textAlign = "left"; c.fillStyle = "rgba(255,255,255,.75)"; c.font = `700 28px ${JAK}`; c.fillText(dnaCode(D), 80, 1030);
  c.fillStyle = "#fff"; c.font = `800 32px ${JAK}`; c.fillText("Soulmate places", 80, 1110);
  c.font = `600 32px ${JAK}`; D.top.slice(0, 3).forEach((m, i) => { c.fillStyle = "#f9d77e"; c.fillText(`${m.pct}%`, 80, 1165 + i * 50); c.fillStyle = "#fff"; c.fillText(m.name, 190, 1165 + i * 50); });
  const blob = await new Promise(r => cv.toBlob(r, "image/png")); if(!blob) return;
  const file = window.File ? new File([blob], "my-travel-dna.png", {type:"image/png"}) : null;
  if(file && navigator.canShare && navigator.canShare({files:[file]})){ try{ await navigator.share({files:[file], title:"My Travel DNA · TOURLY"}); return; }catch(e){ if(e && e.name === "AbortError") return; } }
  const a = document.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = "my-travel-dna.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  toast("Saved your DNA card");
}
