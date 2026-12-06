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

---

## Pemasangan di GitHub Actions (Repo Scanner Private)

Ikuti 3 langkah berikut agar scanner di repo private **`satriafzal/security_scanner_paintest`** bisa dipakai otomatis di repo project web kamu yang lain.

### Langkah 1: Push repo `security_scanner_paintest` ini ke GitHub
Pastikan semua file terbaru (termasuk `action.yml`, `scanner/`, dan `package.json`) sudah di-commit dan di-push ke GitHub.

### Langkah 2: Buat Token Akses (Fine-Grained PAT) — cukup 1 kali saja
1. Buka **GitHub.com** → klik foto profil di pojok kanan atas → **Settings**.
2. Di menu kiri paling bawah, klik **Developer settings** → **Personal access tokens** → **Fine-grained tokens**.
3. Klik **Generate new token**:
   - **Token name:** `security-scanner-readonly`
   - **Expiration:** pilih durasi (mis. 90 hari atau 1 tahun)
   - **Repository access:** pilih **Only select repositories** → pilih **`satriafzal/security_scanner_paintest`** saja.
   - **Permissions** → buka **Repository permissions** → ubah **Contents** menjadi **Read-only**.
4. Klik **Generate token** lalu **salin tokennya** (dimulai dengan `github_pat_...`).

### Langkah 3: Pasang di Repo Project Web Kamu
Lakukan ini di setiap repo project web yang ingin dipindai:

1. **Simpan Secret:**
   - Buka repo project web kamu di GitHub → tab **Settings** → **Secrets and variables** → **Actions**.
   - Klik **New repository secret**:
     - **Name:** `SCANNER_TOKEN`
     - **Secret:** tempel token `github_pat_...` dari Langkah 2.
   - Klik **Add secret**.

2. **Tambahkan File Workflow:**
   Buat file baru di repo project web kamu pada path `.github/workflows/security-scan.yml` dengan isi berikut:

```yaml
name: Pemindaian Keamanan

on:
  push:
    branches: [main, master]
  pull_request:
  workflow_dispatch: # memunculkan tombol Run workflow manual

jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - name: Ambil kode project
        uses: actions/checkout@v4
        with:
          path: project

      - name: Ambil security-scanner
        uses: actions/checkout@v4
        with:
          repository: satriafzal/security_scanner_paintest
          token: ${{ secrets.SCANNER_TOKEN }}
          path: scanner

      - name: Jalankan pemindaian keamanan
        uses: ./scanner
        with:
          target: project
```

3. **Lihat Hasilnya:**
   - Lakukan `git push` pada repo project web kamu (atau buka tab **Actions** → **Pemindaian Keamanan** → klik **Run workflow**).
   - Klik run terbaru untuk melihat **Summary** laporan Markdown Bahasa Indonesia:
     - **Centang hijau (SUKSES)** → tidak ada temuan tingkat `TINGGI`.
     - **Silang merah (BAHAYA)** → ditemukan kerentanan tingkat `TINGGI` lengkap dengan lokasi file, baris, cuplikan kode, penjelasan, dan saran perbaikannya.
