import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import {
  perforatedSheetModelPropsSchema,
  type PerforatedSheetModelPropsInput,
} from "@tscircuit/modelprinter"
import {
  createPerforatedSheetGeom,
  createPerforatedSheetMesh,
} from "../lib/models/perforatedsheet/geometry"

const generalize = jscad.modifiers.generalize as unknown as (
  options: { snap?: boolean; triangulate?: boolean },
  geometry: jscad.geometries.geom3.Geom3,
) => jscad.geometries.geom3.Geom3

const legacyCreatePerforatedSheetMesh = (
  input: PerforatedSheetModelPropsInput,
) => {
  const p = perforatedSheetModelPropsSchema.parse(input)
  const holes = []
  const rows = Math.floor((p.width - 2 * p.edgeY) / p.pitchY + 1 + 1e-10)
  const cols = Math.floor((p.length - 2 * p.edgeX) / p.pitchX + 1 + 1e-10)
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const x = p.edgeX + col * p.pitchX + (row % 2 ? p.stagger : 0)
      if (x > p.length - p.edgeX + 1e-10) continue
      holes.push(
        jscad.primitives.circle({
          radius: p.holeDiameter / 2,
          segments: 48,
          center: [x - p.length / 2, p.edgeY + row * p.pitchY - p.width / 2],
        }),
      )
    }
  const geom = generalize(
    { snap: true, triangulate: true },
    jscad.extrusions.extrudeLinear(
      { height: p.thickness },
      jscad.booleans.subtract(
        jscad.primitives.rectangle({ size: [p.length, p.width] }),
        ...holes,
      ),
    ),
  )
  const epsilon =
    Math.max(...jscad.measurements.measureDimensions(geom)) * 1e-10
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
  for (const poly of jscad.geometries.geom3.toPolygons(geom)) {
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

const assertWatertight = (mesh: {
  positions: number[]
  indices: number[]
}) => {
  const edges = new Map<string, { count: number; balance: number }>()
  for (let i = 0; i < mesh.indices.length; i += 3)
    for (let j = 0; j < 3; j++) {
      const a = mesh.indices[i + j]!,
        b = mesh.indices[i + ((j + 1) % 3)]!
      const key = [Math.min(a, b), Math.max(a, b)].join(",")
      const previous = edges.get(key) ?? { count: 0, balance: 0 }
      edges.set(key, {
        count: previous.count + 1,
        balance: previous.balance + (a < b ? 1 : -1),
      })
    }
  expect(
    [...edges.values()].every((edge) => edge.count === 2 && edge.balance === 0),
  ).toBe(true)
}

test("indexed mesh matches legacy CSG geometry for varied hole layouts", () => {
  const inputs: PerforatedSheetModelPropsInput[] = [
    {
      length: 50,
      width: 30,
      thickness: 1,
      pitchX: 10,
      pitchY: 10,
      holeDiameter: 5,
      edgeX: 5,
      edgeY: 5,
      stagger: 5,
    },
    {
      length: 60,
      width: 40,
      thickness: 1,
      holeDiameter: 3,
      pitchX: 10,
      pitchY: 10,
      edgeX: 5,
      edgeY: 5,
      stagger: 0,
    },
    {
      length: 80,
      width: 50,
      thickness: 2,
      holeDiameter: 4,
      pitchX: 8,
      pitchY: 9,
      edgeX: 3,
      edgeY: 4,
      stagger: 2,
    },
  ]

  for (const input of inputs) {
    const legacy = legacyCreatePerforatedSheetMesh(input)
    const indexed = createPerforatedSheetMesh(input)
    expect(indexed.indices.length / 3).toBe(legacy.indices.length / 3)
    expect(indexed.positions.length / 3).toBe(legacy.positions.length / 3)

    const legacyGeom = jscad.geometries.geom3.fromPoints(
      Array.from({ length: legacy.indices.length / 3 }, (_, triangle) =>
        legacy.indices
          .slice(triangle * 3, triangle * 3 + 3)
          .map(
            (index) =>
              [
                legacy.positions[index * 3]!,
                legacy.positions[index * 3 + 1]!,
                legacy.positions[index * 3 + 2]!,
              ] as [number, number, number],
          ),
      ),
    )
    const indexedGeom = createPerforatedSheetGeom(input)
    const legacyVolume = jscad.measurements.measureVolume(legacyGeom)
    const indexedVolume = jscad.measurements.measureVolume(indexedGeom)
    expect(
      Math.abs(legacyVolume - indexedVolume) / Math.abs(legacyVolume),
    ).toBeLessThan(1e-3)

    const legacyBounds = jscad.measurements.measureBoundingBox(legacyGeom)
    const indexedBounds = jscad.measurements.measureBoundingBox(indexedGeom)
    for (let corner = 0; corner < 2; corner++)
      for (let axis = 0; axis < 3; axis++)
        expect(
          Math.abs(
            legacyBounds[corner]![axis]! - indexedBounds[corner]![axis]!,
          ),
        ).toBeLessThan(1e-2)
  }
})

test("large staggered hole grid produces a closed indexed mesh", () => {
  const props = {
    length: 200,
    width: 200,
    thickness: 1,
    pitchX: 10,
    pitchY: 10,
    holeDiameter: 5,
    edgeX: 5,
    edgeY: 5,
    stagger: 5,
  }
  const mesh = createPerforatedSheetMesh(props)
  assertWatertight(mesh)

  const holeArea = (48 / 2) * (2.5 * 2.5) * Math.sin((2 * Math.PI) / 48)
  const holeCount = 10 * 20 + 10 * 19
  const expectedVolume = 200 * 200 - holeCount * holeArea
  const geom = createPerforatedSheetGeom(props)
  const volume = jscad.measurements.measureVolume(geom)
  expect(Math.abs(volume - expectedVolume) / expectedVolume).toBeLessThan(1e-6)
  expect(volume).toBeGreaterThan(0)
})
