import * as Cesium from 'cesium'

const $ = (s) => document.querySelector(s)
const carto = (p) => Cesium.Cartographic.fromCartesian(p)
const datar = (a, b) => new Cesium.EllipsoidGeodesic(carto(a), carto(b)).surfaceDistance || 0
const teksJarak = (m) => (m >= 1000 ? `${(m / 1000).toFixed(3)} km` : `${m.toFixed(2)} m`)
const teksLuas = (m2) =>
  `${m2.toLocaleString('id-ID', { maximumFractionDigits: 1 })} m² (${(m2 / 10000).toFixed(3)} ha)`

// Luas datar (planimetrik) lewat bidang singgung lokal di titik pertama
function luasDatar(pts) {
  const m = Cesium.Transforms.eastNorthUpToFixedFrame(pts[0])
  const inv = Cesium.Matrix4.inverseTransformation(m, new Cesium.Matrix4())
  const xy = pts.map((p) => Cesium.Matrix4.multiplyByPoint(inv, p, new Cesium.Cartesian3()))
  let s = 0
  for (let i = 0; i < xy.length; i++) {
    const a = xy[i]
    const b = xy[(i + 1) % xy.length]
    s += a.x * b.y - b.x * a.y
  }
  return Math.abs(s) / 2
}

function hitung(jenis, p) {
  if (jenis === 'jarak' && p.length >= 2) {
    let dh = 0
    let d3 = 0
    for (let i = 1; i < p.length; i++) {
      dh += datar(p[i - 1], p[i])
      d3 += Cesium.Cartesian3.distance(p[i - 1], p[i])
    }
    return {
      label: teksJarak(dh),
      baris: [['Jarak horizontal', teksJarak(dh)], ['Jarak 3D', teksJarak(d3)], ['Jumlah titik', p.length]],
    }
  }
  if (jenis === 'tinggi' && p.length === 2) {
    const ha = carto(p[0]).height
    const hb = carto(p[1]).height
    const dt = Math.abs(hb - ha)
    const dh = datar(p[0], p[1])
    const d3 = Cesium.Cartesian3.distance(p[0], p[1])
    const lereng = dh > 0
      ? `${((dt / dh) * 100).toFixed(1)}% (${Cesium.Math.toDegrees(Math.atan(dt / dh)).toFixed(1)}°)`
      : '-'
    return {
      label: `${dt.toFixed(2)} m`,
      baris: [
        ['Beda tinggi', `${dt.toFixed(2)} m`],
        ['Jarak horizontal', teksJarak(dh)],
        ['Jarak 3D', teksJarak(d3)],
        ['Kemiringan', lereng],
        ['Tinggi titik 1', `${ha.toFixed(2)} m`],
        ['Tinggi titik 2', `${hb.toFixed(2)} m`],
      ],
    }
  }
  if (jenis === 'luas' && p.length >= 3) {
    let keliling = 0
    for (let i = 0; i < p.length; i++) keliling += datar(p[i], p[(i + 1) % p.length])
    const luas = luasDatar(p)
    return {
      label: teksLuas(luas),
      baris: [['Luas', teksLuas(luas)], ['Keliling', teksJarak(keliling)], ['Jumlah titik', p.length]],
    }
  }
  return null
}

export function setupUkur(viewer) {
  const scene = viewer.scene
  scene.globe.depthTestAgainstTerrain = true // agar klik mengenai permukaan terrain
  viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK)

  const sumber = new Cesium.CustomDataSource('Ukur')
  viewer.dataSources.add(sumber)
  const kuning = Cesium.Color.fromCssColorString('#ffb300')

  const petunjuk = {
    diam: 'Pilih alat, lalu klik titik-titik di peta.',
    jarak: 'Klik titik-titik di peta. Klik kanan atau tekan Selesai untuk mengakhiri.',
    tinggi: 'Klik dua titik: dasar dan puncak. Hasil muncul setelah titik kedua.',
    luas: 'Klik minimal tiga titik sebagai sudut area. Klik kanan atau tekan Selesai untuk menutup.',
  }
  const minimal = { jarak: 2, tinggi: 2, luas: 3 }

  let alat = null
  let sesi = null // { jenis, pts, kursor, ents, add }

  function ambil(pos) {
    let p = scene.pickPositionSupported ? scene.pickPosition(pos) : undefined
    if (!Cesium.defined(p)) {
      const ray = viewer.camera.getPickRay(pos)
      p = ray && scene.globe.pick(ray, scene)
    }
    return p
  }

  function mulaiSesi() {
    const s = { jenis: alat, pts: [], kursor: null, ents: [] }
    const live = () => (s.kursor ? [...s.pts, s.kursor] : [...s.pts])
    s.add = (o) => {
      const e = sumber.entities.add(o)
      s.ents.push(e)
      return e
    }
    s.add({
      polyline: {
        positions: new Cesium.CallbackProperty(() => {
          const l = live()
          return s.jenis === 'luas' && l.length > 2 ? [...l, l[0]] : l
        }, false),
        show: new Cesium.CallbackProperty(() => live().length >= 2, false),
        width: 3,
        material: kuning,
        depthFailMaterial: kuning,
      },
    })
    if (s.jenis === 'luas') {
      s.add({
        polygon: {
          hierarchy: new Cesium.CallbackProperty(() => new Cesium.PolygonHierarchy(live()), false),
          show: new Cesium.CallbackProperty(() => live().length >= 3, false),
          perPositionHeight: true,
          material: kuning.withAlpha(0.3),
        },
      })
    }
    return s
  }

  const label = (s, pos, text) =>
    s.add({
      position: pos,
      label: {
        text,
        font: 'bold 14px Figtree, sans-serif',
        fillColor: Cesium.Color.BLACK,
        showBackground: true,
        backgroundColor: kuning,
        backgroundPadding: new Cesium.Cartesian2(7, 4),
        pixelOffset: new Cesium.Cartesian2(0, -18),
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })

  function tampil(baris) {
    $('#hasil').innerHTML = baris.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')
  }

  function buang(s) {
    s.ents.forEach((e) => sumber.entities.remove(e))
  }

  function selesai() {
    if (!sesi) return
    const s = sesi
    sesi = null
    s.kursor = null
    const hasil = s.pts.length >= minimal[s.jenis] ? hitung(s.jenis, s.pts) : null
    if (!hasil) return buang(s)
    tampil(hasil.baris)

    if (s.jenis === 'tinggi') {
      const [lo, hi] = carto(s.pts[0]).height <= carto(s.pts[1]).height ? s.pts : [s.pts[1], s.pts[0]]
      const cl = carto(lo)
      const sudut = Cesium.Cartesian3.fromRadians(cl.longitude, cl.latitude, carto(hi).height)
      s.add({ polyline: { positions: [lo, sudut], width: 2, material: Cesium.Color.WHITE, depthFailMaterial: Cesium.Color.WHITE } })
      s.add({ polyline: { positions: [sudut, hi], width: 2, material: new Cesium.PolylineDashMaterialProperty({ color: Cesium.Color.WHITE }) } })
      label(s, Cesium.Cartesian3.midpoint(lo, sudut, new Cesium.Cartesian3()), hasil.label)
    } else if (s.jenis === 'luas') {
      label(s, Cesium.BoundingSphere.fromPoints(s.pts).center, hasil.label)
    } else {
      label(s, s.pts[s.pts.length - 1], hasil.label)
    }
  }

  function pilih(nama) {
    selesai()
    alat = alat === nama ? null : nama
    document.querySelectorAll('[data-alat]').forEach((b) => b.classList.toggle('on', b.dataset.alat === alat))
    viewer.canvas.style.cursor = alat ? 'crosshair' : ''
    $('#u-petunjuk').textContent = petunjuk[alat ?? 'diam']
  }

  document.querySelectorAll('[data-alat]').forEach((b) => b.addEventListener('click', () => pilih(b.dataset.alat)))
  $('#u-selesai').addEventListener('click', selesai)
  $('#u-hapus').addEventListener('click', () => {
    sesi = null
    sumber.entities.removeAll()
    $('#hasil').innerHTML = ''
  })

  const handler = new Cesium.ScreenSpaceEventHandler(scene.canvas)

  handler.setInputAction((c) => {
    if (!alat) return
    const p = ambil(c.position)
    if (!p) return
    if (!sesi) sesi = mulaiSesi()
    sesi.pts.push(p)
    sesi.add({
      position: p,
      point: {
        pixelSize: 9,
        color: kuning,
        outlineColor: Cesium.Color.WHITE,
        outlineWidth: 2,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    })
    setTimeout(() => { viewer.selectedEntity = undefined }, 0) // jangan buka panel info saat mengukur
    if (alat === 'tinggi' && sesi.pts.length === 2) return selesai()
    const h = hitung(alat, sesi.pts)
    if (h) tampil(h.baris)
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  handler.setInputAction((m) => {
    if (sesi && sesi.pts.length) sesi.kursor = ambil(m.endPosition) ?? sesi.kursor
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)

  handler.setInputAction(selesai, Cesium.ScreenSpaceEventType.RIGHT_CLICK)

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !alat) return
    if (sesi) { buang(sesi); sesi = null } else pilih(alat)
  })
}
