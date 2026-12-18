import * as Cesium from 'cesium'

const $ = (s) => document.querySelector(s)

export function setupUI(viewer, { foto, rect, osm, sentinel, hillshade, slope }) {
  const ds = (nama) => viewer.dataSources.getByName(nama)[0]

  // Peta dasar
  function pilihDasar(nilai) {
    osm.show = nilai !== 'sentinel'
    if (sentinel) sentinel.show = nilai === 'sentinel'
    foto.show = nilai === 'foto'
    document.querySelector('#s-opacity').disabled = nilai !== 'foto'
  }
  if (!sentinel) {
    const r = document.querySelector('input[value=sentinel]')
    r.disabled = true
    r.closest('label').title = 'Satelit tidak tersedia'
  }
  pilihDasar('foto')

  // Saklar lapisan
  function saklar(sel, target) {
    const el = $(sel)
    if (!target) { el.disabled = true; el.checked = false; el.title = 'Lapisan tidak aktif'; return }
    el.checked = target.show
    el.addEventListener('change', () => { target.show = el.checked })
  }
  saklar('#l-hillshade', hillshade)
  saklar('#l-slope', slope)
  saklar('#l-bangunan', ds('Bangunan'))
  saklar('#l-aq', ds('Kualitas Udara'))
  saklar('#l-cuaca', ds('Cuaca'))
  saklar('#l-traffic', ds('Lalu Lintas'))

  // Slider
  $('#s-opacity').addEventListener('input', (e) => {
    foto.alpha = e.target.value / 100
    $('#o-opacity').textContent = `${e.target.value}%`
  })

  // Tombol kembali ke tampilan utama
  $('#c-home').addEventListener('click', () => {
    viewer.camera.flyTo({
    destination: rect,
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90) },
    duration: 1.6,
    })
  })

  // Koordinat dan tinggi di kursor
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
  handler.setInputAction((m) => {
    const ray = viewer.camera.getPickRay(m.endPosition)
    const p = ray && viewer.scene.globe.pick(ray, viewer.scene)
    if (!p) return
    const c = Cesium.Cartographic.fromCartesian(p)
    $('#status').textContent =
      `${Cesium.Math.toDegrees(c.longitude).toFixed(5)}°, ${Cesium.Math.toDegrees(c.latitude).toFixed(5)}° · tinggi ${c.height.toFixed(1)} m`
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)

  // Ciutkan panel
  $('#collapse').addEventListener('click', () => {
    const min = $('#panel').classList.toggle('min')
    $('#collapse').setAttribute('aria-expanded', String(!min))
  })
}
