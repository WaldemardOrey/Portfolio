(() => {
  const D = window.PORTFOLIO;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* photo et chiffres */
  $("#me").src = D.me;
  const nTP = D.semesters.reduce((a, s) => a + s.groups.reduce((b, g) => b + g.items.length, 0), 0);
  $("#stats").innerHTML = `<li><b>${nTP}</b><span>TP et projets</span></li><li><b>${D.semesters.filter((s) => s.groups.length).length}</b><span>semestres</span></li><li><b>+ de 700 h</b><span>de TP</span></li>`;

  /* menu mobile */
  const nav = $("#nav"), burger = $("#burger");
  burger.addEventListener("click", () => { const o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
  document.querySelectorAll(".links a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

  /* onglets */
  const tabs = $("#tabs"), panel = $("#sem");
  tabs.innerHTML = D.semesters.map((s, i) => {
    const n = s.groups.reduce((b, g) => b + g.items.length, 0);
    return `<button class="tab" role="tab" data-i="${i}" aria-selected="false">${s.title.replace("Semestre ", "S")}<small>${n ? n + " TP" : "à venir"}</small></button>`;
  }).join("");

  function tpHTML(it) {
    const gal = it.images.length ? `<div class="gallery">${it.images.map((src) => `<button type="button" data-src="${src}"><img loading="lazy" src="${src}" alt="${esc(it.title)}"></button>`).join("")}</div>` : "";
    return `<details class="acc acc-tp" data-q="${esc(it.title.toLowerCase())}"><summary><span>${esc(it.title)}</span>${it.draft ? '<span class="draft">brouillon</span>' : ""}</summary><div class="acc-body">${gal}<div class="tp-txt">${it.html}</div></div></details>`;
  }
  function render(i) {
    const s = D.semesters[i];
    tabs.querySelectorAll(".tab").forEach((t) => t.setAttribute("aria-selected", t.dataset.i == i));
    const n = s.groups.reduce((b, g) => b + g.items.length, 0);
    let body;
    if (!s.groups.length) body = `<div class="empty-sem">${esc(s.intro)}</div>`;
    else body = `<div class="tools"><input class="search" type="search" placeholder="Chercher un TP dans le ${esc(s.title.toLowerCase())}…" aria-label="Chercher un TP"><button class="linkbtn" data-all>Tout ouvrir</button></div>
      <div class="acc-list">${s.groups.map((g, gi) => `<details class="acc acc-main"${gi === 0 ? " open" : ""}><summary><span>${esc(g.name || "Travaux pratiques")}</span><span class="badge">${g.items.length}</span></summary><div class="acc-body">${g.items.map(tpHTML).join("")}</div></details>`).join("")}</div>`;
    panel.innerHTML = `<div class="sem-head"><div><h3>${esc(s.title)}<span>${esc(s.subtitle)}</span></h3>${s.groups.length ? `<p>${esc(s.intro)}</p>` : ""}</div>${n ? `<span class="sem-count">${n} TP</span>` : ""}</div>${body}`;
    const q = panel.querySelector(".search");
    if (q) q.addEventListener("input", () => {
      const v = q.value.trim().toLowerCase();
      panel.querySelectorAll(".acc-main").forEach((g) => {
        let hit = 0;
        g.querySelectorAll(".acc-tp").forEach((t) => { const ok = !v || t.dataset.q.includes(v) || t.textContent.toLowerCase().includes(v); t.style.display = ok ? "" : "none"; hit += ok; });
        g.style.display = hit ? "" : "none"; if (v && hit) g.open = true;
      });
    });
    const all = panel.querySelector("[data-all]");
    if (all) all.addEventListener("click", () => { const open = all.textContent === "Tout ouvrir"; panel.querySelectorAll("details").forEach((d) => (d.open = open)); all.textContent = open ? "Tout fermer" : "Tout ouvrir"; });
    history.replaceState(null, "", "#" + s.id);
  }
  tabs.addEventListener("click", (e) => { const t = e.target.closest(".tab"); if (t) { render(+t.dataset.i); guideSay(`Le ${D.semesters[t.dataset.i].title.toLowerCase()}, ${D.semesters[t.dataset.i].subtitle.toLowerCase()}.`, "oculos", "luva_polegar"); } });
  const start = Math.max(0, D.semesters.findIndex((s) => "#" + s.id === location.hash));
  render(start === -1 ? 2 : start);

  /* recherche générale dans tous les semestres */
  const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const INDEX = [];
  D.semesters.forEach((s, si) => s.groups.forEach((g, gi) => g.items.forEach((it, ii) => {
    const txt = it.html.replace(/<[^>]+>/g, " ");
    INDEX.push({ si, gi, ii, s: s.title.replace("Semestre ", "S"), g: g.name || "Travaux pratiques", t: it.title, title: norm(it.title + " " + (g.name || "")), body: norm(txt) });
  })));
  const gq = $("#gq"), gres = $("#gres");
  $("#gtags").innerHTML = ["Distillation", "Réacteur", "HPLC", "Régulation", "Cristallisation", "ProSim", "Émulsion", "LabVIEW"].map((k) => `<button type="button">${k}</button>`).join("");
  $("#gtags").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { gq.value = b.textContent; gq.dispatchEvent(new Event("input")); gq.focus(); } });
  gq.addEventListener("input", () => {
    const words = norm(gq.value.trim()).split(/\s+/).filter(Boolean);
    if (!words.length) { gres.innerHTML = ""; return; }
    const hits = INDEX.map((r) => {
      let sc = 0;
      for (const w of words) { if (r.title.includes(w)) sc += 3; else if (r.body.includes(w)) sc += 1; else return null; }
      return [sc, r];
    }).filter(Boolean).sort((a, b) => b[0] - a[0] || a[1].si - b[1].si).slice(0, 12);
    gres.innerHTML = hits.length ? hits.map(([, r]) => `<li><button type="button" data-k="${r.si},${r.gi},${r.ii}"><span class="s">${r.s}</span><span>${esc(r.t)}</span><span class="g">${esc(r.g)}</span></button></li>`).join("")
      : `<li class="none">Aucun TP trouvé pour « ${esc(gq.value.trim())} ».</li>`;
  });
  function openTP(si, gi, ii) {
    render(si);
    const grp = panel.querySelectorAll(".acc-main")[gi]; grp.open = true;
    const tp = grp.querySelectorAll(".acc-tp")[ii]; tp.open = true;
    tp.classList.add("flash"); setTimeout(() => tp.classList.remove("flash"), 2000);
    tp.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  gres.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]"); if (!b) return;
    gres.innerHTML = "";
    openTP(...b.dataset.k.split(",").map(Number));
  });

  /* galerie 3D : un cylindre d'images autour du visiteur */
  const GAL = [];
  D.semesters.forEach((s, si) => s.groups.forEach((g, gi) => g.items.forEach((it, ii) => it.images.forEach((src) => GAL.push({ src, si, gi, ii, s: s.title.replace("Semestre ", "S"), t: it.title })))));
  const g3 = $("#g3d"), cyl = $("#g3dC"), stage = $("#g3dS"), cap = $("#g3dCap"), gf = $("#g3dF");
  let gItems = [], tiles = [], gN = 0, gR = 0, gP = 0, rowH = 0, rows = 0, rot = 0, vel = 0, panY = 0, maxY = 0, raf = 0, lastMove = 0, filt = "all";
  const semsWithImg = [...new Set(GAL.map((x) => x.s))];
  gf.innerHTML = [["all", `Tout · ${GAL.length}`], ...semsWithImg.map((s) => [s, `${s} · ${GAL.filter((x) => x.s === s).length}`])]
    .map(([k, l]) => `<button type="button" data-f="${k}" aria-pressed="${k === filt}">${l}</button>`).join("");
  gf.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; filt = b.dataset.f; gf.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); rot = 0; panY = 0; gBuild(); });
  function gBuild() {
    gItems = filt === "all" ? GAL : GAL.filter((x) => x.s === filt);
    const W = Math.round(Math.min(210, Math.max(110, innerWidth * 0.22))), H = Math.round(W * 0.72);
    rows = Math.max(1, Math.ceil(gItems.length / 24));
    gN = Math.max(12, Math.ceil(gItems.length / rows));
    gR = Math.round(((W + 18) * gN) / (2 * Math.PI));
    gP = Math.round(gR * 0.7);
    stage.style.perspective = gP + "px";
    rowH = H + 20;
    const stH = stage.clientHeight || innerHeight * 0.7;
    maxY = Math.max(0, (rows * rowH - stH / ((gP / gR) * 1.05)) / 2 + 30);
    cyl.innerHTML = gItems.map((x, i) => {
      const c = i % gN, r = Math.floor(i / gN), a = (c * 360) / gN, y = (r - (rows - 1) / 2) * rowH;
      return `<button class="g3d-t" type="button" data-i="${i}" style="width:${W}px;height:${H}px;margin:${-H / 2}px 0 0 ${-W / 2}px;transform:translateY(${y}px) rotateY(${a}deg) translateZ(${-gR}px)"><img alt="" data-src="${x.src}"><span>${x.s} · ${esc(x.t)}</span></button>`;
    }).join("");
    tiles = [...cyl.children].map((el, i) => ({ el, a: ((i % gN) * 360) / gN, y: (Math.floor(i / gN) - (rows - 1) / 2) * rowH, img: el.firstChild, vis: null }));
    gFrame();
  }
  function gFrame() {
    panY = Math.max(-maxY, Math.min(maxY, panY));
    cyl.style.transform = `translateZ(${gP}px) translateY(${panY}px) rotateY(${rot}deg)`;
    let best = null, bd = 1e9;
    for (const t of tiles) {
      const rel = ((((t.a + rot) % 360) + 540) % 360) - 180;
      const on = Math.abs(rel) < 64;
      if (on !== t.vis) { t.vis = on; t.el.style.visibility = on ? "" : "hidden"; if (on && !t.img.src) t.img.src = t.img.dataset.src; }
      if (on) { const d = Math.abs(rel) * 4 + Math.abs(t.y + panY); if (d < bd) { bd = d; best = t; } }
    }
    if (best) { const x = gItems[+best.el.dataset.i]; cap.innerHTML = `<small>${x.s}</small>${esc(x.t)}`; }
  }
  function gLoop() {
    if (Math.abs(vel) > 0.01) { rot += vel; vel *= 0.94; gFrame(); }
    else if (performance.now() - lastMove > 2500) { rot -= 0.04; gFrame(); }
    raf = requestAnimationFrame(gLoop);
  }
  function gOpen() { g3.hidden = false; document.body.style.overflow = "hidden"; gBuild(); lastMove = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(gLoop); $("#g3dX").focus(); }
  function gClose() { g3.hidden = true; document.body.style.overflow = ""; cancelAnimationFrame(raf); }
  $("#openGal").addEventListener("click", gOpen);
  $("#g3dX").addEventListener("click", gClose);
  let gd = null;
  const degPerPx = () => 57.3 / gP;
  stage.addEventListener("pointerdown", (e) => { gd = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0 }; vel = 0; stage.setPointerCapture(e.pointerId); stage.classList.add("drag"); });
  stage.addEventListener("pointermove", (e) => {
    if (!gd) return;
    const dx = e.clientX - gd.lx, dy = e.clientY - gd.ly; gd.lx = e.clientX; gd.ly = e.clientY;
    gd.moved = Math.max(gd.moved, Math.hypot(e.clientX - gd.x, e.clientY - gd.y));
    rot += dx * degPerPx(); vel = dx * degPerPx(); panY += dy * 1.1; lastMove = performance.now(); gFrame();
  });
  stage.addEventListener("pointerup", (e) => {
    if (!gd) return; stage.classList.remove("drag");
    if (gd.moved < 6) {
      vel = 0;
      // le test de clic du navigateur ne marche pas bien dans le cylindre, on cherche la tuile à la main
      let hit = null, hd = 1e9;
      for (const t of tiles) {
        if (!t.vis) continue;
        const b = t.el.getBoundingClientRect();
        if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) continue;
        const d = Math.abs(((((t.a + rot) % 360) + 540) % 360) - 180);
        if (d < hd) { hd = d; hit = t; }
      }
      if (hit) { const x = gItems[+hit.el.dataset.i]; gClose(); openTP(x.si, x.gi, x.ii); }
    }
    gd = null; lastMove = performance.now();
  });
  stage.addEventListener("pointercancel", () => { gd = null; stage.classList.remove("drag"); });
  stage.addEventListener("wheel", (e) => { e.preventDefault(); if (e.shiftKey || !maxY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) rot -= (e.deltaX || e.deltaY) * 0.06; else panY -= e.deltaY * 0.8; lastMove = performance.now(); gFrame(); }, { passive: false });
  stage.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("g3d-t")) { const x = gItems[+e.target.dataset.i]; gClose(); openTP(x.si, x.gi, x.ii); } });
  addEventListener("keydown", (e) => {
    if (g3.hidden) return;
    if (e.key === "Escape") gClose();
    if (e.key === "ArrowLeft") { vel = 1.2; lastMove = performance.now(); }
    if (e.key === "ArrowRight") { vel = -1.2; lastMove = performance.now(); }
  });
  addEventListener("resize", () => { if (!g3.hidden) gBuild(); });

  /* lightbox */
  const lb = $("#lightbox");
  document.querySelectorAll("[data-xp]").forEach((g) => {
    const imgs = (D.xp && D.xp[g.dataset.xp]) || [];
    g.innerHTML = imgs.map((src) => `<button type="button" data-src="${src}"><img loading="lazy" src="${src}" alt=""></button>`).join("");
    g.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { lb.querySelector("img").src = b.dataset.src; lb.hidden = false; } });
  });
  panel.addEventListener("click", (e) => { const b = e.target.closest(".gallery button"); if (b) { lb.querySelector("img").src = b.dataset.src; lb.hidden = false; } });
  lb.addEventListener("click", () => (lb.hidden = true));
  addEventListener("keydown", (e) => { if (e.key === "Escape") lb.hidden = true; });

  /* lien actif */
  const secs = ["sobre", "tps", "xp", "contato"].map((id) => document.getElementById(id));
  const navLinks = [...document.querySelectorAll(".links a")];
  const io = new IntersectionObserver((es) => es.forEach((en) => {
    if (!en.isIntersecting) return;
    navLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id));
    const g = GUIDE[en.target.id]; if (g) guideSay(...g);
  }), { rootMargin: "-45% 0px -50% 0px" });
  secs.concat(document.getElementById("inicio")).forEach((s) => io.observe(s));

  /* apparition douce */
  document.querySelectorAll(".block h2, .about, .cards2, .domains, .contacts, #xp .acc-list").forEach((el) => el.classList.add("reveal"));
  const rv = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); rv.unobserve(en.target); } }), { threshold: 0, rootMargin: "0px 0px -8% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => rv.observe(el));

  /* le guide */
  const GUIDE = {
    inicio: ["Salut ! Tous mes TP sont ici, du S1 au S5.", "capelo", "aponta"],
    sobre: ["Un peu sur moi avant les manips.", "a_rir", "polegar"],
    tps: ["Cherche un mot-clé ou choisis un semestre.", "oculos", "luva_erlenmeyer"],
    xp: ["Mes expériences hors de l'IUT.", "oculos_bata", "luva_polegar"],
    contato: ["Une question ? Écris-moi.", "feliz", "luva_aponta"],
  };
  const HAND = { aponta: ["mao_aponta_pb", false], polegar: ["mao_polegar_pb", true], palma: ["mao_palma_pb", true], pare: ["mao_pare_pb", true],
    luva_aponta: ["mao_luva_aponta", false], luva_polegar: ["mao_luva_polegar", true], luva_erlenmeyer: ["mao_luva_erlenmeyer", false] };
  const face = $("#face"), hand = $("#hand"), bubble = $("#bubble"), guide = $("#guide");
  ["feliz", "a_rir", "a_pensar", "surpreso", "desconfiado", "triste", "capelo", "oculos", "oculos_bata"].forEach((n) => (new Image().src = `assets/perso/rosto_${n}.webp`));
  Object.values(HAND).forEach(([s]) => (new Image().src = `assets/perso/${s}.webp`));
  let last = "", timer;
  function guideSay(text, f, h) {
    if (text === last) return; last = text;
    face.src = `assets/perso/rosto_${f}.webp`;
    const [src, vert] = HAND[h] || HAND.aponta;
    hand.src = `assets/perso/${src}.webp`; hand.classList.toggle("vert", vert);
    bubble.classList.remove("on"); clearTimeout(timer);
    setTimeout(() => { bubble.textContent = text; bubble.classList.add("on"); }, 120);
    timer = setTimeout(() => bubble.classList.remove("on"), 5200);
  }
  addEventListener("pointermove", (e) => face.style.setProperty("--tilt", ((e.clientX / innerWidth - 0.5) * 6).toFixed(1) + "deg"));
  // cacher le guide quand une photo est ouverte ou en bas de page
  new IntersectionObserver(([en]) => guide.classList.toggle("hide", en.isIntersecting), { threshold: 0.1 }).observe(document.querySelector(".foot"));

  /* clic : aller au contact ; glisser : déplacer le personnage */
  const place = (x, y) => {
    const w = guide.offsetWidth, h = guide.offsetHeight;
    x = Math.min(Math.max(0, x), innerWidth - w); y = Math.min(Math.max(60, y), innerHeight - h);
    Object.assign(guide.style, { left: x + "px", top: y + "px", bottom: "auto" });
    guide.classList.add("free");
    guide.classList.toggle("right", x + w / 2 > innerWidth / 2);
  };
  try { const p = JSON.parse(localStorage.getItem("guidePos")); if (p) place(p.x * innerWidth, p.y * innerHeight); } catch (e) {}
  $("#gx").addEventListener("click", () => guide.classList.add("closed"));
  let drag = null;
  face.title = "Clique pour me contacter, ou glisse-moi ailleurs";
  face.addEventListener("dragstart", (e) => e.preventDefault());
  face.addEventListener("pointerdown", (e) => {
    const r = guide.getBoundingClientRect();
    drag = { x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false };
    face.setPointerCapture(e.pointerId);
  });
  face.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.moved = true; guide.classList.add("drag");
    place(e.clientX - drag.dx, e.clientY - drag.dy);
  });
  face.addEventListener("pointerup", () => {
    if (!drag) return;
    guide.classList.remove("drag");
    if (drag.moved) {
      const r = guide.getBoundingClientRect();
      localStorage.setItem("guidePos", JSON.stringify({ x: r.left / innerWidth, y: r.top / innerHeight }));
      guideSay("Je reste ici alors.", "a_rir", "polegar");
    } else {
      document.getElementById("contato").scrollIntoView({ behavior: "smooth" });
    }
    drag = null;
  });
  guideSay(...GUIDE.inicio);
})();
