import fs from 'node:fs';
import path from 'node:path';

const FOLDER_DIABAIKAN = new Set(['node_modules', 'vendor', '.git']);
const MAKS_KEDALAMAN = 3;

// Baca dan parse file JSON dengan aman agar JSON rusak tidak membuat scanner crash
function bacaJsonAman(filePath) {
  try {
    const isi = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const data = JSON.parse(isi);
    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
}

// Cek apakah suatu paket terdaftar pada bagian dependensi objek JSON
function punyaDependensi(data, namaBagianList, namaPaket) {
  for (const bagian of namaBagianList) {
    const daftar = data[bagian];
    if (
      daftar &&
      typeof daftar === 'object' &&
      !Array.isArray(daftar) &&
      Object.prototype.hasOwnProperty.call(daftar, namaPaket)
    ) {
      return true;
    }
  }
  return false;
}

// Periksa paket Python pada file requirements.txt
function periksaRequirements(filePath, hasil) {
  try {
    const isi = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
    const barisList = isi.split(/\r?\n/);

    for (const barisMentah of barisList) {
      // Abaikan komentar dan baris kosong
      const baris = barisMentah.split('#')[0].trim().toLowerCase();
      if (!baris) {
        continue;
      }

      if (/^django(?:\b|[\s=<>!~\[;]|$)/.test(baris)) {
        hasil.add('django');
      }
      if (/^flask(?:\b|[\s=<>!~\[;]|$)/.test(baris)) {
        hasil.add('flask');
      }
    }
  } catch {
    // Lewati file jika tidak bisa dibaca
  }
}

// Periksa file dan folder penanda pada satu direktori, lalu telusuri subdirektori hingga maks kedalaman
function telusuriDeteksi(direktori, kedalaman, hasil) {
  let entri;
  try {
    entri = fs.readdirSync(direktori, { withFileTypes: true });
  } catch {
    return;
  }

  for (const item of entri) {
    if (item.isSymbolicLink()) {
      continue;
    }

    const nama = item.name;
    const pathLengkap = path.join(direktori, nama);

    if (item.isDirectory()) {
      if (FOLDER_DIABAIKAN.has(nama)) {
        continue;
      }

      if (nama === 'wp-content') {
        hasil.add('wordpress');
      }

      if (kedalaman < MAKS_KEDALAMAN) {
        telusuriDeteksi(pathLengkap, kedalaman + 1, hasil);
      }
      continue;
    }

    if (!item.isFile()) {
      continue;
    }

    if (nama === 'artisan') {
      hasil.add('laravel');
    } else if (nama === 'manage.py') {
      hasil.add('django');
    } else if (nama === 'wp-config.php') {
      hasil.add('wordpress');
    } else if (nama === 'Dockerfile') {
      hasil.add('docker');
    } else if (nama === 'composer.json') {
      const data = bacaJsonAman(pathLengkap);
      if (data) {
        hasil.add('php');
        if (punyaDependensi(data, ['require', 'require-dev'], 'laravel/framework')) {
          hasil.add('laravel');
        }
      }
    } else if (nama === 'package.json') {
      const data = bacaJsonAman(pathLengkap);
      if (data) {
        hasil.add('node');
        const bagian = ['dependencies', 'devDependencies'];
        if (punyaDependensi(data, bagian, 'vue')) {
          hasil.add('vue');
        }
        if (punyaDependensi(data, bagian, 'nuxt')) {
          hasil.add('nuxt');
        }
        if (punyaDependensi(data, bagian, 'react')) {
          hasil.add('react');
        }
        if (punyaDependensi(data, bagian, 'next')) {
          hasil.add('next');
        }
        if (punyaDependensi(data, bagian, 'express')) {
          hasil.add('express');
        }
      }
    } else if (nama === 'requirements.txt') {
      periksaRequirements(pathLengkap, hasil);
    }
  }
}

// Deteksi daftar teknologi yang digunakan pada direktori proyek (termasuk monorepo)
export function deteksiTech(root) {
  const hasil = new Set(['umum']);

  if (!root) {
    return Array.from(hasil);
  }

  const rootAbsolut = path.resolve(root);
  if (fs.existsSync(rootAbsolut) && fs.statSync(rootAbsolut).isDirectory()) {
    telusuriDeteksi(rootAbsolut, 0, hasil);
  }

  return Array.from(hasil);
}
