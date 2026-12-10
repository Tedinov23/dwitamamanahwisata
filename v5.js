"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* Isi perencana lewat event "input" agar logika app.js ikut terpicu */
  function plan(service, dest) {
    const s = $("#plService"), d = $("#plDest");
    if (service && s) { s.value = service; s.dispatchEvent(new Event("input", { bubbles: true })); }
    if (d) { d.value = dest; d.dispatchEvent(new Event("input", { bubbles: true })); }
    $("#kontak").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  }

  /* 1. Globe 3D: seret untuk memutar, klik kota untuk merencanakan perjalanan */
  const cv = $("#globe"), tip = $("#globeTip");
  if (cv) {
    const ctx = cv.getContext("2d"), HUB = "Jakarta", D2R = Math.PI / 180;
    const CITIES = [["Jakarta", -6.2, 106.8, ""], ["Makkah", 21.42, 39.83, "umrah"], ["Madinah", 24.47, 39.61, "umrah"],
      ["Jeddah", 21.54, 39.17, "tiket"], ["Bali", -8.41, 115.19, "hotel"], ["Singapura", 1.35, 103.82, "tiket"], ["Kuala Lumpur", 3.14, 101.69, "tiket"]]
      .map(([n, la, lo, svc]) => ({ n, la, lo, svc, v: vec(la, lo) }));
    const hub = CITIES[0];
    function vec(la, lo) { const p = la * D2R, l = lo * D2R; return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]; }
    const dots = [];
    for (let la = -84; la <= 84; la += 7) { const n = Math.max(1, Math.round(360 * Math.cos(la * D2R) / 7)); for (let k = 0; k < n; k++) dots.push(vec(la, k * 360 / n - 180)); }

    let size = 210, yaw = -hub.lo * D2R, pitch = .35, focus = null, drag = null, running = false, t = 0;
    const resize = () => { const dpr = Math.min(2, devicePixelRatio || 1); size = cv.clientWidth || 210; cv.width = cv.height = size * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const rot = v => {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy;
      return [x, v[1] * cp - z * sp, v[1] * sp + z * cp];
    };
    const R = () => size / 2 - 4, scr = r => [size / 2 + r[0] * R(), size / 2 - r[1] * R()];

    function draw() {
      const c = size / 2, r = R();
      ctx.clearRect(0, 0, size, size);
      const g = ctx.createRadialGradient(c - r * .3, c - r * .35, r * .1, c, c, r);
      g.addColorStop(0, "#4d3c1b"); g.addColorStop(.55, "#1a150c"); g.addColorStop(1, "#070707");
      ctx.beginPath(); ctx.arc(c, c, r, 0, 6.283); ctx.fillStyle = g; ctx.fill();
      ctx.strokeStyle = "rgba(215,182,108,.55)"; ctx.lineWidth = 1.2; ctx.stroke();
      for (const d of dots) { const p = rot(d); if (p[2] <= 0) continue; const s = scr(p);
        ctx.fillStyle = `rgba(215,182,108,${.1 + .5 * p[2]})`; ctx.fillRect(s[0] - .6, s[1] - .6, 1.3, 1.3); }
      CITIES.slice(1).forEach((city, i) => {
        let prev = null; ctx.lineWidth = 1;
        for (let k = 0; k <= 24; k++) {
          const f = k / 24, v = hub.v.map((a, j) => a + (city.v[j] - a) * f), m = Math.hypot(...v), lift = (1 + .22 * Math.sin(Math.PI * f)) / m;
          const p = rot(v.map(a => a * lift)), s = scr(p);
          if (prev && p[2] > 0 && prev[2] > 0) { ctx.strokeStyle = `rgba(240,217,158,${focus === city ? .85 : .35})`; ctx.beginPath(); ctx.moveTo(prev[3], prev[4]); ctx.lineTo(s[0], s[1]); ctx.stroke(); }
          prev = [0, 0, p[2], s[0], s[1]];
        }
        const f = ((t / 2600) + i * .21) % 1, v = hub.v.map((a, j) => a + (city.v[j] - a) * f), lift = (1 + .22 * Math.sin(Math.PI * f)) / Math.hypot(...v);
        const p = rot(v.map(a => a * lift));
        if (p[2] > 0) { const s = scr(p); ctx.beginPath(); ctx.arc(s[0], s[1], 1.8, 0, 6.283); ctx.fillStyle = "#fff6d8"; ctx.fill(); }
      });
      CITIES.forEach(city => {
        const p = rot(city.v); city.vis = p[2] > .02; if (!city.vis) return;
        const s = scr(p), on = city === focus || city === hub, pulse = .5 + .5 * Math.sin(t / 380 + city.lo);
        city.sx = s[0]; city.sy = s[1];
        ctx.beginPath(); ctx.arc(s[0], s[1], (on ? 6 : 4) + pulse * 3, 0, 6.283); ctx.fillStyle = `rgba(240,217,158,${.12 + .1 * pulse})`; ctx.fill();
        ctx.beginPath(); ctx.arc(s[0], s[1], on ? 3.2 : 2.4, 0, 6.283); ctx.fillStyle = "#f0d99e"; ctx.fill();
        if (on) { ctx.font = "600 11px 'DM Sans',sans-serif"; ctx.fillStyle = "#fff6d8"; ctx.textAlign = "center"; ctx.fillText(city.n, s[0], s[1] - 11); }
      });
    }
    const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    function loop(ts) {
      if (!running) return;
      t = ts;
      if (!drag) {
        if (focus) { yaw += angDiff(-focus.lo * D2R, yaw) * .08; pitch += (Math.max(-.9, Math.min(.9, focus.la * D2R)) - pitch) * .08; }
        else { yaw -= .003; pitch += (.35 - pitch) * .05; }
      }
      draw(); requestAnimationFrame(loop);
    }
    const setFocus = c => {
      focus = c;
      if (tip) { tip.hidden = !c; if (c) tip.firstChild.textContent = `Rencanakan ke ${c.n} `; }
      if (reduce) { if (c) { yaw = -c.lo * D2R; pitch = Math.max(-.9, Math.min(.9, c.la * D2R)); } draw(); }
    };
    cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, mx: 0 }; });
    cv.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.mx += Math.abs(dx) + Math.abs(dy);
      yaw += dx * .008; pitch = Math.max(-.9, Math.min(.9, pitch + dy * .006));
      if (drag.mx > 5 && focus) setFocus(null);
      if (reduce) draw();
    });
    cv.addEventListener("pointerup", e => {
      const moved = drag && drag.mx > 5; drag = null;
      if (moved) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null, bd = 16;
      CITIES.slice(1).forEach(c => { if (!c.vis) return; const d = Math.hypot(c.sx - x, c.sy - y); if (d < bd) { bd = d; best = c; } });
      setFocus(best);
    });
    tip && tip.addEventListener("click", e => { e.stopPropagation(); if (focus) plan(focus.svc, focus.n); });
    resize(); addEventListener("resize", () => { resize(); if (!running) draw(); });
    if (reduce) draw();
    else new IntersectionObserver(([en]) => { const on = en.isIntersecting; if (on && !running) { running = true; requestAnimationFrame(loop); } else if (!on) running = false; }).observe(cv);
  }

  /* 2. Perencana bertahap (3 langkah) */
  const form = $("#plannerForm"), bw = $(".bubble-wrap");
  if (form && bw) {
    const k = [...form.children];
    const panels = [[k[0]], [k[1], k[2], k[3]], [k[4]]].map(g => {
      const d = document.createElement("div"); d.className = "wiz-panel";
      form.insertBefore(d, g[0]); g.forEach(x => d.appendChild(x)); return d;
    });
    const bar = document.createElement("ol"); bar.className = "wiz-steps";
    bar.innerHTML = ["Layanan", "Detail", "Kirim"].map((t, i) => `<li><button type="button" data-i="${i}"><b>${i + 1}</b>${t}</button></li>`).join("");
    form.before(bar);
    const nav = document.createElement("div"); nav.className = "wiz-nav";
    nav.innerHTML = '<button type="button" class="button button-outline wiz-prev">← Kembali</button><button type="button" class="button button-gold wiz-next">Lanjut →</button>';
    form.appendChild(nav);
    const prev = $(".wiz-prev", nav), next = $(".wiz-next", nav), lis = $$("li", bar);
    let step = 0;
    const go = i => {
      step = Math.max(0, Math.min(2, i));
      panels.forEach((p, n) => p.hidden = n !== step);
      bw.hidden = step < 2;
      lis.forEach((li, n) => { li.classList.toggle("on", n === step); li.classList.toggle("done", n < step); });
      prev.hidden = step === 0; next.hidden = step === 2;
    };
    bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) go(+b.dataset.i); });
    prev.addEventListener("click", () => go(step - 1));
    next.addEventListener("click", () => go(step + 1));
    form.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.tagName === "INPUT" && step < 2) { e.preventDefault(); go(step + 1); } });
    // Pengisian otomatis (globe, destinasi, kartu layanan) langsung membawa ke langkah Detail
    $("#plDest").addEventListener("input", e => { if (!e.isTrusted && step === 0) go(1); });
    go(0);
  }

  /* 3. Tema terang / gelap */
  const btn = $("#themeToggle"), meta = $('meta[name="theme-color"]');
  if (btn) {
    const apply = (light, save) => {
      document.documentElement.dataset.theme = light ? "light" : "dark";
      btn.firstElementChild.textContent = light ? "☾" : "☀";
      btn.setAttribute("aria-pressed", String(light));
      btn.title = light ? "Ganti ke tema gelap" : "Ganti ke tema terang";
      if (meta) meta.content = light ? "#f6f4ee" : "#090909";
      if (save) try { localStorage.setItem("dwitama_theme", light ? "light" : "dark"); } catch {}
    };
    apply(document.documentElement.dataset.theme === "light", false);
    btn.addEventListener("click", () => {
      apply(document.documentElement.dataset.theme !== "light", true);
      btn.classList.remove("spin"); void btn.offsetWidth; if (!reduce) btn.classList.add("spin");
    });
  }
})();
