# Security Scanner Statis (Laravel + Vue & Multi-Tech)

Scanner keamanan statis berbasis Node.js murni (tanpa dependensi eksternal) dengan deteksi teknologi otomatis dan laporan Markdown berbahasa Indonesia.

## Pemakaian Lokal

```bash
# Pindai folder proyek saat ini
npm run scan

# Pindai folder proyek lain
npm run scan -- ../nama-project-kamu

# Simpan laporan ke file Markdown
npm run scan -- ../nama-project-kamu --output laporan-keamanan.md
```

### Pasang Perintah Global `security-scan` (Bisa Dipakai dari Folder Mana Saja)

Jalankan sekali dari folder repo ini:

```bash
npm link
```

Setelah itu, kamu bisa menjalankan `security-scan` dari CMD/terminal di folder project mana pun tanpa menambahkan file ke repo project tersebut:

```bash
security-scan
security-scan D:\path\ke\project-lain
security-scan D:\path\ke\project-lain --output laporan.md
```

---

## Pemasangan di GitHub Actions

Tambahkan file `.github/workflows/security-scan.yml` di repo project web kamu dengan isi berikut:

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

### Cara Melihat Hasil
1. Lakukan `git push` pada repo project web kamu (atau buka tab **Actions** → **Pemindaian Keamanan** → klik **Run workflow**).
2. Klik run terbaru untuk melihat **Summary** laporan Markdown Bahasa Indonesia:
   - **Centang hijau (SUKSES)** → tidak ada temuan tingkat `TINGGI`.
   - **Silang merah (BAHAYA)** → ditemukan kerentanan tingkat `TINGGI` lengkap dengan lokasi file, baris, cuplikan kode, penjelasan, dan saran perbaikannya.
