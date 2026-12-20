import { describe, expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { indexedMeshToGeom3 } from "../lib/mechanical/indexedMeshToGeom3"
import {
  listJscadNamedEdges,
  listJscadReferenceFeatures,
  type NamedJscadModel,
  readJscadNamedEdge,
} from "../lib/named-edges"
import { range } from "../lib/utils/range"
import { h } from "../lib/vanilla/h"

describe("vanilla h()", () => {
  test("ignores true boolean children just like false and nullish values", () => {
    const node = h("box", {}, true, false, null, undefined, "child")
    expect(node.children).toEqual(["child"])
  })
})

describe("range", () => {
  test("returns empty array for non-finite or non-positive lengths instead of throwing", () => {
    expect(range(Number.POSITIVE_INFINITY)).toEqual([])
    expect(range(Number.NaN)).toEqual([])
    expect(range(-3)).toEqual([])
    expect(range(3)).toEqual([0, 1, 2])
  })
})

describe("indexedMeshToGeom3", () => {
  test("skips trailing incomplete index tuples and out-of-bounds or non-finite vertices", () => {
    const geom = indexedMeshToGeom3({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, Number.NaN, 0, 0],
      // valid tri (0,1,2), out-of-bounds tri (0,1,99), non-finite tri (0,1,3), trailing incomplete (0,1)
      indices: [0, 1, 2, 0, 1, 99, 0, 1, 3, 0, 1],
    })
    const polygons = jscad.geometries.geom3.toPolygons(geom)
    expect(polygons).toHaveLength(1)
    expect(
      polygons[0]!.vertices.every((v) => v.every((c) => Number.isFinite(c))),
    ).toBe(true)
  })
})

describe("named-edges", () => {
  test("handles missing referenceFeatures and rejects non-finite path points", () => {
    const emptyModel = {
      geometries: [],
      referenceFeatures: undefined,
    } as unknown as NamedJscadModel
    expect(listJscadReferenceFeatures(emptyModel)).toEqual([])
    expect(listJscadNamedEdges(emptyModel)).toEqual([])

    const nanPath = jscad.geometries.path2.fromPoints({ closed: false }, [
      [0, 0],
      [Number.NaN, 1],
    ])
    const badModel = {
      geometries: [],
      referenceFeatures: {
        bad: {
          geometry: nanPath,
          matrix: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
        },
      },
    } as unknown as NamedJscadModel
    expect(() => readJscadNamedEdge(badModel, "bad")).toThrow(/finite/i)
  })
})
