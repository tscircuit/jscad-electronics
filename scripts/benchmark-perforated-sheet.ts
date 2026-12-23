import jscad from "@jscad/modeling"
import {
  getPerforatedSheetDimensions,
  mp,
  perforatedSheetModelPropsSchema,
  type PerforatedSheetModelProps,
  type PerforatedSheetModelPropsInput,
} from "@tscircuit/modelprinter"
import {
  createPerforatedSheetGeom,
  createPerforatedSheetMesh,
} from "../lib/models/perforatedsheet/geometry"

const {
  booleans,
  primitives,
  extrusions,
  geometries,
  modifiers,
  measurements,
} = jscad
// JSCAD's runtime exports a function here; its default-export declaration is a namespace.
const generalize = modifiers.generalize as unknown as (
  options: { snap?: boolean; triangulate?: boolean },
  geometry: jscad.geometries.geom3.Geom3,
) => jscad.geometries.geom3.Geom3
const { subtract } = booleans
const { rectangle, circle } = primitives

/** Upstream CSG implementation, kept here only as the before baseline. */
function legacyCreatePerforatedSheetGeom(
  input: PerforatedSheetModelPropsInput,
) {
  const p = perforatedSheetModelPropsSchema.parse(input)
  const holes = []
  const rows = Math.floor((p.width - 2 * p.edgeY) / p.pitchY + 1 + 1e-10)
  const cols = Math.floor((p.length - 2 * p.edgeX) / p.pitchX + 1 + 1e-10)
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const x = p.edgeX + col * p.pitchX + (row % 2 ? p.stagger : 0)
      if (x > p.length - p.edgeX + 1e-10) continue
      holes.push(
        circle({
          radius: p.holeDiameter / 2,
          segments: 48,
          center: [x - p.length / 2, p.edgeY + row * p.pitchY - p.width / 2],
        }),
      )
    }
  return extrusions.extrudeLinear(
    { height: p.thickness },
    subtract(rectangle({ size: [p.length, p.width] }), ...holes),
  )
}

function legacyCreatePerforatedSheetMesh(
  input: PerforatedSheetModelPropsInput,
) {
  const p = perforatedSheetModelPropsSchema.parse(input)
  const geom = generalize(
    { snap: true, triangulate: true },
    legacyCreatePerforatedSheetGeom(p),
  )
  const epsilon = Math.max(...measurements.measureDimensions(geom)) * 1e-10
  const positions: number[] = []
  const indices: number[] = []
  const lookup = new Map<string, number>()
  const vertex = (v: number[]) => {
    const key = v.map((x) => Math.round(x / epsilon)).join(",")
    let index = lookup.get(key)
    if (index === undefined) {
      index = positions.length / 3
      positions.push(...v)
      lookup.set(key, index)
    }
    return index
  }
  for (const poly of geometries.geom3.toPolygons(geom)) {
    for (let i = 1; i < poly.vertices.length - 1; i++) {
      const a = poly.vertices[0]!,
        b = poly.vertices[i]!,
        c = poly.vertices[i + 1]!
      const u = b.map((x, j) => x - a[j]!),
        v = c.map((x, j) => x - a[j]!)
      const area = Math.hypot(
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      )
      if (area > epsilon * epsilon)
        indices.push(vertex(a), vertex(b), vertex(c))
    }
  }
  return { positions, indices }
}

const buildProps = (side: number): PerforatedSheetModelProps => {
  const pitch = 10
  return perforatedSheetModelPropsSchema.parse({
    length: side * pitch,
    width: side * pitch,
    thickness: 1,
    pitchX: pitch,
    pitchY: pitch,
    holeDiameter: 5,
    edgeX: 5,
    edgeY: 5,
    stagger: 5,
  })
}

const median = (samples: number[]) => {
  const sorted = [...samples].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]!
}

const hash = (value: unknown) =>
  new Bun.CryptoHasher("sha256").update(JSON.stringify(value)).digest("hex")

const results = []
for (const side of [6, 10, 14]) {
  const props = buildProps(side)
  const holes = Math.ceil(side / 2) * side + Math.floor(side / 2) * (side - 1)

  for (let i = 0; i < 1; i++) {
    legacyCreatePerforatedSheetGeom(props)
    createPerforatedSheetGeom(props)
  }

  const legacyMeshSamples: number[] = []
  const indexedMeshSamples: number[] = []
  let legacyMesh = { positions: [] as number[], indices: [] as number[] }
  let indexedMesh = { positions: [] as number[], indices: [] as number[] }
  for (let i = 0; i < 3; i++) {
    let start = performance.now()
    legacyMesh = legacyCreatePerforatedSheetMesh(props)
    legacyMeshSamples.push(performance.now() - start)

    start = performance.now()
    indexedMesh = createPerforatedSheetMesh(props)
    indexedMeshSamples.push(performance.now() - start)
  }

  const legacyGeom = legacyCreatePerforatedSheetGeom(props)
  const indexedGeom = createPerforatedSheetGeom(props)
  const legacyVolume = measurements.measureVolume(legacyGeom)
  const indexedVolume = measurements.measureVolume(indexedGeom)
  const legacyBounds = measurements.measureBoundingBox(legacyGeom)
  const indexedBounds = measurements.measureBoundingBox(indexedGeom)

  const triangleMismatch =
    legacyMesh.indices.length / 3 !== indexedMesh.indices.length / 3
  const vertexMismatch =
    legacyMesh.positions.length / 3 !== indexedMesh.positions.length / 3
  const volumeRelativeDiff =
    Math.abs(legacyVolume - indexedVolume) / Math.abs(legacyVolume)
  const maxBoundDiff = Math.max(
    ...legacyBounds.flatMap((corner, cornerIndex) =>
      corner.map((value, axis) =>
        Math.abs(value - indexedBounds[cornerIndex]![axis]!),
      ),
    ),
  )
  const mismatches =
    (triangleMismatch ? 1 : 0) +
    (vertexMismatch ? 1 : 0) +
    (volumeRelativeDiff > 1e-3 ? 1 : 0) +
    (maxBoundDiff > 1e-2 ? 1 : 0)

  const beforeMs = median(legacyMeshSamples)
  const afterMs = median(indexedMeshSamples)
  results.push({
    side,
    holes,
    beforeMs,
    afterMs,
    speedup: beforeMs / afterMs,
    reductionPercent: (1 - afterMs / beforeMs) * 100,
    legacyTriangles: legacyMesh.indices.length / 3,
    indexedTriangles: indexedMesh.indices.length / 3,
    volumeRelativeDiff,
    maxBoundDiff,
    mismatches,
    beforeSamplesMs: legacyMeshSamples,
    afterSamplesMs: indexedMeshSamples,
    legacyMeshSha256: hash(legacyMesh),
    indexedMeshSha256: hash(indexedMesh),
  })
  if (mismatches !== 0) {
    throw new Error(`Output mismatch at ${side}x${side} holes`)
  }
}

const sampleDefinition = mp
  .string(
    "perforatedsheet_l60mm_w40mm_t1mm_hole3mm_pitchx10mm_pitchy10mm_edgex5mm_edgey5mm_stagger0mm",
  )
  .json()
if (sampleDefinition.fn !== "perforatedsheet") throw new Error("Wrong model")
const { fn: _fn, ...sampleProps } = sampleDefinition
const sampleDims = getPerforatedSheetDimensions(sampleProps)

process.stdout.write(
  `${JSON.stringify(
    {
      bun: Bun.version,
      platform: process.platform,
      arch: process.arch,
      sampleSize: sampleDims.size,
      results,
    },
    null,
    2,
  )}\n`,
)
