import * as Cesium from 'cesium'

// Titik tengah kawasan
const TITIK = { lon: 116.7092, lat: -0.9726 }

const ARAH = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut']
const namaArah = (derajat) => ARAH[Math.round(derajat / 45) % 8]

function gambarKartu(c, u) {
  const el = document.querySelector('#cuaca')
  if (!el) return
  const baris = [
    ['Suhu', `${c.temperature_2m} ${u.temperature_2m}`],
    ['Terasa seperti', `${c.apparent_temperature} ${u.apparent_temperature}`],
    ['Kelembapan', `${c.relative_humidity_2m} ${u.relative_humidity_2m}`],
    ['Curah hujan', `${c.precipitation} ${u.precipitation}`],
    ['Angin', `${c.wind_speed_10m} ${u.wind_speed_10m} dari ${namaArah(c.wind_direction_10m)}`],
    ['Hembusan', `${c.wind_gusts_10m} ${u.wind_gusts_10m}`],
  ]
  el.innerHTML = baris.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('') +
    `<dt>Diperbarui</dt><dd>${c.time.replace('T', ' ')}</dd>`
}

export async function mulaiCuaca(viewer, intervalMenit = 15) {
  const sumber = new Cesium.CustomDataSource('Cuaca')
  await viewer.dataSources.add(sumber)

  const titik = sumber.entities.add({
    id: 'cuaca1',
    name: 'Cuaca kawasan',
    position: Cesium.Cartesian3.fromDegrees(TITIK.lon, TITIK.lat),
    point: {
      pixelSize: 14,
      color: Cesium.Color.fromCssColorString('#14808a'),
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
      pixelOffset: new Cesium.Cartesian2(0, -24),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  })

  async function perbarui() {
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast' +
        `?latitude=${TITIK.lat}&longitude=${TITIK.lon}` +
        '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,' +
        'wind_speed_10m,wind_direction_10m,wind_gusts_10m' +
        '&timezone=Asia%2FMakassar'

      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const { current: c, current_units: u } = await res.json()

      titik.label.text = `${Math.round(c.temperature_2m)}°C · ${Math.round(c.relative_humidity_2m)}%`
      titik.description = `
        <table class="cesium-infoBox-defaultTable">
          <tr><th>Suhu</th><td>${c.temperature_2m} ${u.temperature_2m}</td></tr>
          <tr><th>Terasa seperti</th><td>${c.apparent_temperature} ${u.apparent_temperature}</td></tr>
          <tr><th>Kelembapan</th><td>${c.relative_humidity_2m} ${u.relative_humidity_2m}</td></tr>
          <tr><th>Curah hujan</th><td>${c.precipitation} ${u.precipitation}</td></tr>
          <tr><th>Angin</th><td>${c.wind_speed_10m} ${u.wind_speed_10m} dari ${namaArah(c.wind_direction_10m)}</td></tr>
          <tr><th>Hembusan</th><td>${c.wind_gusts_10m} ${u.wind_gusts_10m}</td></tr>
          <tr><th>Waktu data</th><td>${c.time}</td></tr>
        </table>`
      gambarKartu(c, u)
    } catch (err) {
      console.error('Gagal memperbarui cuaca:', err)
      const el = document.querySelector('#cuaca')
      if (el) el.innerHTML = '<p class="hint">Data cuaca belum tersedia. Mencoba lagi pada pembaruan berikutnya.</p>'
    }
  }

  await perbarui()
  setInterval(() => {
    if (!document.hidden) perbarui()
  }, intervalMenit * 60 * 1000)
}