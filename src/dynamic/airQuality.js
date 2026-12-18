import * as Cesium from 'cesium'

// Titik Pantau
const TITIK = [
  { id: 'aq1', nama: 'Titik 1', lon: 116.7000, lat: -0.9700 },
  { id: 'aq2', nama: 'Titik 2', lon: 116.7100, lat: -0.9800 },
  { id: 'aq3', nama: 'Titik 3', lon: 116.7020, lat: -0.9630 },
]

// Skala US AQI
function warnaAQI(aqi) {
  if (aqi == null) return Cesium.Color.GRAY
  if (aqi <= 50) return Cesium.Color.fromCssColorString('#00c853')   // Baik
  if (aqi <= 100) return Cesium.Color.fromCssColorString('#ffd600')  // Sedang
  if (aqi <= 150) return Cesium.Color.fromCssColorString('#ff9100')  // Tidak sehat bagi kelompok sensitif
  if (aqi <= 200) return Cesium.Color.fromCssColorString('#e53935')  // Tidak sehat
  if (aqi <= 300) return Cesium.Color.fromCssColorString('#8e24aa')  // Sangat tidak sehat
  return Cesium.Color.fromCssColorString('#7e0023')                  // Berbahaya
}

function kategoriAQI(aqi) {
  if (aqi == null) return 'Tidak ada data'
  if (aqi <= 50) return 'Baik'
  if (aqi <= 100) return 'Sedang'
  if (aqi <= 150) return 'Tidak sehat bagi kelompok sensitif'
  if (aqi <= 200) return 'Tidak sehat'
  if (aqi <= 300) return 'Sangat tidak sehat'
  return 'Berbahaya'
}

export async function mulaiKualitasUdara(viewer, intervalMenit = 15) {
  const sumber = new Cesium.CustomDataSource('Kualitas Udara')
  await viewer.dataSources.add(sumber)

  for (const t of TITIK) {
    sumber.entities.add({
      id: t.id,
      name: t.nama,
      position: Cesium.Cartesian3.fromDegrees(t.lon, t.lat),
      point: {
        pixelSize: 18,
        color: Cesium.Color.GRAY,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
      label: {
        text: '...',
        font: 'bold 14px sans-serif',
        fillColor: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.BLACK,
        outlineWidth: 3,
        style: Cesium.LabelStyle.FILL_AND_OUTLINE,
        pixelOffset: new Cesium.Cartesian2(0, -26),
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
  }

  async function perbarui() {
    try {
      const url =
        'https://air-quality-api.open-meteo.com/v1/air-quality' +
        `?latitude=${TITIK.map((t) => t.lat).join(',')}` +
        `&longitude=${TITIK.map((t) => t.lon).join(',')}` +
        '&current=us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone' +
        '&timezone=Asia%2FMakassar'

      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      const hasil = Array.isArray(json) ? json : [json]

      hasil.forEach((d, i) => {
        const entity = sumber.entities.getById(TITIK[i].id)
        const c = d.current
        const aqi = c.us_aqi

        entity.point.color = warnaAQI(aqi)
        entity.label.text = aqi != null ? String(Math.round(aqi)) : '-'
        entity.description = `
          <table class="cesium-infoBox-defaultTable">
            <tr><th>US AQI</th><td>${aqi} (${kategoriAQI(aqi)})</td></tr>
            <tr><th>PM2.5</th><td>${c.pm2_5} ${d.current_units.pm2_5}</td></tr>
            <tr><th>PM10</th><td>${c.pm10} ${d.current_units.pm10}</td></tr>
            <tr><th>NO₂</th><td>${c.nitrogen_dioxide} ${d.current_units.nitrogen_dioxide}</td></tr>
            <tr><th>O₃</th><td>${c.ozone} ${d.current_units.ozone}</td></tr>
            <tr><th>Waktu data</th><td>${c.time}</td></tr>
          </table>`
      })
    } catch (err) {
      console.error('Gagal memperbarui kualitas udara:', err)
    }
  }

  await perbarui()
  setInterval(() => {
    if (!document.hidden) perbarui()
  }, intervalMenit * 60 * 1000)
}