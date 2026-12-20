import jscad from "@jscad/modeling"

/** Preserve the outward winding of the migrated indexed triangle surfaces. */
export function indexedMeshToGeom3(mesh: {
  positions: number[]
  indices: number[]
}) {
  const polygons: [number, number, number][][] = []
  for (let i = 0; i + 2 < mesh.indices.length; i += 3) {
    const tri: [number, number, number][] = []
    let valid = true
    for (let offset = 0; offset < 3; offset++) {
      const index = mesh.indices[i + offset]
      if (
        typeof index !== "number" ||
        !Number.isInteger(index) ||
        index < 0 ||
        index * 3 + 2 >= mesh.positions.length
      ) {
        valid = false
        break
      }
      const x = mesh.positions[index * 3]!
      const y = mesh.positions[index * 3 + 1]!
      const z = mesh.positions[index * 3 + 2]!
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
        valid = false
        break
      }
      tri.push([x, y, z])
    }
    if (valid) polygons.push(tri)
  }
  return jscad.geometries.geom3.fromPoints(polygons)
}
