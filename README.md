# Dwitama Amanah Wisata — Website Portofolio (v5)

## Cara menjalankan
1. Pastikan konfigurasi dan database Supabase mengikuti bagian **Galeri online** di bawah.
2. Jalankan situs melalui VS Code Live Server atau hosting HTTPS; jangan membuka `index.html` sebagai `file://`.
3. Login melalui **Kelola galeri** di footer, lalu pilih **Tambah Portofolio**.
4. Isi judul, kategori, tanggal, deskripsi, pilih/seret foto, centang izin publikasi, lalu simpan.

## Yang baru di v5
File baru: `v5.css` dan `v5.js`.
- Globe 3D interaktif di hero: bola penerbangan bergerak berurutan dari Jakarta melalui 25 kota tujuan, lalu kembali ke Jakarta. Kota tujuan: Makkah, Madinah, Jeddah, Dubai, Kairo, Istanbul, Zurich, Roma, Paris, London, Nairobi, Cape Town, New York, Rio de Janeiro, Bangkok, Hanoi, Kuala Lumpur, Singapura, Manila, Beijing, Seoul, Tokyo, Bali, Sydney, dan Auckland. Seret globe untuk memutar atau pilih kota lalu **Rencanakan ke ...** untuk mengisi perencana. Ubah daftar `CITIES` di `v5.js` untuk mengatur rute.
- Perencana bertahap 3 langkah: Layanan, Detail, Kirim.
- Bagian destinasi menampilkan enam kota populer; 19 kota tujuan lainnya tersedia di globe dan pilihan kota tambahan pada perencana.
- Tombol tema terang/gelap di menu; pilihan tersimpan di browser.

## Yang baru di v4
File baru: `v4.css` dan `v4.js`. `app.js` hanya ditambah pengurutan galeri dan jumlah hasil.
- **Detail layanan**: klik kartu layanan atau tab untuk melihat rincian; tombol langsung mengisi perencana.
- **Destinasi populer**: panel yang melebar saat disentuh kursor atau diketuk; "Rencanakan ke ..." mengisi layanan dan tujuan di perencana.
- **Alur layanan**: 4 langkah dengan garis progres, berganti otomatis lalu berhenti saat diklik.
- Galeri: urutkan (terbaru/terlama/A–Z) dan penghitung hasil. Lightbox: tombol "Tanya layanan serupa".
- Perencana: chip tanggal cepat dan tombol **Salin pesan**.
- Tampilan: teks emas berkilau, pita layanan berjalan, titik navigasi bagian, cahaya lembut mengikuti kursor, parallax hero.
- Teks di bagian detail layanan, destinasi, dan alur layanan bersifat umum; sesuaikan di `v4.js` (objek `SVC`, `DEST`, `STEPS`).
- Kembali ke v3: hapus `v4.css`, `v4.js` dan dua barisnya di `index.html`.

## Yang baru di v3 (interaksi)
File baru: `effects.css` dan `effects.js` (logika galeri di `app.js` tidak diubah; hapus kedua file + 3 baris di `index.html` untuk kembali ke v2).
- Partikel emas di hero yang menjauh/terhubung ke kursor, kata layanan yang berganti otomatis, klik ilustrasi untuk percikan emas.
- Elemen muncul halus saat di-scroll, angka statistik menghitung naik.
- Kartu layanan dan portofolio miring 3D dengan cahaya mengikuti kursor; foto galeri fade-in dengan efek shimmer.
- Tombol magnetik dengan efek ripple; header mengecil dan bersembunyi saat scroll turun; tombol ke atas dengan cincin progres.
- Perencana: chip tujuan populer sekali klik. Lightbox: klik foto untuk zoom, gerakkan kursor untuk menggeser.
- Semua efek mati otomatis jika perangkat memakai pengaturan "kurangi gerakan".

## Yang baru di v2
- Logo resmi (DAW) dipasang di header, footer, bagian Tentang Kami, dan favicon (folder `assets/`).
**Tampilan & interaksi**
- Pesawat mengorbit di hero, globe bumi dan cahaya emas mengikuti gerak kursor.
- Menu aktif mengikuti bagian yang sedang dilihat, plus garis progres scroll.
- Galeri: pencarian, filter dengan jumlah item, lightbox (panah kiri/kanan, geser di HP).
- Kartu layanan punya tombol **Tanya layanan ini** yang mengisi perencana otomatis.
- Perencana WhatsApp: pilih layanan, tujuan, tanggal, jumlah orang, lihat pratinjau pesan, lalu kirim ke nomor yang sesuai (Tiket, Hotel, atau Hotline).
- Tombol WhatsApp dan Instagram melayang, notifikasi dengan **Urungkan** saat menghapus.

**Penyimpanan lokal pada versi sebelum Supabase (informasi migrasi)**
- Menutup tab atau browser **tidak** menghapus portofolio.
- v1 memakai `localStorage` (batas ±5 MB), sehingga 1–2 foto sudah bisa membuatnya penuh. v2 memakai **IndexedDB** (kapasitas jauh lebih besar) dan foto otomatis diperkecil (maks 1600 px) sehingga puluhan foto muat.
- Data v1 yang sudah ada dipindahkan otomatis saat halaman dibuka.
- Data bisa hilang jika: riwayat/data situs browser dihapus, memakai mode privat/incognito, atau berpindah browser/perangkat.
- Jika masih memakai versi lama, **Unduh cadangan** menyimpan portofolio ke file `.json`. Impor file itu setelah versi Supabase online siap.

## Galeri online (Supabase)
Galeri menggunakan Supabase Database untuk informasi portofolio, Supabase Storage untuk foto, dan Supabase Auth untuk login admin.

### Setup pertama kali
1. Pastikan `supabase-config.js` berisi Project URL dan **publishable key** proyek Supabase. Kunci ini memang digunakan frontend; jangan pernah menaruh `service_role` key atau password database di file situs.
2. Buka **SQL Editor** di Supabase, salin seluruh isi `supabase-schema.sql`, lalu jalankan.
3. Di **Authentication → Users**, buat akun admin dengan email dan password kuat. Pendaftaran publik tidak diperlukan.
4. Salin UUID akun admin tersebut, lalu jalankan di SQL Editor:
   ```sql
   insert into public.portfolio_admins (user_id)
   values ('UUID-AKUN-ADMIN');
   ```
5. Matikan pendaftaran pengguna publik di pengaturan **Authentication**. Akses tulis tetap dibatasi oleh Row Level Security dan daftar `portfolio_admins`.
6. Jalankan situs melalui HTTPS atau server lokal seperti VS Code Live Server. Jangan membuka `index.html` sebagai `file://`.
7. Tekan **Kelola galeri** untuk masuk dengan akun admin. Pengunjung umum hanya dapat membaca portofolio yang dipublikasikan.

### Memindahkan portofolio lama
Sebelum mengganti versi situs lama, masuk ke mode kelola di browser yang menyimpan galeri, lalu pilih **Unduh cadangan**. Setelah Supabase siap dan versi baru dibuka lewat HTTPS, login sebagai admin dan pilih **Pulihkan cadangan**. Simpan file cadangan di tempat aman dan hapus setelah tidak dibutuhkan.

Bucket foto bersifat publik agar foto portofolio dapat dilihat pengunjung, tetapi unggah dan hapus hanya diizinkan untuk admin. Unggah hanya foto yang sudah mendapat persetujuan pelanggan; jangan unggah paspor, tiket, nomor telepon, atau informasi sensitif lainnya.

## Privasi
Minta persetujuan pelanggan sebelum menampilkan foto, nama, bukti pemesanan, nomor tiket, paspor, nomor telepon, atau detail perjalanan. Jangan tampilkan dokumen identitas maupun data sensitif pelanggan. File cadangan berisi data pelanggan, jadi simpan dengan aman.
