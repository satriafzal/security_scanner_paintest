# Static Security Scanner (SAST)

Tool **Static Application Security Testing (SAST)** berbasis Node.js (ES Modules) tanpa dependensi eksternal (*zero dependencies*). Dirancang untuk mendeteksi potensi celah keamanan pada proyek web (khususnya Laravel dan Vue) melalui analisis pola statis, deteksi *technology stack* otomatis, serta integrasi langsung ke **GitHub Actions** dan **CLI lokal**.

---

## Fitur Utama

- **Zero External Dependencies** — Dibangun sepenuhnya menggunakan modul bawaan Node.js (`node:fs`, `node:path`).
- **Auto-Detect Technology Stack** — Mengenali *stack* proyek secara otomatis dan hanya mengaktifkan *rule* yang relevan untuk meminimalkan *false positive*.
- **Dukungan Monorepo** — Menelusuri berkas manifest (`package.json`, `composer.json`, `requirements.txt`, dan *marker* proyek) secara rekursif hingga kedalaman 3 direktori sambil mengabaikan `node_modules`, `vendor`, dan `.git`.
- **Toleran terhadap JSON Rusak** — Kegagalan *parsing* JSON ditangani secara aman tanpa menghentikan proses pemindaian.
- **Laporan Markdown Terstruktur** — Menghasilkan ringkasan, daftar temuan beserta lokasi berkas/baris, cuplikan kode, penjelasan, dan rekomendasi mitigasi.
- **CI/CD Ready** — Mendukung *Reusable Composite Action* (`action.yml`), penulisan otomatis ke `$GITHUB_STEP_SUMMARY`, dan *exit code* deterministik.

---

## Persyaratan Sistem

- **Node.js** versi `18.x` atau lebih baru (disarankan `20.x`).

---

## Struktur Proyek

```text
.
├── action.yml              # Definisi Composite GitHub Action
├── package.json            # Konfigurasi ESM, script npm, dan binary CLI
├── scanner/
│   ├── detect.js           # Modul deteksi technology stack (mendukung monorepo)
│   ├── rules.js            # Definisi rule keamanan (ID, tingkat, tech, pola regex, mitigasi)
│   └── index.js            # Entry point CLI, engine pemindaian, dan generator laporan Markdown
└── contoh/                 # Fixture pengujian (kode rentan, aman, dan skenario deteksi)
```

---

## Deteksi Teknologi

Modul `deteksiTech(root)` pada `scanner/detect.js` selalu menyertakan kategori `umum` dan mendeteksi *stack* berikut:

| Teknologi | Indikator Deteksi |
| --- | --- |
| `laravel` | Berkas `artisan` atau dependensi `laravel/framework` pada `composer.json` (`require` / `require-dev`) |
| `php` | Berkas `composer.json` valid |
| `vue` | Dependensi `vue` pada `package.json` (`dependencies` / `devDependencies`) |
| `nuxt` | Dependensi `nuxt` pada `package.json` |
| `react` | Dependensi `react` pada `package.json` |
| `next` | Dependensi `next` pada `package.json` |
| `express` | Dependensi `express` pada `package.json` |
| `node` | Berkas `package.json` valid |
| `django` | Berkas `manage.py` atau entri `django` pada `requirements.txt` |
| `flask` | Entri `flask` pada `requirements.txt` |
| `wordpress` | Berkas `wp-config.php` atau direktori `wp-content` |
| `docker` | Berkas `Dockerfile` |

---

## Rule Keamanan Aktif

| ID Rule | Tingkat | Target Tech | Ekstensi | Deskripsi |
| --- | --- | --- | --- | --- |
| `LARAVEL-SQLI-001` | `TINGGI` | `laravel` | `.php` | Deteksi potensi SQL Injection pada `whereRaw()` dengan interpolasi/konkatenasi variabel PHP |
| `BLADE-XSS-001` | `TINGGI` | `laravel` | `.blade.php` | Deteksi potensi XSS dari rendering HTML tanpa *escaping* (`{!! !!}`) |
| `VUE-XSS-001` | `TINGGI` | `vue`, `nuxt` | `.vue` | Deteksi potensi XSS dari penggunaan direktif `v-html` |

---

## Penggunaan CLI

### Eksekusi Langsung via `npx` (Tanpa Instalasi)

Jalankan langsung pada direktori proyek target tanpa perlu melakukan *clone* atau instalasi permanen:

```bash
# Memindai direktori kerja saat ini
npx github:satriafzal/security_scanner_paintest

# Memindai direktori tertentu dan menyimpan laporan Markdown
npx github:satriafzal/security_scanner_paintest ./path-proyek --output laporan-keamanan.md
```

### Instalasi CLI Global

Pasang binary `security-scan` secara global agar dapat dieksekusi dari direktori mana pun tanpa memodifikasi repositori target:

```bash
# Instalasi langsung dari GitHub
npm install -g github:satriafzal/security_scanner_paintest

# Atau tautkan dari repositori lokal (untuk pengembangan)
npm link
```

Sintaks pemakaian global:

```bash
security-scan [direktori-target] [--output | -o <path-laporan>]
```

Contoh:

```bash
security-scan
security-scan D:\projects\aplikasi-web
security-scan D:\projects\aplikasi-web --output laporan-keamanan.md
```

### Eksekusi dari Repositori Lokal

Jika dijalankan dari dalam direktori repositori scanner ini:

```bash
# Memindai direktori kerja saat ini
npm run scan

# Memindai direktori target tertentu
npm run scan -- <path-direktori>

# Menyimpan output laporan ke berkas Markdown
npm run scan -- <path-direktori> --output laporan-keamanan.md
```

---

## Integrasi GitHub Actions

Tambahkan workflow pada repositori target di `.github/workflows/security-scan.yml`:

```yaml
name: Pemindaian Keamanan

on:
  push:
    branches:
      - main
      - master
  pull_request:
  workflow_dispatch:

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - name: Ambil kode project
        uses: actions/checkout@v4

      - name: Jalankan pemindaian keamanan
        uses: satriafzal/security_scanner_paintest@main
```

### Parameter Input (`action.yml`)

| Input | Deskripsi | Wajib | Default |
| --- | --- | --- | --- |
| `target` | Direktori target yang akan dipindai | Tidak | `.` |
| `node-version` | Versi runtime Node.js pada runner | Tidak | `20` |

Laporan hasil pemindaian akan ditulis ke *standard output* serta dilampirkan secara otomatis ke **GitHub Actions Job Summary** (`$GITHUB_STEP_SUMMARY`).

---

## Status Laporan & Exit Code

| Kondisi | Status Laporan | Exit Code |
| --- | --- | --- |
| Ditemukan >= 1 kerentanan tingkat `TINGGI` | `BAHAYA (ditemukan kerentanan tingkat TINGGI)` | `1` |
| Tidak ada tingkat `TINGGI`, namun terdapat temuan `SEDANG`/`RENDAH` | `PERINGATAN (ditemukan potensi kerentanan)` | `0` |
| Tidak ditemukan potensi kerentanan | `SUKSES` | `0` |
