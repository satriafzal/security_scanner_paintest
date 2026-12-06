# PRD: Fitur Auto-Detect Teknologi pada Security Scanner

## 1. Latar Belakang
Scanner keamanan statis berbasis Node.js (ES Modules, tanpa library tambahan) yang
dijalankan di GitHub Actions untuk project web (utamanya Laravel + Vue).
Saat ini semua rules dijalankan ke semua project, sehingga banyak false positive
dan tidak efisien.

Struktur saat ini:
- `scanner/index.js` : menelusuri file, mencocokkan rules, membuat laporan Markdown
- `scanner/rules.js` : array rules (id, tingkat, file, pola, judul, penjelasan, saran)

## 2. Tujuan
Scanner mengenali teknologi yang dipakai project secara otomatis, lalu hanya
menjalankan rules yang relevan.

## 3. Di Luar Cakupan (JANGAN dikerjakan)
- Integrasi AI/LLM
- Komentar otomatis di Pull Request
- Penambahan rules baru di luar yang sudah ada
- Library/dependency tambahan

## 4. Kebutuhan Fungsional

### 4.1 File baru: `scanner/detect.js`
- Export fungsi `deteksiTech(root)` yang mengembalikan array string.
- `"umum"` selalu ada di hasil (untuk rules seperti hardcoded secret).
- Aturan deteksi:

| Tech | Kondisi |
|---|---|
| laravel | ada file `artisan` ATAU composer.json punya `laravel/framework` |
| php | ada composer.json |
| vue | package.json punya `vue` |
| nuxt | package.json punya `nuxt` |
| react | package.json punya `react` |
| next | package.json punya `next` |
| express | package.json punya `express` |
| node | ada package.json |
| django | ada `manage.py` ATAU requirements.txt berisi `django` |
| flask | requirements.txt berisi `flask` |
| wordpress | ada `wp-config.php` ATAU folder `wp-content` |
| docker | ada `Dockerfile` |

- Parsing package.json dan composer.json memakai `JSON.parse`, cek di
  `dependencies` dan `devDependencies` / `require` dan `require-dev`
  (bukan sekadar `includes` string). Bungkus dengan try/catch jika JSON rusak
  (jangan crash, cukup lewati file itu).
- Support **monorepo**: cari package.json, composer.json, requirements.txt
  secara rekursif (maks kedalaman 3 folder), abaikan `node_modules`, `vendor`,
  `.git`. Gabungkan hasil dari semua folder.

### 4.2 Update `scanner/rules.js`
- Tambahkan field `tech` (array string) di SETIAP rule.
- Pemetaan:
  - Rule Laravel/Blade -> `["laravel"]`
  - Rule Vue -> `["vue", "nuxt"]`
  - Rule secret/umum -> `["umum"]`
- Rule yang sudah ada tidak boleh dihapus.

### 4.3 Update `scanner/index.js`
- Panggil `deteksiTech(ROOT)` di awal.
- Filter rules: hanya rule yang `tech`-nya beririsan dengan hasil deteksi.
- Tampilkan "Teknologi terdeteksi: ..." di console dan di bagian atas laporan.
- Tampilkan jumlah rule aktif dari total rule (contoh: "Rule aktif: 4 dari 7").

## 5. Kebutuhan Non-Fungsional
- Hanya modul bawaan Node (`fs`, `path`).
- Semua teks output untuk user dalam **Bahasa Indonesia**.
- Komentar kode singkat dalam Bahasa Indonesia.
- Format laporan yang ada tidak diubah selain penambahan info tech.
- Exit code tetap: 1 jika ada temuan tingkat TINGGI, selain itu 0.

## 6. Skenario Pengujian
Buat folder `contoh/` berisi mini project:

| Folder | Isi | Hasil deteksi yang diharapkan |
|---|---|---|
| `contoh/laravel-vue/` | artisan, composer.json, package.json (vue), file rentan | umum, laravel, php, vue, node |
| `contoh/express/` | package.json (express), file rentan | umum, express, node (rules Laravel/Vue TIDAK jalan) |
| `contoh/kosong/` | tanpa penanda apa pun | umum saja |
| `contoh/monorepo/` | `backend/` (laravel) + `frontend/` (vue) | laravel dan vue sekaligus |
| `contoh/json-rusak/` | package.json isinya rusak | tidak crash, hasil: umum |

Jalankan: `node scanner/index.js contoh/<nama>` dan tampilkan outputnya.

## 7. Kriteria Selesai
- [ ] Kelima skenario menghasilkan output sesuai tabel di atas
- [ ] Tidak ada error saat dijalankan
- [ ] Tidak ada dependency baru di package.json
- [ ] Semua rule lama masih ada dan punya field `tech`
- [ ] Output laporan seluruhnya Bahasa Indonesia
- [ ] Ringkasan akhir: file apa saja yang diubah/dibuat dan alasannya

## 8. WORKFLOW (WAJIB DIIKUTI)

Kerjakan bertahap. **Berhenti dan tunggu konfirmasi saya di akhir setiap fase.**

**Fase 0: Pemahaman**
- Baca seluruh PRD ini dan kode yang ada di `scanner/`.
- Tulis rencana singkat (maks 10 baris) + pertanyaan jika ada yang ambigu.
- Jangan menulis kode. Tunggu persetujuan.

**Fase 1: detect.js**
- Buat `scanner/detect.js` sesuai 4.1.
- Buat skenario uji `contoh/` yang relevan, tes fungsi secara terpisah.
- Tampilkan hasil tes. Tunggu konfirmasi.

**Fase 2: Integrasi**
- Update `rules.js` (4.2) dan `index.js` (4.3).
- Jalankan kelima skenario di bagian 6, tampilkan output tiap skenario.
- Tunggu konfirmasi.

**Fase 3: Verifikasi**
- Centang checklist bagian 7 satu per satu, sertakan bukti (output).
- Jika ada yang gagal, perbaiki, jangan melanjutkan sebelum semua lolos.
- Tulis ringkasan akhir.

**Aturan umum:**
- Satu fase = satu commit dengan pesan Bahasa Indonesia (contoh:
  `fitur: tambah detect.js untuk auto-detect teknologi`).
- Jika menemukan hal di luar PRD yang perlu diubah, tanyakan dulu, jangan
  langsung dikerjakan.
- Jangan mengklaim "selesai" tanpa menjalankan tesnya.