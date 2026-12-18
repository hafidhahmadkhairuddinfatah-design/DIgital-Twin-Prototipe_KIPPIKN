import './style.css'
import * as Cesium from 'cesium'
import { muatBangunan } from './bangunan.js'
import { mulaiKualitasUdara } from './dynamic/airQuality.js'
import { mulaiLaluLintas } from './dynamic/traffic.js'
import { mulaiCuaca } from './dynamic/cuaca.js'
import { setupUI } from './ui.js'
import { setupUkur } from './ukur.js'

// Impor Token Cesium Ion dari variabel lingkungan Vite
Cesium.Ion.defaultAccessToken = import.meta.env.VITE_ION_TOKEN
const TERRAIN_ASSET_ID = 6263964 // UBAH SESUAI KODE ASET

const rect = Cesium.Rectangle.fromDegrees(116.695932339, -0.988091877, 116.722460743, -0.957119105)

const viewer = new Cesium.Viewer('cesiumContainer', {
  timeline: false,
  animation: false,
  geocoder: false,
  homeButton: false,
  sceneModePicker: false,
  navigationHelpButton: false,
  baseLayerPicker: false,
  fullscreenButton: false,
  baseLayer: new Cesium.ImageryLayer(
    new Cesium.OpenStreetMapImageryProvider({ url: 'https://tile.openstreetmap.org/' })
  ),
})
const selesai = () => document.querySelector('#loading').classList.add('done')
setTimeout(selesai, 15000)

try {
  viewer.terrainProvider = await Cesium.CesiumTerrainProvider.fromIonAssetId(TERRAIN_ASSET_ID)
  viewer.scene.globe.enableLighting = true
} catch (e) {
  console.error('Gagal memuat terrain:', e)
}

const osm = viewer.imageryLayers.get(0)

let sentinel = null
try {
  sentinel = viewer.imageryLayers.addImageryProvider(
    await Cesium.IonImageryProvider.fromAssetId(3954)
  )
  sentinel.show = false
} catch (e) {
  console.warn('Sentinel-2 tidak tersedia:', e)
}

const foto = viewer.imageryLayers.addImageryProvider(
  new Cesium.UrlTemplateImageryProvider({
    url: '/data/orto_tiles2/{z}/{x}/{y}.png',
    minimumLevel: 12,
    maximumLevel: 20,
    rectangle: rect,
  })
)

const hillshade = viewer.imageryLayers.addImageryProvider(
  new Cesium.UrlTemplateImageryProvider({
    url: '/data/hillshade_tiles/{z}/{x}/{y}.png',
    minimumLevel: 12,
    maximumLevel: 18,
    rectangle: rect,
  })
)
hillshade.alpha = 0.45
hillshade.show = false

const slope = viewer.imageryLayers.addImageryProvider(
  new Cesium.UrlTemplateImageryProvider({
    url: '/data/slope_tiles/{z}/{x}/{y}.png',
    minimumLevel: 12,
    maximumLevel: 18,
    rectangle: rect,
  })
)
slope.alpha = 0.6
slope.show = false

await muatBangunan(viewer)
await mulaiKualitasUdara(viewer, 15)
await mulaiCuaca(viewer, 15)
await mulaiLaluLintas(viewer, 5)

const ui = setupUI(viewer, { foto, rect, osm, sentinel, hillshade, slope })
setupUkur(viewer)

// Tampilan Awal
viewer.camera.flyTo({
  destination: rect,
  orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90) },
  complete: selesai,
})
