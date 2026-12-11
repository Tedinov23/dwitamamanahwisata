"use strict";
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Konfigurasi ---------- */
  const SUPABASE_BUCKET = "dwitama-portfolio";
  const supabaseConfig = window.DWITAMA_SUPABASE_CONFIG;
  const supabaseClient = supabaseConfig && window.supabase
    ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.publishableKey)
    : null;
  const CATEGORIES = ["Tiket Pesawat", "Hotel", "Umrah & Haji", "Corporate Trip"];
  const CATEGORY_LABELS = { "Umrah & Haji": "Akomodasi Haji dan Umroh" };
  const CONTACTS = {
    hotline: { num: "6285716733109", show: "0857 1673 3109", label: "Hotline" },
    tiket:   { num: "6282361207102", show: "0823 6120 7102", label: "Tiket" },
    hotel:   { num: "6282361207100", show: "0823 6120 7100", label: "Hotel" }
  };
  const SERVICES = {
    tiket:     { name: "Tiket Pesawat",      line: "tiket" },
    hotel:     { name: "Reservasi Hotel",    line: "hotel" },
    umrah:     { name: "Akomodasi Haji dan Umroh", line: "hotline" },
    corporate: { name: "Corporate Trip",     line: "hotline" }
  };

  /* ---------- Util ---------- */
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const fmtBytes = n => n < 1024 * 1024 ? Math.max(1, Math.round(n / 1024)).toLocaleString("id-ID") + " KB" : (n / 1048576).toLocaleString("id-ID", { maximumFractionDigits: 1 }) + " MB";
  const fmtDate = v => v ? new Date(v + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "Dokumentasi layanan";
  const fmtLongDate = v => new Date(v + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  function toast(message, { actionLabel, onAction, onExpire, duration = 3500 } = {}) {
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = `<span>${esc(message)}</span>`;
    let acted = false;
    const close = () => { el.classList.add("leaving"); setTimeout(() => el.remove(), 260); if (!acted && onExpire) onExpire(); };
    if (actionLabel) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = actionLabel;
      b.addEventListener("click", () => { acted = true; clearTimeout(timer); onAction && onAction(); close(); });
      el.appendChild(b);
    }
    $("#toasts").appendChild(el);
    const timer = setTimeout(close, duration);
  }

  /* ---------- Penyimpanan online: Supabase Database + Storage ---------- */
  const requireSupabase = () => {
    if (!supabaseClient) throw new Error("Konfigurasi Supabase belum tersedia");
    return supabaseClient;
  };
  const storage = {
    async all() {
      const client = requireSupabase();
      const { data, error } = await client.from("portfolio_projects").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data.map(row => {
        const { data: image } = client.storage.from(SUPABASE_BUCKET).getPublicUrl(row.photo_path);
        return {
          id: row.id, title: row.title, category: row.category, date: row.date || "",
          client: row.client, description: row.description, photo: null,
          photoPath: row.photo_path, photoUrl: image.publicUrl,
          createdAt: Date.parse(row.created_at) || Date.now()
        };
      });
    },
    async put(rec) {
      const client = requireSupabase();
      let photoPath = rec.photoPath, uploaded = false;
      if (rec.photo instanceof Blob) {
        photoPath = photoPath || `${uid()}.jpg`;
        const { error } = await client.storage.from(SUPABASE_BUCKET).upload(photoPath, rec.photo, {
          contentType: "image/jpeg", upsert: true, cacheControl: "3600"
        });
        if (error) throw error;
        uploaded = true;
      }
      if (!photoPath) throw new Error("Foto portofolio tidak tersedia");
      const row = {
        id: rec.id, title: rec.title, category: rec.category, date: rec.date || null,
        client: rec.client || "", description: rec.description || "",
        photo_path: photoPath,
        created_at: new Date(Number(rec.createdAt) || Date.parse(rec.createdAt) || Date.now()).toISOString(),
        published: true
      };
      const { error } = await client.from("portfolio_projects").upsert(row);
      if (error) {
        if (uploaded) {
          const cleanup = await client.storage.from(SUPABASE_BUCKET).remove([photoPath]);
          if (cleanup.error) console.error("Gagal membersihkan foto setelah penyimpanan portofolio gagal.", cleanup.error);
        }
        throw error;
      }
      const { data: image } = client.storage.from(SUPABASE_BUCKET).getPublicUrl(photoPath);
      return { ...rec, photoPath, photoUrl: image.publicUrl };
    },
    async remove(id) {
      const { data, error } = await requireSupabase()
        .from("portfolio_projects").delete().eq("id", id).select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("Portofolio tidak ditemukan atau akses admin tidak tersedia");
    },
    async removePhoto(path) {
      if (!path) return;
      const { error } = await requireSupabase().storage.from(SUPABASE_BUCKET).remove([path]);
      if (error) throw error;
    },
    async downloadPhoto(path) {
      const { data, error } = await requireSupabase().storage.from(SUPABASE_BUCKET).download(path);
      if (error) throw error;
      return data;
    }
  };

  function dataURLToBlob(url) {
    const [head, body] = url.split(",");
    const mime = (head.match(/data:([^;]+)/) || [])[1] || "image/jpeg";
    const bin = atob(body);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  const blobToDataURL = blob => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });

  /* ---------- State & elemen ---------- */
  const grid = $("#portfolioGrid"), emptyState = $("#emptyState");
  const adminDlg = $("#adminModal"), loginDlg = $("#adminLogin");
  const form = $("#portfolioForm"), errorBox = $("#formError");
  const lightbox = $("#lightbox");
  let adminSession = null, galleryLoadError = "";
  let projects = [];
  let visible = [];
  let activeFilter = "Semua";

  const hydrate = rec => ({ ...rec, url: rec.photoUrl || (rec.photo instanceof Blob ? URL.createObjectURL(rec.photo) : "") });
  const toRecord = p => { const { url, ...rec } = p; return rec; };
  const byNewest = (a, b) => (b.createdAt || 0) - (a.createdAt || 0);

  /* ---------- Render galeri ---------- */
  function render() {
    const q = $("#searchInput").value.trim().toLowerCase();
    visible = projects.filter(p =>
      (activeFilter === "Semua" || p.category === activeFilter) &&
      (!q || [p.title, p.client, p.description, p.category].join(" ").toLowerCase().includes(q)));

    const so = $("#sortSelect") ? $("#sortSelect").value : "new";
    if (so === "old") visible.sort((a, b) => byNewest(b, a));
    else if (so === "az") visible.sort((a, b) => a.title.localeCompare(b.title, "id"));
    const rc = $("#resultCount");
    if (rc) rc.textContent = projects.length ? `Menampilkan ${visible.length} dari ${projects.length} portofolio` : "";

    $$(".filter").forEach(btn => {
      const f = btn.dataset.filter;
      const n = f === "Semua" ? projects.length : projects.filter(p => p.category === f).length;
      $(".count", btn).textContent = n ? `(${n})` : "";
    });

    grid.replaceChildren();
    emptyState.hidden = visible.length > 0;
    if (!visible.length) {
      const hasAny = projects.length > 0;
      $("h3", emptyState).textContent = galleryLoadError ? "Galeri belum dapat dimuat" : hasAny ? "Tidak ada yang cocok" : "Portofolio segera hadir";
      $("p", emptyState).textContent = galleryLoadError || (hasAny ? "Coba kategori lain atau ubah kata pencarian." : "Dokumentasi pesanan yang sudah selesai akan ditampilkan di bagian ini.");
      $("#emptyAdd").hidden = hasAny || Boolean(galleryLoadError);
      return;
    }
    visible.forEach((p, i) => {
      const card = document.createElement("article");
      card.className = "portfolio-card";
      card.innerHTML = `
        <button class="card-media" type="button" data-open="${i}" aria-label="Lihat ${esc(p.title)}">
          <img src="${p.url}" alt="${esc(p.title)}" loading="lazy">
          <span class="card-chip">${esc(CATEGORY_LABELS[p.category] || p.category)}</span>
          <span class="card-open">Lihat foto</span>
        </button>
        <div class="portfolio-info">
          <div class="portfolio-meta"><span>${esc(fmtDate(p.date))}</span></div>
          <h3>${esc(p.title)}</h3>
          ${p.client ? `<p>Pelanggan: ${esc(p.client)}</p>` : ""}
          ${p.description ? `<p class="clamp">${esc(p.description)}</p>` : ""}
          <button class="delete-card admin-only" data-delete="${esc(p.id)}" type="button">Hapus dari galeri</button>
        </div>`;
      grid.appendChild(card);
    });
  }

  /* ---------- Status penyimpanan ---------- */
  async function updateStatus() {
    const el = $("#storageStatus");
    el.className = `storage-status admin-only ${galleryLoadError ? "warn" : "ok"}`;
    el.textContent = galleryLoadError || `Terhubung ke galeri online · ${projects.length} portofolio`;
  }

  /* ---------- Filter, cari, hapus ---------- */
  $("#filters").addEventListener("click", e => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    activeFilter = btn.dataset.filter;
    $$(".filter").forEach(el => el.classList.toggle("active", el === btn));
    render();
  });
  $("#searchInput").addEventListener("input", render);
  $("#sortSelect") && $("#sortSelect").addEventListener("change", render);

  grid.addEventListener("click", async e => {
    const open = e.target.closest("[data-open]");
    if (open) return openLightbox(Number(open.dataset.open));
    const del = e.target.closest("[data-delete]");
    if (!del) return;
    const p = projects.find(x => x.id === del.dataset.delete);
    if (!p) return;
    try { await storage.remove(p.id); } catch { return toast("Gagal menghapus. Coba lagi."); }
    projects = projects.filter(x => x.id !== p.id);
    render(); updateStatus();
    toast("Portofolio dihapus", {
      actionLabel: "Urungkan", duration: 6000,
      onAction: async () => {
        try {
          const restored = await storage.put(toRecord(p));
          projects.push(hydrate(restored)); projects.sort(byNewest); render(); updateStatus(); toast("Portofolio dikembalikan");
        }
        catch { toast("Gagal mengembalikan."); }
      },
      onExpire: async () => {
        try { await storage.removePhoto(p.photoPath); }
        catch { toast("Portofolio sudah dihapus, tetapi foto belum berhasil dibersihkan."); }
      }
    });
  });

  /* ---------- Dialog dasar ---------- */
  const syncLock = () => document.body.classList.toggle("modal-open", $$("dialog[open]").length > 0);
  [adminDlg, lightbox].forEach(d => {
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
    d.addEventListener("close", syncLock);
  });
  const openDlg = d => { if (!d.open) d.showModal(); syncLock(); };

  /* ---------- Lightbox ---------- */
  let lbIndex = 0;
  function fillLightbox() {
    const p = visible[lbIndex];
    if (!p) return lightbox.close();
    $("#lbImg").src = p.url; $("#lbImg").alt = p.title;
    $("#lbCat").textContent = CATEGORY_LABELS[p.category] || p.category;
    $("#lbDate").textContent = fmtDate(p.date);
    $("#lbTitle").textContent = p.title;
    $("#lbClient").textContent = p.client ? "Pelanggan: " + p.client : "";
    $("#lbDesc").textContent = p.description || "";
    $("#lbCount").textContent = `${lbIndex + 1} dari ${visible.length}`;
    $("#lbPrev").disabled = $("#lbNext").disabled = visible.length < 2;
  }
  function openLightbox(i) { lbIndex = i; fillLightbox(); openDlg(lightbox); }
  const stepLightbox = d => { lbIndex = (lbIndex + d + visible.length) % visible.length; fillLightbox(); };
  $("#lbPrev").addEventListener("click", () => stepLightbox(-1));
  $("#lbNext").addEventListener("click", () => stepLightbox(1));
  $("#lbClose").addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });
  let swipeX = null;
  $(".lb-stage").addEventListener("pointerdown", e => { swipeX = e.clientX; });
  $(".lb-stage").addEventListener("pointerup", e => {
    if (swipeX == null) return;
    const dx = e.clientX - swipeX; swipeX = null;
    if (Math.abs(dx) > 50 && visible.length > 1) stepLightbox(dx < 0 ? 1 : -1);
  });

  /* ---------- Form tambah portofolio ---------- */
  let pending = null, previewURL = null, fileToken = 0;
  const dropzone = $("#dropzone"), photoInput = $("#photoInput");

  function resetPhoto() {
    pending = null; fileToken++;
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = null;
    $("#dropPreview").hidden = true; $("#dropPreview").removeAttribute("src");
    $("#dropText").hidden = false; $("#photoInfo").textContent = ""; photoInput.value = "";
  }
  function openAdd() { errorBox.textContent = ""; openDlg(adminDlg); setTimeout(() => $("input[name=title]", form).focus(), 30); }
  function closeAdd() { adminDlg.close(); }
  adminDlg.addEventListener("close", () => { form.reset(); resetPhoto(); errorBox.textContent = ""; });
  $("#openAdmin").addEventListener("click", openAdd);
  $("#emptyAdd").addEventListener("click", openAdd);
  $("#closeAdmin").addEventListener("click", closeAdd);

  async function compressImage(file, maxSide = 1600, quality = 0.84) {
    let src, w, h;
    try {
      src = await createImageBitmap(file, { imageOrientation: "from-image" });
      w = src.width; h = src.height;
    } catch {
      src = await new Promise((res, rej) => {
        const url = URL.createObjectURL(file), img = new Image();
        img.onload = () => { URL.revokeObjectURL(url); res(img); };
        img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("decode")); };
        img.src = url;
      });
      w = src.naturalWidth; h = src.naturalHeight;
    }
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
    if (src.close) src.close();
    const blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", quality));
    if (!blob) throw new Error("encode");
    return blob;
  }

  async function handleFile(file) {
    errorBox.textContent = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { errorBox.textContent = "Pilih file gambar (JPG, PNG, atau WebP)."; return; }
    if (file.size > 25 * 1024 * 1024) { errorBox.textContent = "Ukuran foto maksimal 25 MB."; return; }
    const token = ++fileToken;
    pending = null;
    $("#photoInfo").textContent = "Memproses foto…";
    $("#submitBtn").disabled = true;
    try {
      const blob = await compressImage(file);
      if (token !== fileToken) return;
      pending = { blob };
      if (previewURL) URL.revokeObjectURL(previewURL);
      previewURL = URL.createObjectURL(blob);
      $("#dropPreview").src = previewURL; $("#dropPreview").hidden = false; $("#dropText").hidden = true;
      $("#photoInfo").textContent = `Foto siap: ${fmtBytes(file.size)} → ${fmtBytes(blob.size)} (lokasi GPS dan metadata dihapus).`;
    } catch {
      if (token !== fileToken) return;
      $("#photoInfo").textContent = "";
      errorBox.textContent = "Foto tidak dapat dibaca. Gunakan format JPG, PNG, atau WebP.";
    } finally { $("#submitBtn").disabled = false; }
  }
  photoInput.addEventListener("change", () => handleFile(photoInput.files[0]));
  ["dragenter", "dragover"].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.add("drag"); }));
  ["dragleave", "drop"].forEach(ev => dropzone.addEventListener(ev, e => { e.preventDefault(); dropzone.classList.remove("drag"); }));
  dropzone.addEventListener("drop", e => handleFile(e.dataTransfer.files[0]));

  form.addEventListener("submit", async e => {
    e.preventDefault(); errorBox.textContent = "";
    if (!pending) { errorBox.textContent = "Pilih foto dokumentasi terlebih dahulu."; return; }
    const d = new FormData(form);
    const category = d.get("category");
    const rec = {
      id: uid(), title: String(d.get("title")).trim(),
      category: CATEGORIES.includes(category) ? category : CATEGORIES[0],
      date: d.get("date") || "", client: String(d.get("client")).trim(),
      description: String(d.get("description")).trim(),
      photo: pending.blob, createdAt: Date.now()
    };
    $("#submitBtn").disabled = true;
    try {
      const saved = await storage.put(rec);
      projects.unshift(hydrate(saved));
      activeFilter = "Semua"; $("#searchInput").value = "";
      $$(".filter").forEach(el => el.classList.toggle("active", el.dataset.filter === "Semua"));
      render(); closeAdd(); updateStatus();
      toast("Portofolio tersimpan online", { duration: 3500 });
      $("#portfolioGrid").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      console.error("Gagal menyimpan portofolio ke Supabase.", err);
      errorBox.textContent = "Gagal menyimpan ke galeri online. Periksa koneksi dan akses admin, lalu coba lagi.";
    } finally { $("#submitBtn").disabled = false; }
  });

  /* ---------- Cadangan: unduh & pulihkan ---------- */
  $("#exportBtn").addEventListener("click", async () => {
    if (!projects.length) return toast("Belum ada portofolio untuk dicadangkan.");
    try {
      const items = [];
      for (const p of projects) {
        const photo = p.photo instanceof Blob ? p.photo : await storage.downloadPhoto(p.photoPath);
        items.push({ ...toRecord(p), photo: await blobToDataURL(photo) });
      }
      const blob = new Blob([JSON.stringify({ app: "dwitama-portfolio", version: 2, exportedAt: new Date().toISOString(), projects: items })], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `dwitama-portofolio-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      toast("Cadangan diunduh. Simpan file ini di tempat aman.");
    } catch { toast("Gagal membuat cadangan."); }
  });
  $("#importBtn").addEventListener("click", () => $("#importFile").click());
  $("#importFile").addEventListener("change", async e => {
    const file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.projects;
      if (!Array.isArray(list)) throw new Error("format");
      const have = new Set(projects.map(p => p.id));
      let added = 0, skipped = 0;
      for (const it of list) {
        if (!it || typeof it.photo !== "string" || !it.photo.startsWith("data:image/") || have.has(it.id)) { skipped++; continue; }
        const rec = {
          id: String(it.id || uid()),
          title: String(it.title || "Tanpa judul").slice(0, 70),
          category: CATEGORIES.includes(it.category) ? it.category : CATEGORIES[0],
          date: /^\d{4}-\d{2}-\d{2}$/.test(it.date || "") ? it.date : "",
          client: String(it.client || "").slice(0, 50),
          description: String(it.description || "").slice(0, 220),
          photo: dataURLToBlob(it.photo), createdAt: Number(it.createdAt) || Date.now()
        };
        const saved = await storage.put(rec);
        projects.push(hydrate(saved)); have.add(rec.id); added++;
      }
      projects.sort(byNewest); render(); updateStatus();
      toast(`${added} portofolio dipulihkan${skipped ? `, ${skipped} dilewati` : ""}.`);
    } catch (err) {
      console.error("Gagal mengimpor cadangan portofolio.", err);
      toast("Gagal memulihkan cadangan. Periksa format file, koneksi, dan akses admin.");
    }
  });

  /* ---------- Mode kelola ---------- */
  function setAdmin(on) {
    document.body.classList.toggle("is-admin", on);
    $("#adminToggle").textContent = on ? "Keluar mode kelola" : "Kelola galeri";
    if (on) updateStatus();
  }
  const loginError = $("#adminLoginError"), loginForm = $("#adminLoginForm");
  async function refreshProjects(notify = false) {
    galleryLoadError = "";
    try {
      projects = (await storage.all()).map(hydrate).sort(byNewest);
    } catch (err) {
      console.error("Gagal memuat galeri Supabase.", err);
      projects = [];
      galleryLoadError = "Galeri online gagal dimuat. Muat ulang halaman atau coba lagi nanti.";
      if (notify) toast("Galeri online gagal dimuat. Periksa koneksi dan pengaturan Supabase.");
    }
    render(); updateStatus();
  }
  async function syncAdminSession(session) {
    if (session) {
      try {
        const { data, error } = await requireSupabase().rpc("is_portfolio_admin");
        if (error) throw error;
        if (data !== true) {
          loginError.textContent = "Akun ini belum diberi akses admin. Hubungi pengelola situs.";
          if (!loginDlg.open) openDlg(loginDlg);
          const { error: signOutError } = await supabaseClient.auth.signOut();
          if (signOutError) console.error("Gagal membersihkan sesi admin yang tidak diizinkan.", signOutError);
          adminSession = null; setAdmin(false);
          await refreshProjects();
          return;
        }
      } catch (err) {
        console.error("Gagal memeriksa hak akses admin Supabase.", err);
        loginError.textContent = "Hak akses admin belum siap. Periksa konfigurasi Supabase.";
        if (!loginDlg.open) openDlg(loginDlg);
        try {
          const { error: signOutError } = await supabaseClient.auth.signOut();
          if (signOutError) throw signOutError;
        }
        catch (signOutError) { console.error("Gagal membersihkan sesi yang tidak terverifikasi.", signOutError); }
        adminSession = null; setAdmin(false);
        await refreshProjects();
        return;
      }
    }
    adminSession = session;
    setAdmin(Boolean(session));
    if (session && loginDlg.open) loginDlg.close();
    await refreshProjects(Boolean(session));
  }
  $("#closeAdminLogin").addEventListener("click", () => loginDlg.close());
  loginDlg.addEventListener("close", () => {
    syncLock();
    loginForm.reset();
    loginError.textContent = "";
  });
  loginForm.addEventListener("submit", async e => {
    e.preventDefault(); loginError.textContent = "";
    $("#adminLoginSubmit").disabled = true;
    try {
      const { error } = await requireSupabase().auth.signInWithPassword({
        email: $("#adminEmail").value.trim(), password: $("#adminPassword").value
      });
      if (error) throw error;
    } catch (err) {
      console.error("Login admin Supabase gagal.", err);
      loginError.textContent = "Tidak bisa masuk. Periksa email, kata sandi, dan koneksi.";
    } finally { $("#adminLoginSubmit").disabled = false; }
  });
  $("#adminToggle").addEventListener("click", async () => {
    if (!supabaseClient) return toast("Konfigurasi Supabase belum tersedia.");
    if (adminSession) {
      try {
        const { error } = await supabaseClient.auth.signOut();
        if (error) throw error;
      } catch (err) {
        console.error("Gagal keluar dari sesi admin.", err);
        toast("Gagal keluar. Coba lagi.");
      }
      return;
    }
    loginError.textContent = "";
    openDlg(loginDlg);
    setTimeout(() => $("#adminEmail").focus(), 30);
  });

  /* ---------- Perencana WhatsApp ---------- */
  const pl = { service: $("#plService"), pax: $("#plPax"), dest: $("#plDest"), date: $("#plDate"), note: $("#plNote") };
  pl.date.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  function updatePlanner() {
    const svc = SERVICES[pl.service.value];
    const c = CONTACTS[svc.line];
    const pax = Math.min(99, Math.max(1, parseInt(pl.pax.value, 10) || 1));
    const lines = [`Halo Dwitama Amanah Wisata, saya ingin berkonsultasi tentang ${svc.name.toLowerCase()}.`];
    if (pl.dest.value.trim()) lines.push(`Tujuan: ${pl.dest.value.trim()}`);
    if (pl.date.value) lines.push(`Tanggal berangkat: ${fmtLongDate(pl.date.value)}`);
    lines.push(`Jumlah orang: ${pax}`);
    if (pl.note.value.trim()) lines.push(`Catatan: ${pl.note.value.trim()}`);
    const text = lines.join("\n");
    const bubble = $("#plPreview");
    if (bubble.textContent !== text) { bubble.textContent = text; bubble.classList.add("flash"); setTimeout(() => bubble.classList.remove("flash"), 220); }
    $("#plSend").href = `https://wa.me/${c.num}?text=${encodeURIComponent(text)}`;
    $("#plSendTo").textContent = `Dikirim ke WhatsApp ${c.label} · ${c.show}`;
  }
  Object.values(pl).forEach(el => el.addEventListener("input", updatePlanner));
  $("#plMinus").addEventListener("click", () => { pl.pax.value = Math.max(1, (parseInt(pl.pax.value, 10) || 1) - 1); updatePlanner(); });
  $("#plPlus").addEventListener("click", () => { pl.pax.value = Math.min(99, (parseInt(pl.pax.value, 10) || 1) + 1); updatePlanner(); });
  $("#plannerForm").addEventListener("submit", e => e.preventDefault());
  $$(".service-ask").forEach(btn => btn.addEventListener("click", () => {
    pl.service.value = btn.dataset.service; updatePlanner();
    $("#kontak").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => pl.dest.focus({ preventScroll: true }), 500);
  }));

  /* ---------- Navigasi, progres scroll, hero ---------- */
  const nav = $("#mainNav"), menuBtn = $("#menuToggle");
  menuBtn.addEventListener("click", () => { const o = nav.classList.toggle("open"); menuBtn.setAttribute("aria-expanded", String(o)); });
  $$("#mainNav a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); }));

  const progress = $("#progress");
  let ticking = false;
  window.addEventListener("scroll", () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      ticking = false;
    });
  }, { passive: true });

  if ("IntersectionObserver" in window) {
    const links = new Map($$("[data-nav]").map(a => [a.dataset.nav, a]));
    const io = new IntersectionObserver(entries => entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach((a, id) => a.classList.toggle("active", id === en.target.id));
    }), { rootMargin: "-40% 0px -55% 0px" });
    ["beranda", "layanan", "portofolio", "tentang", "kontak"].forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  const hero = $(".hero");
  if (matchMedia("(hover:hover) and (pointer:fine)").matches && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
    hero.addEventListener("pointermove", e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      hero.style.setProperty("--px", (x * 2 - 1).toFixed(3));
      hero.style.setProperty("--py", (y * 2 - 1).toFixed(3));
      hero.style.setProperty("--gx", (x * 100).toFixed(1) + "%");
      hero.style.setProperty("--gy", (y * 100).toFixed(1) + "%");
    });
    hero.addEventListener("pointerleave", () => ["--px", "--py", "--gx", "--gy"].forEach(v => hero.style.removeProperty(v)));
  }

  $("#year").textContent = new Date().getFullYear();

  /* ---------- Mulai ---------- */
  (async function init() {
    updatePlanner();
    if (!supabaseClient) {
      galleryLoadError = "Konfigurasi Supabase belum tersedia.";
      setAdmin(false); render(); updateStatus();
      return;
    }
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") {
        setTimeout(() => { void syncAdminSession(session); }, 0);
      }
    });
    try {
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      await syncAdminSession(data.session);
    } catch (err) {
      console.error("Gagal memulai koneksi Supabase.", err);
      galleryLoadError = "Koneksi ke galeri online gagal. Periksa konfigurasi dan koneksi internet.";
      setAdmin(false); render(); updateStatus();
    }
  })();
})();
