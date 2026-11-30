/* TOURLY STUDIO — motion and small behaviours for the in-app design (studio.css).
   Everything here is progressive: without it the app still works, just stiller. */
(function(){
  const RM = matchMedia("(prefers-reduced-motion: reduce)");

  /* images fade in once decoded */
  document.addEventListener("load", e => { if(e.target.tagName === "IMG") e.target.classList.add("ld"); }, true);
  const markLoaded = root => root.querySelectorAll("img").forEach(i => { if(i.complete && i.naturalWidth) i.classList.add("ld"); });

  /* scroll reveals */
  let io = null;
  function reveals(root){
    if(io) io.disconnect();
    if(RM.matches || !("IntersectionObserver" in window)) return;
    io = new IntersectionObserver(es => es.forEach(e => { if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target); } }), {rootMargin:"0px 0px -8% 0px", threshold:.06});
    const add = (sel, cls, stagger) => root.querySelectorAll(sel).forEach((el, i) => {
      el.classList.add(...cls.split(" "));
      if(stagger) el.style.setProperty("--rd", Math.min(i % 6, 5) * stagger + "ms");
      io.observe(el);
    });
    add(".st-deck>*, .st-head, .trips .trip-row, .ib .sub-h, .ib .blurb, .gabout, .gsee li, .plan>li, .gk, .gtips li, .tiles>div, .rank-row, .like-row", "rv", 0);
    root.querySelectorAll(".hscroll").forEach(row => row.querySelectorAll(".card").forEach((c, i) => {
      c.classList.add("rv", "rv-clip"); c.style.setProperty("--rd", Math.min(i, 5) * 80 + "ms"); io.observe(c);
    }));
    const f = root.querySelector(".st-feature"); if(f) io.observe(f);   // its photo settles from 108% to 100%
  }

  /* itinerary: header turns solid after the hero, hero drifts slower than the page */
  let ticking = false;
  function onScroll(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const it = document.querySelector(".st-itin");
      if(it){
        const hero = it.querySelector(".ihero"), y = window.scrollY, h = hero ? hero.offsetHeight : 400;
        it.classList.toggle("scrolled", y > h - 90);
        const img = hero && hero.querySelector("img");
        if(img && !RM.matches && y < h) img.style.transform = `translate3d(0,${(y * .28).toFixed(1)}px,0) scale(1.06)`;
      }
      const chaps = document.querySelector(".st-chaps");
      if(chaps){
        let on = null;
        document.querySelectorAll(".trow[id]").forEach(r => { if(!r.hidden && r.getBoundingClientRect().top < 240) on = r.id; });
        chaps.querySelectorAll("button").forEach(b => {
          const was = b.classList.contains("on"), now = b.dataset.to === on;
          if(was !== now){ b.classList.toggle("on", now); if(now) b.scrollIntoView({block:"nearest", inline:"nearest", behavior:"smooth"}); }
        });
      }
    });
  }
  window.addEventListener("scroll", onScroll, {passive:true});

  /* called by render() after every paint */
  window.studioAfter = function(){
    const root = document.getElementById("root"); if(!root) return;
    markLoaded(root);
    const tb = root.querySelector(".topbar"); if(tb) document.body.style.setProperty("--hdr", tb.offsetHeight + "px");
    reveals(root);
    onScroll();
  };

  /* open a guide from a card: the photo flies into the hero (View Transitions) */
  window.openItin = function(el, id){
    if(document.startViewTransition && !RM.matches){
      document.querySelectorAll("[style*='view-transition-name']").forEach(n => n.style.viewTransitionName = "");
      const img = el && el.querySelector("img.ld, img");
      if(img) img.style.viewTransitionName = "st-hero";
    }
    location.hash = "#/itinerary/" + id;
  };

  /* horizontal rows: arrow buttons */
  window.rowScroll = function(btn, dir){
    const row = btn.closest(".trow")?.querySelector(".hscroll"); if(!row) return;
    row.scrollBy({left:dir * row.clientWidth * .8, behavior:RM.matches ? "auto" : "smooth"});
  };

  /* chapter index */
  window.toChapter = function(id){
    const el = document.getElementById(id); if(!el) return;
    window.scrollTo({top:el.getBoundingClientRect().top + window.scrollY - 140, behavior:RM.matches ? "auto" : "smooth"});
  };

  /* "/" focuses the search on Discover */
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
