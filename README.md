# Event Management

Aplikasi web sederhana untuk **melacak progres kalender acara di instansi pemerintahan**. Aplikasi ini dibuat sebagai halaman web statis — tanpa server, tanpa basis data, dan tanpa akun. Semua data acara tersimpan di peramban masing-masing pengguna (localStorage).

## Tampilan

![Kalender acara](screenshot-calendar.png)

## Stack

### Frontend

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)

### Hosting

![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?style=for-the-badge&logo=githubpages&logoColor=white)

## Cara Membuka

Cukup buka berkas `index.html` di peramban (klik ganda), atau jalankan lewat server statis apa pun, misalnya:

```bash
python3 -m http.server 8000
```

lalu buka `http://localhost:8000`.

Tidak perlu instalasi atau dependensi apa pun. Aplikasi juga bisa di-host di GitHub Pages: aktifkan Pages pada repositori ini dan pilih branch `main`.

## Fitur

- **Kalender bulanan** — setiap tanggal menampilkan acara yang berlangsung pada hari itu, dengan warna sesuai status. Klik tanggal untuk melihat acara pada hari tersebut.
- **Daftar acara per bulan** — daftar acara pada bulan yang sedang ditampilkan, diurutkan berdasarkan tanggal mulai.
- **Ringkasan** — total acara, berlangsung, mendatang, selesai, perlu perhatian, dan rata-rata progres.
- **Pencarian & filter** — cari berdasarkan nama acara, PIC, atau lokasi; filter berdasarkan status, kategori, dan unit kerja.
- **Ekspor CSV** — unduh daftar acara (sesuai filter yang aktif) sebagai berkas `.csv` yang bisa dibuka di Excel / Google Sheets.
- **Form acara** — nama acara, kategori, unit kerja, PIC, lokasi, jadwal (tanggal mulai & selesai), prioritas, target peserta, anggaran, dan deskripsi.
- **Pelacakan progres lewat tahapan** — saat membuat acara, tersedia tahapan standar (Perencanaan & Konsep, Persetujuan Pimpinan, Persiapan Teknis & Logistik, Pelaksanaan Acara, Pelaporan & Evaluasi). Progres dihitung otomatis dari tahapan yang sudah dicentang selesai.
- **Riwayat progres** — setiap perubahan tahapan dan perubahan data acara tercatat dengan waktu dan persentase progresnya.

## Arti Status & Warna

| Status | Warna | Arti |
| --- | --- | --- |
| Perencanaan | Abu-abu | Acara masih dalam tahap perencanaan |
| Persiapan | Kuning | Acara sedang dipersiapkan |
| Berlangsung | Biru | Acara sedang berjalan |
| Selesai | Hijau | Acara sudah selesai |
| Ditunda | Merah | Acara ditunda |

**Perlu Perhatian** diberikan pada acara yang tanggal selesainya sudah lewat tetapi belum selesai, atau acara yang dimulai dalam 7 hari ke depan dengan progres di bawah 50%.

## Struktur Berkas

```
index.html   — struktur halaman
styles.css   — tampilan
app.js       — logika aplikasi (data, kalender, filter, ekspor)
README.md    — dokumentasi ini
```

## Privasi Data

Data acara hanya tersimpan di `localStorage` peramban pengguna dan tidak dikirim ke server mana pun. Menghapus data peramban akan menghapus data acara. Gunakan **Ekspor CSV** secara berkala sebagai cadangan.
