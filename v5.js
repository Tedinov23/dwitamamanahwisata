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
      ["Jakarta", "Indonesia", -6.2, 106.8, ""],
      ["Makkah", "Arab Saudi", 21.42, 39.83, "umrah"], ["Madinah", "Arab Saudi", 24.47, 39.61, "umrah"], ["Jeddah", "Arab Saudi", 21.54, 39.17, "tiket"],
      ["Dubai", "Uni Emirat Arab", 25.2, 55.27, "hotel"], ["Kairo", "Mesir", 30.04, 31.24, "hotel"], ["Istanbul", "Turki", 41.01, 28.98, "hotel"],
      ["Zurich", "Swiss", 47.38, 8.54, "hotel"], ["Roma", "Italia", 41.9, 12.5, "hotel"], ["Paris", "Prancis", 48.86, 2.35, "hotel"],
      ["London", "Britania Raya", 51.51, -.13, "hotel"], ["Nairobi", "Kenya", -1.29, 36.82, "hotel"], ["Cape Town", "Afrika Selatan", -33.92, 18.42, "hotel"],
      ["New York", "Amerika Serikat", 40.71, -74.01, "hotel"], ["Rio de Janeiro", "Brasil", -22.91, -43.17, "hotel"],
      ["Bangkok", "Thailand", 13.76, 100.5, "hotel"], ["Hanoi", "Vietnam", 21.03, 105.85, "hotel"], ["Kuala Lumpur", "Malaysia", 3.14, 101.69, "tiket"],
      ["Singapura", "Singapura", 1.35, 103.82, "tiket"], ["Manila", "Filipina", 14.6, 120.98, "tiket"], ["Beijing", "Tiongkok", 39.9, 116.41, "hotel"],
      ["Seoul", "Korea Selatan", 37.57, 126.98, "tiket"], ["Tokyo", "Jepang", 35.68, 139.69, "hotel"], ["Bali", "Indonesia", -8.41, 115.19, "hotel"],
      ["Sydney", "Australia", -33.87, 151.21, "hotel"], ["Auckland", "Selandia Baru", -36.85, 174.76, "hotel"]
    ]
      .map(([n, country, la, lo, svc]) => ({ n, country, la, lo, svc, v: vec(la, lo) }));
    const COUNTRY_DATA = [
      ["Afganistan",33,65],["Angola",-12.5,18.5],["Albania",41,20],["Andorra",42.5,1.5],["Uni Emirat Arab",24,54],["Argentina",-34,-64],["Armenia",40,45],["Antigua dan Barbuda",17.05,-61.8],["Australia",-27,133],["Austria",47.33333333,13.33333333],
      ["Azerbaijan",40.5,47.5],["Burundi",-3.5,30],["Belgia",50.83333333,4],["Benin",9.5,2.25],["Burkina Faso",13,-2],["Bangladesh",24,90],["Bulgaria",43,25],["Bahrain",26,50.55],["Bahama",24.25,-76],["Bosnia dan Herzegovina",44,18],
      ["Belarus",53,28],["Belize",17.25,-88.75],["Bolivia",-17,-65],["Brasil",-10,-55],["Barbados",13.16666666,-59.53333333],["Brunei",4.5,114.66666666],["Bhutan",27.5,90.5],["Botswana",-22,24],["Republik Afrika Tengah",7,21],["Kanada",60,-95],
      ["Swiss",47,8],["Cile",-30,-71],["Tiongkok",35,105],["Côte d’Ivoire",8,-5],["Kamerun",6,12],["Kongo - Kinshasa",0,25],["Kongo - Brazzaville",-1,15],["Kolombia",4,-72],["Komoro",-12.16666666,44.25],["Tanjung Verde",16,-24],
      ["Kosta Rika",10,-84],["Kuba",21.5,-80],["Siprus",35,33],["Ceko",49.75,15.5],["Jerman",51,9],["Jibuti",11.5,43],["Dominika",15.41666666,-61.33333333],["Denmark",56,10],["Republik Dominika",19,-70.66666666],["Aljazair",28,3],
      ["Ekuador",-2,-77.5],["Mesir",27,30],["Eritrea",15,39],["Spanyol",40,-4],["Estonia",59,26],["Etiopia",8,38],["Finlandia",64,26],["Fiji",-18,175],["Prancis",46,2],["Mikronesia",6.91666666,158.25],
      ["Gabon",-1,11.75],["Inggris Raya",54,-2],["Georgia",42,43.5],["Ghana",8,-2],["Guinea",11,-10],["Gambia",13.46666666,-16.56666666],["Guinea-Bissau",12,-15],["Guinea Ekuatorial",2,10],["Yunani",39,22],["Grenada",12.11666666,-61.66666666],
      ["Guatemala",15.5,-90.25],["Guyana",5,-59],["Honduras",15,-86.5],["Kroasia",45.16666666,15.5],["Haiti",19,-72.41666666],["Hungaria",47,20],["Indonesia",-5,120],["India",20,77],["Irlandia",53,-8],["Iran",32,53],
      ["Irak",33,44],["Islandia",65,-18],["Israel",31.47,35.13],["Italia",42.83333333,12.83333333],["Jamaika",18.25,-77.5],["Yordania",31,36],["Jepang",36,138],["Kazakhstan",48,68],["Kenya",1,38],["Kirgizstan",41,75],
      ["Kamboja",13,105],["Kiribati",1.41666666,173],["Saint Kitts dan Nevis",17.33333333,-62.75],["Korea Selatan",37,127.5],["Kuwait",29.5,45.75],["Laos",18,105],["Lebanon",33.83333333,35.83333333],["Liberia",6.5,-9.5],["Libya",25,17],["Saint Lucia",13.88333333,-60.96666666],
      ["Liechtenstein",47.26666666,9.53333333],["Sri Lanka",7,81],["Lesotho",-29.5,28.5],["Lituania",56,24],["Luksemburg",49.75,6.16666666],["Latvia",57,25],["Maroko",32,-5],["Monako",43.73333333,7.4],["Moldova",47,29],["Madagaskar",-20,47],
      ["Maladewa",3.25,73],["Meksiko",23,-102],["Kepulauan Marshall",9,168],["Makedonia Utara",41.83333333,22],["Mali",17,-4],["Malta",35.83333333,14.58333333],["Myanmar",22,98],["Montenegro",42.5,19.3],["Mongolia",46,105],["Mozambik",-18.25,35],
      ["Mauritania",20,-12],["Mauritius",-20.28333333,57.55],["Malawi",-13.5,34],["Malaysia",2.5,112.5],["Namibia",-22,17],["Niger",16,8],["Nigeria",10,8],["Nikaragua",13,-85],["Belanda",52.5,5.75],["Norwegia",62,10],
      ["Nepal",28,84],["Nauru",-0.53333333,166.91666666],["Selandia Baru",-41,174],["Oman",21,57],["Pakistan",30,70],["Panama",9,-80],["Peru",-10,-76],["Filipina",13,122],["Palau",7.5,134.5],["Papua Nugini",-6,147],
      ["Polandia",52,20],["Korea Utara",40,127],["Portugal",39.5,-8],["Paraguay",-23,-58],["Qatar",25.5,51.25],["Rumania",46,25],["Rusia",60,100],["Rwanda",-2,30],["Arab Saudi",25,45],["Sudan",15,30],
      ["Senegal",14,-14],["Singapura",1.36666666,103.8],["Kepulauan Solomon",-8,159],["Sierra Leone",8.5,-11.5],["El Salvador",13.83333333,-88.91666666],["San Marino",43.76666666,12.41666666],["Somalia",10,49],["Serbia",44,21],["Sudan Selatan",7,30],["Sao Tome dan Principe",1,7],
      ["Suriname",4,-56],["Slovakia",48.66666666,19.5],["Slovenia",46.11666666,14.81666666],["Swedia",62,15],["eSwatini",-26.5,31.5],["Seychelles",-4.58333333,55.66666666],["Suriah",35,38],["Chad",15,19],["Togo",8,1.16666666],["Thailand",15,100],
      ["Tajikistan",39,71],["Turkmenistan",40,60],["Timor Leste",-8.83333333,125.91666666],["Tonga",-20,-175],["Trinidad dan Tobago",11,-61],["Tunisia",34,9],["Turki",39,35],["Tuvalu",-8,178],["Tanzania",-6,35],["Uganda",1,32],
      ["Ukraina",49,32],["Uruguay",-33,-56],["Amerika Serikat",38,-97],["Uzbekistan",41,64],["Vatikan",41.9,12.45],["Saint Vincent dan Grenadine",13.25,-61.2],["Venezuela",8,-66],["Vietnam",16.16666666,107.83333333],["Vanuatu",-16,167],["Samoa",-13.58333333,-172.33333333],
      ["Yaman",15,48],["Afrika Selatan",-29,24],["Zambia",-15,30],["Zimbabwe",-20,30],["Palestina",31.9,35.2]
    ].map(([n, la, lo]) => ({ n, la, lo, v: vec(la, lo) }));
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

    let size = 210, yaw = -hub.lo * D2R, pitch = .35, focus = null, countryFocus = null, hoverCountry = null, drag = null, running = false, t = 0, lastFrame = 0, frameTimer = 0;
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
      for (const country of COUNTRY_DATA) {
        const p = rot(country.v); country.vis = p[2] > .02; if (!country.vis) continue;
        const s = scr(p); country.sx = s[0]; country.sy = s[1];
        const active = country === countryFocus || country === hoverCountry;
        ctx.beginPath(); ctx.arc(s[0], s[1], active ? 2.8 : 1.25, 0, 6.283);
        ctx.fillStyle = active ? "#fff0c1" : `rgba(255,225,164,${.18 + .28 * p[2]})`; ctx.fill();
      }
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
        if (on) {
          ctx.font = "600 10px 'DM Sans',sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3; ctx.strokeStyle = "rgba(5,9,14,.85)";
          ctx.strokeText(city.n, s[0], s[1] - 17); ctx.fillStyle = "#fff6d8"; ctx.fillText(city.n, s[0], s[1] - 17);
          ctx.font = "500 9px 'DM Sans',sans-serif"; ctx.strokeText(city.country, s[0], s[1] - 5); ctx.fillStyle = "#e7d5a5"; ctx.fillText(city.country, s[0], s[1] - 5);
        }
      });
      const labelCountry = hoverCountry || countryFocus;
      if (labelCountry && labelCountry.vis) {
        ctx.font = "600 10px 'DM Sans',sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(5,9,14,.9)"; ctx.strokeText(labelCountry.n, labelCountry.sx, labelCountry.sy - 9);
        ctx.fillStyle = "#fff6d8"; ctx.fillText(labelCountry.n, labelCountry.sx, labelCountry.sy - 9);
      }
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
      if (tip) { tip.hidden = !c; if (c) tip.firstChild.textContent = `Rencanakan ke ${c.n}, ${c.country} `; }
      if (reduce) { if (c) { yaw = -c.lo * D2R; pitch = Math.max(-.9, Math.min(.9, c.la * D2R)); } draw(); }
    };
    cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, mx: 0 }; });
    cv.addEventListener("pointermove", e => {
      if (!drag) {
        const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        let nearest = null, distance = 16;
        COUNTRY_DATA.forEach(country => {
          if (!country.vis) return;
          const d = Math.hypot(country.sx - x, country.sy - y);
          if (d < distance) { distance = d; nearest = country; }
        });
        cv.style.cursor = nearest ? "pointer" : "grab";
        if (nearest !== hoverCountry) { hoverCountry = nearest; if (reduce) draw(); }
        return;
      }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.mx += Math.abs(dx) + Math.abs(dy);
      yaw += dx * .008; pitch = Math.max(-.9, Math.min(.9, pitch + dy * .006));
      if (drag.mx > 5 && focus) setFocus(null);
      if (drag.mx > 5) { countryFocus = null; hoverCountry = null; }
      if (reduce) draw();
    });
    cv.addEventListener("pointerup", e => {
      const moved = drag && drag.mx > 5; drag = null;
      if (moved) return;
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = null, bd = 16;
      CITIES.slice(1).forEach(c => { if (!c.vis) return; const d = Math.hypot(c.sx - x, c.sy - y); if (d < bd) { bd = d; best = c; } });
      if (best) { countryFocus = null; setFocus(best); return; }
      let nearest = null, distance = 18;
      COUNTRY_DATA.forEach(country => {
        if (!country.vis) return;
        const d = Math.hypot(country.sx - x, country.sy - y);
        if (d < distance) { distance = d; nearest = country; }
      });
      setFocus(null); countryFocus = nearest; hoverCountry = nearest;
      if (reduce) draw();
    });
    cv.addEventListener("pointerleave", () => { hoverCountry = null; if (reduce) draw(); });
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
