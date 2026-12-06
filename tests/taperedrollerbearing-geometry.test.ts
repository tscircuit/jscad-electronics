import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import {
  getTaperedRollerBearingDimensions,
  type TaperedRollerBearingModelPropsInput,
} from "@tscircuit/modelprinter"
import {
  createTaperedRollerBearingGeom,
  createTaperedRollerBearingMesh,
} from "../lib/models/taperedrollerbearing"
import {
  assertClosedGearMesh as assertClosedMesh,
  meshBounds,
} from "./fixtures/assert-gear-geometry"
import { raySurfaceHits } from "./fixtures/tslot-geometry-probes"

for (const [name, input] of [
  ["default 25x52x16 15-deg bearing", {}],
  [
    "inch-converted 20-deg tapered bearing",
    {
      innerDiameter: "1in",
      outerDiameter: "2.2in",
      width: "0.65in",
      contactAngle: 20,
    },
  ],
] satisfies [string, TaperedRollerBearingModelPropsInput][]) {
  test(`taperedrollerbearing ${name}: closed cone assembly and separable cup, bore, and envelope`, () => {
    const d = getTaperedRollerBearingDimensions(input)
    const mesh = createTaperedRollerBearingMesh(input)
    expect(mesh.parts.map((part) => part.name)).toEqual([
      "cone assembly",
      "outer cup",
    ])
    const [cone, cup] = mesh.parts.map((part) => part.mesh)
    const coneVolume = assertClosedMesh(cone!)
    const cupVolume = assertClosedMesh(cup!)
    expect(assertClosedMesh(mesh)).toBeCloseTo(coneVolume + cupVolume, 5)

    const bounds = meshBounds(mesh)
    expect(bounds.minimum[0]).toBeCloseTo(-d.outerRadius, 2)
    expect(bounds.maximum[0]).toBeCloseTo(d.outerRadius, 2)
    expect(bounds.minimum[1]).toBeCloseTo(-d.outerRadius, 2)
    expect(bounds.maximum[1]).toBeCloseTo(d.outerRadius, 2)
    expect(bounds.minimum[2]).toBeCloseTo(0, 3)
    expect(bounds.maximum[2]).toBeCloseTo(d.width, 3)

    // Central shaft bore is completely open along +Z
    expect(raySurfaceHits(mesh, [0, 0, -1], [0, 0, 1])).toEqual([])
    const boreHits = raySurfaceHits(mesh, [0, 0, d.width / 2], [1, 0, 0])
    expect(boreHits[0]).toBeCloseTo(d.innerRadius, 2)

    const geom = createTaperedRollerBearingGeom(input)
    jscad.geometries.geom3.validate(geom)
    expect(jscad.measurements.measureVolume(geom)).toBeCloseTo(
      coneVolume + cupVolume,
      5,
    )
  })
}

test("taperedrollerbearing rejects impossible bearing geometry", () => {
  for (const invalid of [
    { innerDiameter: 52, outerDiameter: 52 },
    { innerDiameter: 25, outerDiameter: 30, width: 16, contactAngle: 25 },
    { contactAngle: 3 },
    { innerDiameter: 0 },
  ]) {
    expect(() => createTaperedRollerBearingMesh(invalid)).toThrow()
  }
})
