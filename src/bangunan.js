import * as Cesium from 'cesium'

export async function muatBangunan(viewer) {
  const sumber = new Cesium.CustomDataSource('Bangunan')
  await viewer.dataSources.add(sumber)

  let daftar = []
  try {
    const res = await fetch('/data/bangunan.json')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    daftar = await res.json()
  } catch (e) {
    console.error('Gagal memuat daftar bangunan:', e)
    return sumber
  }

  for (const b of daftar) {
    const posisi = Cesium.Cartesian3.fromDegrees(b.lon, b.lat)
    const heading = Cesium.Math.toRadians(b.heading ?? 0)

    sumber.entities.add({
      id: b.id,
      name: b.nama,
      position: posisi,
      orientation: Cesium.Transforms.headingPitchRollQuaternion(
        posisi,
        new Cesium.HeadingPitchRoll(heading, 0, 0)
      ),
      model: {
        uri: `/data/bangunan/${b.file}`,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      },
      properties: { id: b.id, nama: b.nama, jenis: b.jenis, tinggi: b.tinggi },
      description: `
        <table class="cesium-infoBox-defaultTable">
          <tr><th>ID</th><td>${b.id}</td></tr>
          <tr><th>Nama</th><td>${b.nama}</td></tr>
          <tr><th>Jenis</th><td>${b.jenis}</td></tr>
          <tr><th>Tinggi</th><td>${b.tinggi} m</td></tr>
        </table>`,
    })
  }
  return sumber
}