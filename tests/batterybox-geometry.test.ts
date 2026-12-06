import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import {
  type BatteryBoxModelPropsInput,
  getBatteryBoxDimensions,
} from "@tscircuit/modelprinter"
import {
  createBatteryBoxGeom,
  createBatteryBoxMesh,
} from "../lib/models/batterybox"
import {
  assertClosedGearMesh as assertClosedMesh,
  meshBounds,
} from "./fixtures/assert-gear-geometry"
import { raySurfaceHits } from "./fixtures/tslot-geometry-probes"

for (const [name, input] of [
  ["default 2xAA mounted compartment", {}],
  [
    "compact inch-converted compartment",
    {
      width: "3.4in",
      depth: "1.75in",
      height: "0.95in",
      wallThickness: 2,
      cellDiameter: 14.5,
      cellLength: 50.5,
      holeDiameter: 3.2,
      holePitch: 70,
    },
  ],
] satisfies [string, BatteryBoxModelPropsInput][]) {
  test(`batterybox ${name}: closed housing and sliding lid, cradles, tabs, and mounting holes`, () => {
    const d = getBatteryBoxDimensions(input)
    const mesh = createBatteryBoxMesh(input)
    expect(mesh.parts.map((part) => part.name)).toEqual([
      "housing",
      "sliding lid",
    ])
    const [housing, lid] = mesh.parts.map((part) => part.mesh)
    const housingVolume = assertClosedMesh(housing!)
    const lidVolume = assertClosedMesh(lid!)
    expect(assertClosedMesh(mesh)).toBeCloseTo(housingVolume + lidVolume, 6)

    const bounds = meshBounds(mesh)
    expect(bounds.minimum[0]).toBeCloseTo(-d.width / 2, 3)
    expect(bounds.maximum[0]).toBeCloseTo(d.width / 2, 3)
    expect(bounds.minimum[1]).toBeCloseTo(-d.depth / 2, 3)
    expect(bounds.maximum[1]).toBeCloseTo(d.depth / 2, 3)
    expect(bounds.minimum[2]).toBeCloseTo(0, 3)
    expect(bounds.maximum[2]).toBeCloseTo(d.height, 3)

    expect(meshBounds(housing!).maximum[2]).toBeCloseTo(d.lidBottomZ, 3)
    expect(meshBounds(lid!).minimum[2]).toBeCloseTo(d.lidBottomZ, 3)
    expect(meshBounds(lid!).maximum[2]).toBeCloseTo(d.height, 3)

    // Mounting holes are open through the end fixing tabs
    for (const hole of d.mountingHoles) {
      expect(raySurfaceHits(housing!, [hole.x, hole.y, -1], [0, 0, 1])).toEqual(
        [],
      )
      const wallHits = raySurfaceHits(
        housing!,
        [hole.x, hole.y, d.wallThickness / 2],
        [0, 1, 0],
      )
      expect(wallHits[0]).toBeCloseTo(hole.diameter / 2, 2)
    }

    // Dual semicircular cradles open upward inside housing before the lid
    for (const cradle of d.cradles) {
      const hits = raySurfaceHits(housing!, [0, cradle.y, -1], [0, 0, 1])
      expect(hits).toHaveLength(2)
      expect(hits[0]).toBeCloseTo(1, 3)
      expect(hits[1]).toBeCloseTo(d.wallThickness + 1, 2)
    }

    // Central partition web stands between the two parallel cradles
    const dividerHits = raySurfaceHits(housing!, [0, 0, -1], [0, 0, 1])
    expect(dividerHits).toHaveLength(2)
    expect(dividerHits[0]).toBeCloseTo(1, 3)
    expect(dividerHits[1]).toBeCloseTo(d.lidBottomZ + 1, 3)

    const geom = createBatteryBoxGeom(input)
    jscad.geometries.geom3.validate(geom)
    expect(jscad.measurements.measureVolume(geom)).toBeCloseTo(
      housingVolume + lidVolume,
      5,
    )
  })
}

test("batterybox rejects invalid housing, cradle, and mounting-tab geometry", () => {
  for (const invalid of [
    { depth: 34 },
    { height: 18 },
    { holePitch: 56 },
    { width: 70 },
    { holeDiameter: 0 },
  ]) {
    expect(() => createBatteryBoxMesh(invalid)).toThrow()
  }
})
