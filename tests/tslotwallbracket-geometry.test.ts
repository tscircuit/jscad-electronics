import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import {
  getTSlotWallBracketDimensions,
  type TSlotWallBracketModelPropsInput,
} from "@tscircuit/modelprinter"
import {
  createTSlotWallBracketGeom,
  createTSlotWallBracketMesh,
} from "../lib/models/tslotwallbracket"
import {
  assertClosedGearMesh as assertClosedMesh,
  meshBounds,
} from "./fixtures/assert-gear-geometry"
import { raySurfaceHits } from "./fixtures/tslot-geometry-probes"

for (const [name, input] of [
  ["default 40x50x80 Z-offset bracket", {}],
  [
    "inch-converted custom standoff bracket",
    {
      width: "2in",
      depth: "2in",
      height: "3.5in",
      thickness: "0.2in",
      holeDiameter: "0.25in",
      holePitch: ["1in", "2in"],
    },
  ],
] satisfies [string, TSlotWallBracketModelPropsInput][]) {
  test(`tslotwallbracket ${name}: closed manifold, volume, Z-web, and four horizontal through holes`, () => {
    const d = getTSlotWallBracketDimensions(input)
    const mesh = createTSlotWallBracketMesh(input)
    const volume = assertClosedMesh(mesh)

    const holeRadius = d.holeDiameter / 2
    const nominalVolume =
      d.width * d.thickness * (d.height - d.thickness + d.depth) -
      4 * Math.PI * holeRadius ** 2 * d.thickness
    expect(Math.abs(volume / nominalVolume - 1)).toBeLessThan(0.004)

    const bounds = meshBounds(mesh)
    expect(bounds.minimum[0]).toBeCloseTo(-d.width / 2, 3)
    expect(bounds.maximum[0]).toBeCloseTo(d.width / 2, 3)
    expect(bounds.minimum[1]).toBeCloseTo(d.rearFaceY, 3)
    expect(bounds.maximum[1]).toBeCloseTo(d.frontFaceY, 3)
    expect(bounds.minimum[2]).toBeCloseTo(0, 3)
    expect(bounds.maximum[2]).toBeCloseTo(d.height, 3)

    // Each of the 4 holes passes cleanly along Y through its respective flange
    for (const hole of d.mountingHoles) {
      expect(
        raySurfaceHits(
          mesh,
          [hole.center.x, d.rearFaceY - 1, hole.center.z],
          [0, 1, 0],
        ),
      ).toEqual([])
      const midFlangeY = hole.center.y + hole.direction.y * (d.thickness / 2)
      const wallHits = raySurfaceHits(
        mesh,
        [hole.center.x, midFlangeY, hole.center.z],
        [0, 0, 1],
      )
      expect(wallHits[0]).toBeCloseTo(holeRadius, 2)
    }

    // Central horizontal standoff web spans Y=0 at Z in [webBottomZ..webTopZ]
    const webHits = raySurfaceHits(mesh, [0, 0, -1], [0, 0, 1])
    expect(webHits).toHaveLength(2)
    expect(webHits[0]).toBeCloseTo(d.webBottomZ + 1, 3)
    expect(webHits[1]).toBeCloseTo(d.webTopZ + 1, 3)

    const geom = createTSlotWallBracketGeom(input)
    jscad.geometries.geom3.validate(geom)
    expect(jscad.measurements.measureVolume(geom)).toBeCloseTo(volume, 5)
  })
}

test("tslotwallbracket rejects impossible bracket dimensions", () => {
  for (const invalid of [
    { depth: 10 },
    { holePitch: [6, 50] as [number, number] },
    { holePitch: [24, 11] as [number, number] },
    { holeDiameter: 0 },
  ]) {
    expect(() => createTSlotWallBracketMesh(invalid)).toThrow()
  }
})
