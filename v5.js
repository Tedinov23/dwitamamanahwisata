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
    const ctx = cv.getContext("2d"), D2R = Math.PI / 180;
    const CITIES = [
      ["Jakarta", -6.2, 106.8, ""],
      ["Makkah", 21.42, 39.83, "umrah"], ["Madinah", 24.47, 39.61, "umrah"], ["Jeddah", 21.54, 39.17, "tiket"],
      ["Dubai", 25.2, 55.27, "hotel"], ["Kairo", 30.04, 31.24, "hotel"], ["Istanbul", 41.01, 28.98, "hotel"],
      ["Zurich", 47.38, 8.54, "hotel"], ["Roma", 41.9, 12.5, "hotel"], ["Paris", 48.86, 2.35, "hotel"],
      ["London", 51.51, -.13, "hotel"], ["Nairobi", -1.29, 36.82, "hotel"], ["Cape Town", -33.92, 18.42, "hotel"],
      ["New York", 40.71, -74.01, "hotel"], ["Rio de Janeiro", -22.91, -43.17, "hotel"],
      ["Bangkok", 13.76, 100.5, "hotel"], ["Hanoi", 21.03, 105.85, "hotel"], ["Kuala Lumpur", 3.14, 101.69, "tiket"],
      ["Singapura", 1.35, 103.82, "tiket"], ["Manila", 14.6, 120.98, "tiket"], ["Beijing", 39.9, 116.41, "hotel"],
      ["Seoul", 37.57, 126.98, "tiket"], ["Tokyo", 35.68, 139.69, "hotel"], ["Bali", -8.41, 115.19, "hotel"],
      ["Sydney", -33.87, 151.21, "hotel"], ["Auckland", -36.85, 174.76, "hotel"]
    ]
      .map(([n, la, lo, svc]) => ({ n, la, lo, svc, v: vec(la, lo) }));
    const featuredDestinations = new Set(["Makkah", "Madinah", "Jeddah", "Bali", "Singapura", "Kuala Lumpur"]);
    const otherDestinations = CITIES.slice(1).filter(({ n }) => !featuredDestinations.has(n));
    const otherDestChips = $("#otherDestChips");
    if (otherDestChips) {
      $("#otherDestSummary").textContent = `Lihat ${otherDestinations.length} kota lainnya`;
      otherDestinations.forEach(({ n }) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.v = n;
        button.textContent = n;
        otherDestChips.append(button);
      });
    }
    const hub = CITIES[0];
    function vec(la, lo) { const p = la * D2R, l = lo * D2R; return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)]; }
    const dots = [];
    for (let la = -84; la <= 84; la += 10) { const n = Math.max(1, Math.round(360 * Math.cos(la * D2R) / 10)); for (let k = 0; k < n; k++) dots.push(vec(la, k * 360 / n - 180)); }
    const landShapes = [
      [[-168, 72], [-145, 70], [-132, 60], [-124, 52], [-128, 44], [-118, 32], [-108, 23], [-98, 16], [-90, 18], [-83, 25], [-80, 31], [-73, 40], [-62, 48], [-56, 58], [-72, 66], [-100, 73], [-132, 75]],
      [[-74, 12], [-62, 10], [-50, 2], [-44, -8], [-38, -17], [-47, -28], [-54, -39], [-68, -55], [-76, -45], [-80, -28], [-78, -8]],
      [[-10, 36], [-10, 44], [-6, 50], [2, 55], [10, 60], [20, 70], [35, 70], [40, 60], [32, 54], [30, 45], [24, 40], [14, 36]],
      [[-17, 36], [-5, 37], [10, 34], [27, 31], [34, 20], [43, 12], [50, 0], [42, -12], [35, -22], [28, -34], [17, -35], [10, -28], [5, -12], [-2, 2], [-10, 13]],
      [[26, 36], [34, 42], [42, 48], [52, 55], [64, 62], [78, 70], [96, 76], [118, 72], [140, 65], [160, 60], [178, 52], [166, 44], [150, 42], [138, 35], [128, 30], [122, 22], [115, 16], [108, 10], [100, 8], [93, 18], [85, 22], [78, 30], [68, 34], [58, 38], [48, 36], [40, 34]],
      [[68, 25], [73, 31], [82, 29], [88, 23], [91, 18], [86, 8], [80, 5], [75, 9], [70, 18]],
      [[95, 22], [103, 23], [109, 18], [111, 10], [106, 2], [101, -5], [97, 3], [94, 12]],
      [[128, 31], [132, 35], [138, 37], [142, 34], [140, 30], [135, 32]],
      [[118, 19], [122, 18], [125, 12], [123, 6], [120, 10]],
      [[112, -11], [129, -10], [137, -16], [154, -27], [151, -39], [138, -44], [120, -35], [114, -24]],
      [[-53, 84], [-25, 82], [-18, 75], [-28, 60], [-45, 59], [-58, 68]],
    ];
    const landDots = [];
    const inShape = (lon, lat, shape) => {
      let inside = false;
      for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
        const [xi, yi] = shape[i], [xj, yj] = shape[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    };
    landShapes.forEach(shape => {
      const lons = shape.map(p => p[0]), lats = shape.map(p => p[1]);
      for (let lat = Math.ceil(Math.min(...lats) / 4) * 4; lat <= Math.max(...lats); lat += 4)
        for (let lon = Math.ceil(Math.min(...lons) / 4) * 4; lon <= Math.max(...lons); lon += 4)
          if (inShape(lon, lat, shape)) landDots.push(vec(lat, lon));
    });

    let size = 210, yaw = -hub.lo * D2R, pitch = .35, focus = null, drag = null, running = false, t = 0, lastFrame = 0, frameTimer = 0;
    let cy = 1, sy = 0, cp = 1, sp = 0, sphereGradient = null;
    const resize = () => {
      const dpr = Math.min(1.5, devicePixelRatio || 1); size = cv.clientWidth || 210;
      cv.width = cv.height = size * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const c = size / 2, r = size / 2 - 4;
      sphereGradient = ctx.createRadialGradient(c - r * .32, c - r * .36, r * .08, c, c, r * 1.12);
      sphereGradient.addColorStop(0, "#315461"); sphereGradient.addColorStop(.46, "#142b35"); sphereGradient.addColorStop(1, "#05090e");
    };
    const rot = v => {
      const x = v[0] * cy + v[2] * sy, z = -v[0] * sy + v[2] * cy;
      return [x, v[1] * cp - z * sp, v[1] * sp + z * cp];
    };
    const R = () => size / 2 - 4, scr = r => [size / 2 + r[0] * R(), size / 2 - r[1] * R()];
    const arcVector = (from, to, f) => {
      const v = from.v.map((a, j) => a + (to.v[j] - a) * f), m = Math.hypot(...v);
      return v.map(a => a * (1 + .22 * Math.sin(Math.PI * f)) / m);
    };
    const arcPoint = (from, to, f) => rot(arcVector(from, to, f));
    const routePaths = CITIES.map((from, i) => Array.from({ length: 17 }, (_, k) => arcVector(from, CITIES[(i + 1) % CITIES.length], k / 16)));
    const directPaths = new Map(CITIES.slice(1).map(city => [city, Array.from({ length: 25 }, (_, k) => arcVector(hub, city, k / 24))]));

    function draw() {
      const c = size / 2, r = R();
      cy = Math.cos(yaw); sy = Math.sin(yaw); cp = Math.cos(pitch); sp = Math.sin(pitch);
      ctx.clearRect(0, 0, size, size);
      ctx.beginPath(); ctx.arc(c, c, r, 0, 6.283); ctx.fillStyle = sphereGradient; ctx.fill();
      ctx.strokeStyle = "rgba(167,213,207,.48)"; ctx.lineWidth = 1; ctx.stroke(); ctx.shadowBlur = 0;
      for (const d of dots) { const p = rot(d); if (p[2] <= 0) continue; const s = scr(p);
        ctx.fillStyle = `rgba(144,184,184,${.06 + .2 * p[2]})`; ctx.fillRect(s[0] - .55, s[1] - .55, 1.1, 1.1); }
      for (const d of landDots) { const p = rot(d); if (p[2] <= 0) continue; const s = scr(p);
        ctx.fillStyle = `rgba(215,182,108,${.28 + .58 * p[2]})`; ctx.fillRect(s[0] - .8, s[1] - .8, 1.6, 1.6); }
      routePaths.forEach(path => {
        let prev = null; ctx.lineWidth = .9;
        for (const vector of path) {
          const p = rot(vector), s = scr(p);
          if (prev && p[2] > 0 && prev[2] > 0) { ctx.strokeStyle = `rgba(240,217,158,${focus ? .06 : .2})`; ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(s[0], s[1]); ctx.stroke(); }
          prev = [s[0], s[1], p[2]];
        }
      });
      if (focus) {
        let prev = null; ctx.lineWidth = 1.6; ctx.strokeStyle = "rgba(255,224,153,.9)";
        for (const vector of directPaths.get(focus)) {
          const p = rot(vector), s = scr(p);
          if (prev && p[2] > 0 && prev[2] > 0) { ctx.beginPath(); ctx.moveTo(prev[0], prev[1]); ctx.lineTo(s[0], s[1]); ctx.stroke(); }
          prev = [s[0], s[1], p[2]];
        }
      }
      for (let i = 0; i < 3; i++) {
        const journey = ((t / 52000 + i / 3) % 1) * CITIES.length;
        const leg = Math.floor(journey), p = arcPoint(CITIES[leg], CITIES[(leg + 1) % CITIES.length], journey - leg);
        if (p[2] > 0) {
          const s = scr(p), radius = i === 0 ? 3.1 : 2.3;
          ctx.beginPath(); ctx.arc(s[0], s[1], radius * 2.7, 0, 6.283); ctx.fillStyle = "rgba(255,211,119,.18)"; ctx.fill();
          ctx.beginPath(); ctx.arc(s[0], s[1], radius, 0, 6.283); ctx.fillStyle = "#fff1bd"; ctx.fill();
        }
      }
      CITIES.forEach(city => {
        const p = rot(city.v); city.vis = p[2] > .02; if (!city.vis) return;
        const s = scr(p), on = city === focus || city === hub, pulse = .5 + .5 * Math.sin(t / 380 + city.lo);
        city.sx = s[0]; city.sy = s[1];
        ctx.beginPath(); ctx.arc(s[0], s[1], (on ? 7 : 4) + pulse * 3, 0, 6.283); ctx.fillStyle = `rgba(240,217,158,${on ? .2 : .1})`; ctx.fill();
        ctx.beginPath(); ctx.arc(s[0], s[1], on ? 3.5 : 2, 0, 6.283); ctx.fillStyle = on ? "#fff0c1" : "#c5a45d"; ctx.fill();
        if (on) { ctx.font = "600 11px 'DM Sans',sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(5,9,14,.8)"; ctx.strokeText(city.n, s[0], s[1] - 12); ctx.fillStyle = "#fff6d8"; ctx.fillText(city.n, s[0], s[1] - 12); }
      });
    }
    const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    function loop(ts) {
      if (!running) return;
      const frameScale = (lastFrame ? Math.min(ts - lastFrame, 100) : 1000 / 30) / (1000 / 60);
      lastFrame = ts;
      t = ts;
      if (!drag) {
        if (focus) {
          const ease = 1 - Math.pow(.92, frameScale);
          yaw += angDiff(-focus.lo * D2R, yaw) * ease;
          pitch += (Math.max(-.9, Math.min(.9, focus.la * D2R)) - pitch) * ease;
        } else { yaw -= .003 * frameScale; pitch += (.35 - pitch) * (1 - Math.pow(.95, frameScale)); }
      }
      draw();
      frameTimer = setTimeout(() => { if (running) requestAnimationFrame(loop); }, 1000 / 60);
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
    else new IntersectionObserver(([en]) => {
      const on = en.isIntersecting;
      if (on && !running) { running = true; lastFrame = 0; requestAnimationFrame(loop); }
      else if (!on) { running = false; lastFrame = 0; clearTimeout(frameTimer); }
    }).observe(cv);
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
