/* TOURLY — interaction layer for the in-app design (studio.css).
   Kept deliberately small: nothing here runs on scroll except one passive, rAF-throttled
   check, so scrolling stays on the compositor and never stutters. */
(function(){
  const RM = matchMedia("(prefers-reduced-motion: reduce)");

  /* photos fade in once decoded (no layout shift: every image box has a fixed aspect ratio) */
  document.addEventListener("load", e => { if(e.target.tagName === "IMG") e.target.classList.add("ld"); }, true);
  const markLoaded = root => root.querySelectorAll("img").forEach(i => { if(i.complete && i.naturalWidth) i.classList.add("ld"); });

  /* the masthead gets a hairline once the page has moved */
  let ticking = false;
  window.addEventListener("scroll", () => {
    if(ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; document.body.classList.toggle("scrolled", window.scrollY > 4); });
  }, {passive:true});

  /* Google Maps embeds load when they come near the viewport (keeps guides light) */
  let mapIO = null;
  function lazyMaps(root){
    if(mapIO) mapIO.disconnect();
    const boxes = root.querySelectorAll(".gmap[data-src]"); if(!boxes.length) return;
    if(!("IntersectionObserver" in window)){ boxes.forEach(b => window.gmapOpen && gmapOpen(b)); return; }
    mapIO = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ mapIO.unobserve(e.target); window.gmapOpen && gmapOpen(e.target); } }), {rootMargin:"400px 0px"});
    boxes.forEach(b => mapIO.observe(b));
  }

  /* ---------- the hero deck on Discover: real cards you can swipe ---------- */
  let stackTimer = null;
  function initStack(){
    clearInterval(stackTimer);
    const st = document.getElementById("dxStack"); if(!st) return;
    const cards = () => [...st.querySelectorAll(".dk")];
    const lay = () => cards().forEach((c, i) => { c.dataset.k = i; c.style.transform = ""; });
    lay();
    const cycle = dir => {
      const top = cards()[0]; if(!top) return;
      top.classList.add("out"); top.style.transform = `translate3d(${dir * 130}%,-4%,0) rotate(${dir * 14}deg)`;
      setTimeout(() => { top.classList.remove("out"); top.style.transform = ""; st.appendChild(top); lay(); }, 420);
      st.querySelector(".dk-hint")?.remove();
    };
    if(!RM.matches) stackTimer = setInterval(() => { if(!document.hidden && !st.matches(":hover") && document.body.contains(st)) cycle(1); else if(!document.body.contains(st)) clearInterval(stackTimer); }, 4200);

    let sx = 0, sy = 0, dx = 0, drag = null, moved = false;
    st.addEventListener("pointerdown", e => {
      const top = cards()[0]; if(!top || !top.contains(e.target)) return;
      drag = top; sx = e.clientX; sy = e.clientY; dx = 0; moved = false;
      top.setPointerCapture(e.pointerId); top.classList.add("drag");
    });
    st.addEventListener("pointermove", e => {
      if(!drag) return; dx = e.clientX - sx; const dy = (e.clientY - sy) * .2;
      if(Math.abs(dx) > 4) moved = true;
      drag.style.transform = `translate3d(${dx}px,${dy}px,0) rotate(${dx / 18}deg)`;
      st.dataset.dir = dx > 40 ? "yes" : dx < -40 ? "no" : "";
    });
    const end = () => {
      if(!drag) return; const c = drag; drag = null; c.classList.remove("drag"); st.dataset.dir = "";
      if(dx > 110){ c.classList.add("out"); c.style.transform = "translate3d(140%,-4%,0) rotate(18deg)"; setTimeout(() => { if(window.freshPlan) freshPlan(); location.hash = "#/plan"; }, 260); return; }
      if(dx < -110){ cycle(-1); return; }
      c.style.transform = "";
      if(!moved && window.openItin) openItin(c, Number(c.dataset.id));
    };
    st.addEventListener("pointerup", end); st.addEventListener("pointercancel", end);
  }

  /* called by render() after every paint */
  window.studioAfter = function(){
    const root = document.getElementById("root"); if(!root) return;
    markLoaded(root);
    const tb = root.querySelector(".topbar, .plan-top"); if(tb) document.body.style.setProperty("--hdr", tb.offsetHeight + "px");
    lazyMaps(root);
    initStack();
    if(document.getElementById("dxGrid") && typeof applyHome === "function" && (dxFilter !== "all" || dxQuery)) applyHome(false);
    document.body.classList.toggle("scrolled", window.scrollY > 4);
  };

  /* open a guide from a card: the photo carries over into the guide (View Transitions) */
  window.openItin = function(el, id){
    if(document.startViewTransition && !RM.matches){
      document.querySelectorAll("[style*='view-transition-name']").forEach(n => n.style.viewTransitionName = "");
      const img = el && el.querySelector("img");
      if(img) img.style.viewTransitionName = "tx-photo";
    }
    location.hash = "#/itinerary/" + id;
  };

  /* "/" focuses search on Discover */
  document.addEventListener("keydown", e => {
    if(e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "")){
      const s = document.getElementById("dSearch"); if(s){ e.preventDefault(); s.focus(); }
    }
  });

  /* page transitions, wrapped around the app's render() */
  window.studioTransition = function(run, path, lastPath){
    if(!document.startViewTransition || RM.matches || lastPath === null || path === lastPath || !document.body.classList.contains("in-app")){ run(); return; }
    try{ document.startViewTransition(run); }catch(_){ run(); }
  };
})();
