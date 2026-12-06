#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { deteksiTech } from './detect.js';
import { rules } from './rules.js';

const FOLDER_DIABAIKAN = new Set(['node_modules', 'vendor', '.git']);
const PANJANG_MAKS_CUPLIKAN = 200;

function parseArgumen(argv) {
  let direktoriTarget = process.cwd();
  let fileOutput = null;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--output' || arg === '-o') {
      const nilai = argv[i + 1];
      if (!nilai) {
        throw new Error('Argumen --output membutuhkan path file tujuan.');
      }
      fileOutput = nilai;
      i += 1;
    } else if (!arg.startsWith('-')) {
      direktoriTarget = arg;
    }
  }

  return {
    direktoriTarget: path.resolve(direktoriTarget),
    fileOutput: fileOutput ? path.resolve(fileOutput) : null,
  };
}

function telusuriFile(direktori) {
  const hasil = [];
  const entri = fs.readdirSync(direktori, { withFileTypes: true });

  for (const item of entri) {
    if (item.isSymbolicLink()) {
      continue;
    }

    if (item.isDirectory()) {
      if (FOLDER_DIABAIKAN.has(item.name)) {
        continue;
      }
      const subDirektori = path.join(direktori, item.name);
      hasil.push(...telusuriFile(subDirektori));
    } else if (item.isFile()) {
      hasil.push(path.join(direktori, item.name));
    }
  }

  return hasil;
}

// Ambil aturan aktif yang sesuai dengan ekstensi file
function cocokkanAturanUntukFile(filePath, daftarAturan) {
  const lowerPath = filePath.toLowerCase();
  return daftarAturan.filter((rule) =>
    rule.ekstensi.some((ext) => lowerPath.endsWith(ext.toLowerCase()))
  );
}

function hitungNomorBaris(isi, indeks) {
  let baris = 1;
  for (let i = 0; i < indeks; i += 1) {
    if (isi.charCodeAt(i) === 10) {
      baris += 1;
    }
  }
  return baris;
}

function ambilCuplikanBaris(daftarBaris, nomorBaris) {
  const teks = (daftarBaris[nomorBaris - 1] ?? '').trim();
  if (teks.length > PANJANG_MAKS_CUPLIKAN) {
    return `${teks.slice(0, PANJANG_MAKS_CUPLIKAN)}...`;
  }
  return teks;
}

// Pindai satu file menggunakan daftar aturan yang aktif
function pindaiFile(filePath, rootDir, daftarAturan) {
  const aturanCocok = cocokkanAturanUntukFile(filePath, daftarAturan);
  if (aturanCocok.length === 0) {
    return { dipindai: false, temuan: [] };
  }

  const isi = fs.readFileSync(filePath, 'utf8');
  const daftarBaris = isi.split(/\r?\n/);
  const pathRelatif = path.relative(rootDir, filePath).split(path.sep).join('/');
  const temuan = [];

  for (const rule of aturanCocok) {
    const flags = rule.pola.flags.includes('g')
      ? rule.pola.flags
      : `${rule.pola.flags}g`;
    const regex = new RegExp(rule.pola.source, flags);

    for (const match of isi.matchAll(regex)) {
      const baris = hitungNomorBaris(isi, match.index);
      temuan.push({
        id: rule.id,
        tingkat: rule.tingkat,
        file: pathRelatif,
        baris,
        cuplikan: ambilCuplikanBaris(daftarBaris, baris),
        penjelasan: rule.penjelasan,
        saran: rule.saran,
      });
    }
  }

  return { dipindai: true, temuan };
}

function bungkusBlokKode(teks) {
  const pagar = teks.includes('```') ? '~~~~' : '```';
  return `${pagar}\n${teks}\n${pagar}`;
}

function buatLaporanMarkdown({
  direktoriTarget,
  teknologiTerdeteksi,
  jumlahRuleAktif,
  totalRule,
  jumlahFileDipindai,
  temuan,
}) {
  const jumlahTinggi = temuan.filter((t) => t.tingkat === 'TINGGI').length;
  const jumlahSedang = temuan.filter((t) => t.tingkat === 'SEDANG').length;
  const jumlahRendah = temuan.filter((t) => t.tingkat === 'RENDAH').length;
  let status = 'SUKSES';
  if (jumlahTinggi > 0) {
    status = 'BAHAYA (ditemukan kerentanan tingkat TINGGI)';
  } else if (temuan.length > 0) {
    status = 'PERINGATAN (ditemukan potensi kerentanan)';
  }

  const barisLaporan = [
    '# Laporan Pemindaian Keamanan',
    '',
    `- Teknologi terdeteksi: ${teknologiTerdeteksi.join(', ')}`,
    `- Rule aktif: ${jumlahRuleAktif} dari ${totalRule}`,
    '',
    '## Ringkasan',
    '',
    `| Keterangan | Nilai |`,
    `| --- | --- |`,
    `| Direktori target | \`${direktoriTarget}\` |`,
    `| Jumlah file dipindai | ${jumlahFileDipindai} |`,
    `| Total temuan | ${temuan.length} |`,
    `| Tingkat TINGGI | ${jumlahTinggi} |`,
    `| Tingkat SEDANG | ${jumlahSedang} |`,
    `| Tingkat RENDAH | ${jumlahRendah} |`,
    `| Status | **${status}** |`,
    '',
  ];

  if (temuan.length === 0) {
    barisLaporan.push(
      '## Hasil Pemindaian',
      '',
      'Tidak ditemukan potensi kerentanan keamanan berdasarkan aturan yang aktif.',
      ''
    );
    return barisLaporan.join('\n');
  }

  barisLaporan.push('## Rincian Temuan', '');

  temuan.forEach((item, indeks) => {
    barisLaporan.push(
      `### ${indeks + 1}. \`${item.id}\` — Tingkat: ${item.tingkat}`,
      '',
      `- **Lokasi:** \`${item.file}:${item.baris}\``,
      `- **Cuplikan Kode:**`,
      '',
      bungkusBlokKode(item.cuplikan),
      '',
      `- **Penjelasan:** ${item.penjelasan}`,
      `- **Saran Perbaikan:** ${item.saran}`,
      ''
    );
  });

  return barisLaporan.join('\n');
}

function main() {
  try {
    const { direktoriTarget, fileOutput } = parseArgumen(process.argv.slice(2));

    if (
      !fs.existsSync(direktoriTarget) ||
      !fs.statSync(direktoriTarget).isDirectory()
    ) {
      console.error(
        `Galat: Direktori target tidak ditemukan atau bukan folder: ${direktoriTarget}`
      );
      process.exitCode = 1;
      return;
    }

    // Deteksi teknologi proyek lalu saring rule yang relevan
    const teknologiTerdeteksi = deteksiTech(direktoriTarget);
    const setTeknologi = new Set(teknologiTerdeteksi);
    const rulesAktif = rules.filter(
      (rule) => Array.isArray(rule.tech) && rule.tech.some((t) => setTeknologi.has(t))
    );

    const semuaFile = telusuriFile(direktoriTarget);
    let jumlahFileDipindai = 0;
    const semuaTemuan = [];

    for (const filePath of semuaFile) {
      const { dipindai, temuan } = pindaiFile(filePath, direktoriTarget, rulesAktif);
      if (dipindai) {
        jumlahFileDipindai += 1;
        semuaTemuan.push(...temuan);
      }
    }

    const laporan = buatLaporanMarkdown({
      direktoriTarget,
      teknologiTerdeteksi,
      jumlahRuleAktif: rulesAktif.length,
      totalRule: rules.length,
      jumlahFileDipindai,
      temuan: semuaTemuan,
    });

    console.log(laporan);

    if (fileOutput) {
      fs.mkdirSync(path.dirname(fileOutput), { recursive: true });
      fs.writeFileSync(fileOutput, laporan, 'utf8');
    }

    const adaTemuanTinggi = semuaTemuan.some((t) => t.tingkat === 'TINGGI');
    process.exitCode = adaTemuanTinggi ? 1 : 0;
  } catch (err) {
    console.error(`Galat saat menjalankan pemindaian: ${err.message}`);
    process.exitCode = 1;
  }
}

main();
