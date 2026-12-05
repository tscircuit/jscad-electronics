import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import {
  type AdhesiveMountElectricalComponentHeatsinkModelPropsInput,
  getAdhesiveMountElectricalComponentHeatsinkDimensions,
} from "@tscircuit/modelprinter"
import {
  createAdhesiveMountElectricalComponentHeatsinkGeom,
  createAdhesiveMountElectricalComponentHeatsinkMesh,
} from "../lib/models/adhesivemountelectricalcomponentheatsink"
import {
  assertClosedGearMesh as assertClosedMesh,
  meshBounds,
} from "./fixtures/assert-gear-geometry"
import { raySurfaceHits } from "./fixtures/tslot-geometry-probes"

for (const [name, input] of [
  ["default 20x20x10 6-fin heatsink", {}],
  [
    "roadmap 20x25x12 6-fin heatsink",
    {
      width: 20,
      length: 25,
      height: 12,
      baseThickness: 2,
      finThickness: 1,
      finCount: 6,
    },
  ],
  [
    "2-fin wide channel heatsink",
    {
      width: "1in",
      length: 30,
      height: 15,
      baseThickness: 3,
      finThickness: 2,
      finCount: 2,
    },
  ],
  [
    "dense 16-fin heatsink",
    {
      width: 32,
      length: 24,
      height: 14,
      baseThickness: 2.5,
      finThickness: 0.8,
      finCount: 16,
    },
  ],
] satisfies [
  string,
  AdhesiveMountElectricalComponentHeatsinkModelPropsInput,
][]) {
  test(`adhesivemountelectricalcomponentheatsink ${name}: closed manifold, exact volume, bounds, and fin channels`, () => {
    const dims = getAdhesiveMountElectricalComponentHeatsinkDimensions(input)
    const mesh = createAdhesiveMountElectricalComponentHeatsinkMesh(input)
    const meshVolume = assertClosedMesh(mesh)
    expect(meshVolume).toBeCloseTo(dims.volume, 8)

    const bounds = meshBounds(mesh)
    expect(bounds.minimum[0]).toBeCloseTo(-dims.width / 2, 9)
    expect(bounds.maximum[0]).toBeCloseTo(dims.width / 2, 9)
    expect(bounds.minimum[1]).toBeCloseTo(-dims.length / 2, 9)
    expect(bounds.maximum[1]).toBeCloseTo(dims.length / 2, 9)
    expect(bounds.minimum[2]).toBeCloseTo(0, 9)
    expect(bounds.maximum[2]).toBeCloseTo(dims.height, 9)

    // Probe mid-gap channel floor vs fin crest along +Z
    const firstFinRight = -dims.width / 2 + (dims.finPitch - dims.finGap)
    const gapMidX = firstFinRight + dims.finGap / 2
    const gapHits = raySurfaceHits(mesh, [gapMidX, 0, -1], [0, 0, 1])
    expect(gapHits).toHaveLength(2)
    expect(gapHits[0]).toBeCloseTo(1, 7)
    expect(gapHits[1]).toBeCloseTo(dims.baseTopZ + 1, 7)

    const outerFinMidX = -dims.width / 2 + (dims.finPitch - dims.finGap) / 2
    const finHits = raySurfaceHits(mesh, [outerFinMidX, 0, -1], [0, 0, 1])
    expect(finHits).toHaveLength(2)
    expect(finHits[0]).toBeCloseTo(1, 7)
    expect(finHits[1]).toBeCloseTo(dims.height + 1, 7)

    const geom = createAdhesiveMountElectricalComponentHeatsinkGeom(input)
    jscad.geometries.geom3.validate(geom)
    expect(jscad.measurements.measureVolume(geom)).toBeCloseTo(dims.volume, 7)
  })
}

test("adhesivemountelectricalcomponentheatsink rejects unrenderable parameters", () => {
  for (const invalid of [
    { width: 0 },
    { height: 2, baseThickness: 2 },
    { width: 6, finThickness: 1, finCount: 6 },
    { finCount: 1 },
    { finCount: 129 },
  ]) {
    expect(() =>
      createAdhesiveMountElectricalComponentHeatsinkMesh(invalid),
    ).toThrow()
  }
})
