import { describe, expect, test } from "bun:test"
import { clipMeshToZRange } from "../lib/mechanical/clip-mesh-to-z-range"
import { getQuadPinMap } from "../lib/utils/getQuadPinMap"
import { convertCSGToThreeGeom } from "../lib/vanilla/convertCSGToThreeGeom"
import { h } from "../lib/vanilla/h"
import {
  Colorize,
  Cube,
  Custom,
  Rotate,
  Subtract,
} from "../lib/vanilla/primitives"
import { render } from "../lib/vanilla/render"

describe("convertCSGToThreeGeom guards", () => {
  test("does not mutate frozen polygon vertices and skips degenerate polygons with fewer than 3 vertices", () => {
    const frozenTriangle = [
      Object.freeze([0, 0, 0]),
      Object.freeze([1, 0, 0]),
      Object.freeze([0, 1, 0]),
    ]
    const geom = convertCSGToThreeGeom({
      polygons: [
        { vertices: [] },
        { vertices: [Object.freeze([0, 0, 0]), Object.freeze([1, 0, 0])] },
        { vertices: frozenTriangle },
      ],
    })

    expect(geom.getAttribute("position").count).toBe(3)
    expect(geom.getIndex()?.count).toBe(3)
    expect("index" in frozenTriangle[0]!).toBe(false)
  })

  test("returns an empty BufferGeometry for nullish CSG input", () => {
    const geom = convertCSGToThreeGeom(null)
    expect(geom.getAttribute("position")).toBeUndefined()
  })
})

describe("clipMeshToZRange guards", () => {
  const unitTetrahedron = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
    indices: [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3],
  }

  test("returns an empty mesh for inverted, zero-thickness, or non-finite z ranges", () => {
    expect(clipMeshToZRange(unitTetrahedron, 0.8, 0.2)).toEqual({
      positions: [],
      indices: [],
    })
    expect(
      clipMeshToZRange(
        { positions: [0, 0, 0.5, 1, 0, 0.5, 0, 1, 0.5], indices: [0, 1, 2] },
        0.5,
        0.5,
      ),
    ).toEqual({
      positions: [],
      indices: [],
    })
    expect(clipMeshToZRange(unitTetrahedron, Number.NaN, 1)).toEqual({
      positions: [],
      indices: [],
    })
  })

  test("skips trailing incomplete triangles and out-of-bounds vertex indices", () => {
    const result = clipMeshToZRange(
      {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
        // Valid tetrahedron + out-of-bounds triangle + trailing partial triangle
        indices: [0, 2, 1, 0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 1, 99, 0, 1],
      },
      -1,
      2,
    )
    expect(result.indices.length).toBe(12)
  })
})

describe("vanilla render guards", () => {
  const createMockJscad = () => {
    const calls: {
      rotateX: number[]
      rotateY: number[]
      rotateZ: number[]
      subtractArgs: unknown[][]
    } = {
      rotateX: [],
      rotateY: [],
      rotateZ: [],
      subtractArgs: [],
    }
    const jscad: any = {
      primitives: {
        cube: (opts: any) => ({ kind: "cube", opts }),
      },
      booleans: {
        union: (geoms: any[]) => ({ kind: "union", geoms }),
        subtract: (...args: any[]) => {
          calls.subtractArgs.push(args)
          return { kind: "subtract", args }
        },
      },
      hulls: {
        hull: (geoms: any[]) => ({ kind: "hull", geoms }),
      },
      geometries: {
        geom2: { isA: () => false },
        path2: { isA: () => false },
        geom3: { isA: () => false },
      },
      extrusions: {},
      expansions: {},
      modifiers: {},
      colors: {},
      transforms: {
        translate: (_off: any, g: any) => g,
        rotateX: (angle: number, g: any) => {
          calls.rotateX.push(angle)
          return g
        },
        rotateY: (angle: number, g: any) => {
          calls.rotateY.push(angle)
          return g
        },
        rotateZ: (angle: number, g: any) => {
          calls.rotateZ.push(angle)
          return g
        },
      },
      maths: {
        mat4: {
          create: () => new Array(16).fill(0),
          multiply: () => new Array(16).fill(0),
          fromTranslation: () => new Array(16).fill(0),
          fromTaitBryanRotation: () => new Array(16).fill(0),
          fromZRotation: () => new Array(16).fill(0),
        },
      },
    }
    return { jscad, calls }
  }

  test("parses trimmed/signed degree angles and guards non-finite rotation values", () => {
    const { jscad, calls } = createMockJscad()
    render(
      h(Rotate, { angles: [" 90deg ", "+180deg", "Infinity"] }, h(Cube, {})),
      jscad,
    )
    expect(calls.rotateX[0]).toBeCloseTo(Math.PI / 2, 6)
    expect(calls.rotateY[0]).toBeCloseTo(Math.PI, 6)
    expect(calls.rotateZ[0]).toBe(0)
  })

  test("preserves inherited color context through Rotate and avoids subtracting an empty list for single-child Subtract", () => {
    const { jscad, calls } = createMockJscad()
    const result = render(
      h(
        Colorize,
        { color: "#ff0000" },
        h(
          Rotate,
          { z: 0 },
          h(Subtract, {}, h(Custom, { geometry: { kind: "solid" } }), false),
        ),
      ),
      jscad,
    )
    expect(calls.subtractArgs).toHaveLength(0)
    expect(result.geometries).toHaveLength(1)
    expect(result.geometries[0]?.color).toBe("#ff0000")
  })
})

describe("getQuadPinMap guards", () => {
  test("returns sentinel only for non-positive num_pins and avoids fractional indices when num_pins is not divisible by 4", () => {
    expect(getQuadPinMap({ num_pins: 0 })).toEqual([-1])
    expect(getQuadPinMap({ num_pins: -4 })).toEqual([-1])

    const map = getQuadPinMap({
      num_pins: 6,
      startingpin: ["leftside", "bottompin"],
    })
    expect(map[0]).toBe(-1)
    expect(map).toHaveLength(7)
    expect(Object.keys(map)).toEqual(["0", "1", "2", "3", "4", "5", "6"])
    expect(map.slice(1).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6])
  })
})
