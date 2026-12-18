import * as Cesium from 'cesium'

const KEY = import.meta.env.VITE_TOMTOM_TOKEN

const TITIK_JALAN = [
  { lon: 116.7020, lat: -0.9620 },
  { lon: 116.7100, lat: -0.9800 },
  { lon: 116.7150, lat: -0.9650 },
]

function warnaLaluLintas(rasio) {
  if (rasio >= 0.8) return Cesium.Color.fromCssColorString('#00c853') // lancar
  if (rasio >= 0.5) return Cesium.Color.fromCssColorString('#ffab00') // padat
  return Cesium.Color.fromCssColorString('#e53935')                   // macet
}

async function ambilSegmen(t) {
    const url =
      'https://api.tomtom.com/traffic/services/4/flowSegmentData/absolute/15/json' +
      `?key=${KEY}&point=${t.lat},${t.lon}&unit=KMPH`
    const res = await fetch(url)
    if (!res.ok) {
      const isi = await res.text()
      throw new Error(`HTTP ${res.status} di titik ${t.lat},${t.lon}: ${isi}`)
    }
    return (await res.json()).flowSegmentData
  }

export async function mulaiLaluLintas(viewer, intervalMenit = 5) {
  if (!KEY) {
    console.warn('VITE_TOMTOM_KEY belum diisi di file .env, lalu lintas dilewati.')
    return
  }

  const sumber = new Cesium.CustomDataSource('Lalu Lintas')
  await viewer.dataSources.add(sumber)

  async function perbarui() {
    const hasil = await Promise.allSettled(TITIK_JALAN.map(ambilSegmen))

    hasil.forEach((h) => {
      if (h.status !== 'fulfilled') {
        console.error('Gagal ambil segmen:', h.reason)
        return
      }
      const s = h.value
      const koordinat = s.coordinates.coordinate
      if (!koordinat?.length) return

      // ID dari titik awal segmen, supaya titik berbeda di ruas yang sama tidak ganda
      const id = `seg_${koordinat[0].latitude.toFixed(5)}_${koordinat[0].longitude.toFixed(5)}`
      const rasio = s.freeFlowSpeed > 0 ? s.currentSpeed / s.freeFlowSpeed : 1

      const deskripsi = `
        <table class="cesium-infoBox-defaultTable">
          <tr><th>Kecepatan saat ini</th><td>${s.currentSpeed} km/jam</td></tr>
          <tr><th>Kecepatan lancar</th><td>${s.freeFlowSpeed} km/jam</td></tr>
          <tr><th>Waktu tempuh</th><td>${s.currentTravelTime} detik</td></tr>
          <tr><th>Waktu tempuh lancar</th><td>${s.freeFlowTravelTime} detik</td></tr>
          <tr><th>Keyakinan data</th><td>${Math.round(s.confidence * 100)}%</td></tr>
          <tr><th>Jalan ditutup</th><td>${s.roadClosure ? 'Ya' : 'Tidak'}</td></tr>
        </table>`

      const warna = warnaLaluLintas(rasio)
      const entity = sumber.entities.getById(id)

      if (entity) {
        entity.polyline.material = warna
        entity.description = deskripsi
      } else {
        const flat = koordinat.flatMap((k) => [k.longitude, k.latitude])
        sumber.entities.add({
          id,
          name: 'Ruas jalan',
          polyline: {
            positions: Cesium.Cartesian3.fromDegreesArray(flat),
            width: 7,
            material: warna,
            clampToGround: true,
          },
          description: deskripsi,
        })
      }
    })
  }

  await perbarui()
  setInterval(() => {
    if (!document.hidden) perbarui()
  }, intervalMenit * 60 * 1000)
}