// Daftar aturan pemindaian keamanan beserta target teknologi masing-masing
export const rules = [
  {
    id: 'LARAVEL-SQLI-001',
    tingkat: 'TINGGI',
    tech: ['laravel'],
    ekstensi: ['.php'],
    pola: /\bwhereRaw\s*\(\s*(?:\$[a-zA-Z_]|"(?:\\.|[^"\\])*\$[^"]*"|'(?:\\.|[^'\\])*'\s*\.\s*\$|"(?:\\.|[^"\\])*"\s*\.\s*\$)/i,
    penjelasan:
      'Penggunaan `whereRaw` dengan variabel PHP secara langsung (interpolasi atau penggabungan string) berpotensi menyebabkan celah SQL Injection.',
    saran:
      'Gunakan parameter binding (placeholder `?`) sebagai argumen kedua pada `whereRaw`, misalnya `whereRaw("kolom = ?", [$nilai])`, atau gunakan metode Query Builder seperti `where()`.',
  },
  {
    id: 'BLADE-XSS-001',
    tingkat: 'TINGGI',
    tech: ['laravel'],
    ekstensi: ['.blade.php'],
    pola: /\{!![\s\S]*?!!\}/,
    penjelasan:
      'Sintaks Blade `{!! !!}` merender konten tanpa escaping HTML sehingga rentan terhadap serangan Cross-Site Scripting (XSS) jika datanya berasal dari input pengguna.',
    saran:
      'Gunakan sintaks `{{ }}` agar output otomatis di-escape oleh Blade. Jika HTML mentah benar-benar diperlukan, pastikan konten sudah disanitasi terlebih dahulu di sisi server.',
  },
  {
    id: 'VUE-XSS-001',
    tingkat: 'TINGGI',
    tech: ['vue', 'nuxt'],
    ekstensi: ['.vue'],
    pola: /(?<![\w-])v-html\s*=/,
    penjelasan:
      'Direktif Vue `v-html` menyisipkan HTML mentah ke dalam DOM tanpa escaping sehingga berisiko tinggi menimbulkan serangan Cross-Site Scripting (XSS).',
    saran:
      'Gunakan interpolasi teks biasa `{{ }}` untuk menampilkan data. Jika tetap harus merender HTML, bersihkan konten terlebih dahulu dengan sanitizer HTML terpercaya seperti DOMPurify.',
  },
];
