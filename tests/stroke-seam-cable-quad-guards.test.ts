import { expect, test } from "bun:test"
import { createBundleFanoutPath } from "../lib/cables/create-bundle-fanout-path"
import { createCablePathFrames } from "../lib/cables/path-frames"
import { sweepRoundCable } from "../lib/cables/sweep-round-cable"
import {
  circularProfile,
  joinProfileMeshes,
} from "../lib/mechanical/extrude-planar-profile"
import { getExpandedStroke } from "../lib/utils/getExpandedStroke"
import { getQuadCoords } from "../lib/utils/getQuadCoords"

test("getExpandedStroke handles 180-degree hairpins, duplicate consecutive points, and straight thin strokes", () => {
  // 180-degree hairpin foldback must bevel cleanly instead of producing NaN
  const hairpin = getExpandedStroke(
    [
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 0, y: 0 },
    ],
    2,
  )
  expect(
    hairpin.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
  ).toBe(true)

  // Consecutive duplicate points must not divide by zero
  const withDup = getExpandedStroke(
    [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
    ],
    1,
  )
  expect(
    withDup.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
  ).toBe(true)

  // Straight 3-point stroke with narrow width (0.2) must NOT trigger a bevel (2*3 = 6 vertices, not 8)
  const thinStraight = getExpandedStroke(
    [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 10, y: 0 },
    ],
    0.2,
  )
  expect(thinStraight).toHaveLength(6)
})

test("joinProfileMeshes welds -0 / -1e-15 and +0 seam vertices and circularProfile validates inputs", () => {
  const meshA = {
    positions: [-1e-15, 0, 0, 1, 0, 0, 0, 1, 0],
    indices: [0, 1, 2],
  }
  const meshB = {
    positions: [0, 0, 0, 0, 1, 0, -1, 0, 0],
    indices: [0, 1, 2],
  }
  const joined = joinProfileMeshes([meshA, meshB])
  // Shared vertices (0,0,0) and (0,1,0) must weld -> 4 unique vertices (12 floats), not 5 (15 floats)
  expect(joined.positions.length / 3).toBe(4)

  expect(() => circularProfile(0, 0, 0, 16)).toThrow()
  expect(() => circularProfile(0, 0, 1, 2)).toThrow()
  expect(() => circularProfile(0, 0, Number.NaN, 16)).toThrow()
})

test("createBundleFanoutPath handles zero-length segments without emitting NaN", () => {
  const result = createBundleFanoutPath([
    [0, 0, 0],
    [0, 0, 0],
    [10, 0, 0],
  ])
  expect(result.path.every((pt) => pt.every(Number.isFinite))).toBe(true)
})

test("sweepRoundCable validates frames, diameter, and radialSegments", () => {
  const validFrames = createCablePathFrames([
    [0, 0, 0],
    [10, 0, 0],
  ])
  expect(() =>
    sweepRoundCable({
      frames: [],
      diameter: 1,
      radialSegments: 8,
      color: [1, 0, 0, 1],
      name: "empty",
    }),
  ).toThrow()
  expect(() =>
    sweepRoundCable({
      frames: validFrames,
      diameter: 0,
      radialSegments: 8,
      color: [1, 0, 0, 1],
      name: "zero-diam",
    }),
  ).toThrow()
  expect(() =>
    sweepRoundCable({
      frames: validFrames,
      diameter: 1,
      radialSegments: 2,
      color: [1, 0, 0, 1],
      name: "low-seg",
    }),
  ).toThrow()
})

test("getQuadCoords rejects non-multiple-of-4 pin_count and non-integer pin numbers", () => {
  expect(() =>
    getQuadCoords({
      pin_count: 6,
      pn: 2,
      w: 10,
      h: 10,
      p: 1,
      pl: 0.5,
    }),
  ).toThrow()
  expect(() =>
    getQuadCoords({
      pin_count: 8,
      pn: 1.5,
      w: 10,
      h: 10,
      p: 1,
      pl: 0.5,
    }),
  ).toThrow()
})
