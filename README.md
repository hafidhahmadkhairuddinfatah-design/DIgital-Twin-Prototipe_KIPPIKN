# Kembaran Digital KIPP IKN

Prototipe Digital Twin Kawasan Inti Pusat Pemerintahan (KIPP) Ibu Kota Nusantara berbasis CesiumJS.
Tugas: Kembaran Digital (Digital Twin). Kelompok: *(isi nama anggota)*.

## Tautan
- Laporan: *(isi tautan)*
- Video demonstrasi: *(isi tautan)*
- Dataset (Google Drive): *(isi tautan)*

## Fitur
- Orthophoto, terrain 3D dari DTM, dan peta dasar (OSM, Sentinel-2)
- Model bangunan 3D (GLB) dengan atribut ID, nama, jenis, dan tinggi (klik objek)
- Layer analisis: hillshade dan kemiringan lereng (slope)
- Data dinamis dari API: kualitas udara dan cuaca (Open-Meteo), arus lalu lintas (TomTom)
- Alat ukur jarak, tinggi, dan luas
- Layer control, transparansi foto udara, dan koordinat di bawah kursor

## Cara menjalankan
Prasyarat: Node.js versi LTS.

1. Pasang dependensi:
   ```bash
   npm install
   ```
2. Salin `.env.example` menjadi `.env`, lalu isi:
   - `VITE_ION_TOKEN`: token Cesium ion ([ion.cesium.com](https://ion.cesium.com))
   - `VITE_TOMTOM_TOKEN`: API key TomTom (opsional; tanpa ini lapisan lalu lintas dinonaktifkan)
3. Unduh data dari Google Drive (lihat tautan di atas), lalu ekstrak ke `public/data/` sehingga strukturnya:
   ```
   public/data/
   ├── orto_tiles2/        (tile foto udara)
   ├── hillshade_tiles/
   ├── slope_tiles/
   ├── bangunan/           (model GLB)
   └── bangunan.json       (atribut dan posisi bangunan)
   ```
4. Jalankan:
   ```bash
   npm run dev
   ```
   Buka alamat yang tampil di terminal (biasanya http://localhost:5173).

### Catatan terrain
Terrain dimuat dari aset Cesium ion (`TERRAIN_ASSET_ID` di `src/main.js`) milik penulis.
Agar terrain tampil, gunakan token yang punya akses ke aset tersebut (diberikan terpisah),
atau unggah `DTM.tif` dari dataset ke akun Cesium ion sendiri (tipe *Terrain*) lalu ganti ID-nya.

## API yang digunakan
| API | Parameter | Interval |
|---|---|---|
| Open-Meteo Air Quality | US AQI, PM2.5, PM10, NO₂, O₃ | 15 menit |
| Open-Meteo Forecast (current) | suhu, suhu terasa, kelembapan, hujan, angin, arah angin, hembusan | 15 menit |
| TomTom Traffic Flow Segment | kecepatan saat ini, kecepatan lancar, waktu tempuh, keyakinan data | 5 menit |

## Struktur kode
```
src/
├── main.js          inisialisasi viewer, terrain, layer
├── ui.js            panel kontrol
├── ukur.js          alat ukur jarak, tinggi, luas
├── bangunan.js      pemuat model bangunan
├── style.css
└── dynamic/         airQuality.js, cuaca.js, traffic.js
```

## Pengolahan data
*(Ringkas metodologi dan tautkan ke laporan: pemeriksaan CRS dan referensi tinggi, filtering dan klasifikasi
ground/non-ground, pembuatan DTM dan DSM, hillshade dan slope, footprint dan tinggi bangunan, pembuatan tile.)*

## Keterbatasan
- Open-Meteo adalah model berkisi (bukan sensor di lokasi), sehingga titik berdekatan bisa bernilai sama.
- Cakupan lalu lintas TomTom di IKN masih terbatas.
- Tinggi yang ditampilkan adalah tinggi elipsoid; perbedaan terhadap geoid belum dikoreksi.
- Terrain dan citra Sentinel-2 bergantung pada akun Cesium ion.
