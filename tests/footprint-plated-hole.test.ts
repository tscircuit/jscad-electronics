import { test, expect } from "bun:test"
import * as jscad from "@jscad/modeling"
import { FootprintPlatedHole } from "../lib/FootprintPlatedHole"
import { importVanilla } from "./fixtures/importVanilla.js"

test("FootprintPlatedHole handles circle shape without throwing", () => {
  const hole: any = {
    shape: "circle",
    x: 0,
    y: 0,
    outer_diameter: 1.0,
    hole_diameter: 0.5,
  }

  let res: any
  expect(() => {
    res = FootprintPlatedHole({ hole })
  }).not.toThrow()
  expect(res).toBeDefined()
})

test("FootprintPlatedHole handles circular_hole_with_rect_pad variant", () => {
  const hole: any = {
    shape: "circular_hole_with_rect_pad",
    x: 1.2,
    y: -0.5,
    rect_pad_width: 1.6,
    hole_diameter: 0.6,
  }

  let res: any
  expect(() => {
    res = FootprintPlatedHole({ hole })
  }).not.toThrow()
  expect(res).toBeDefined()
})

test("FootprintPlatedHole renders oval, pill_hole_with_rect_pad, rotated_pill_hole_with_rect_pad, hole_with_polygon_pad, and rotated pads to valid 3D meshes", async () => {
  const { getJscadModelForFootprintWithPads } = await importVanilla()

  const circuitJson: any[] = [
    {
      type: "pcb_plated_hole",
      shape: "oval",
      x: -6,
      y: 0,
      outer_width: 2.4,
      outer_height: 1.2,
      hole_width: 1.4,
      hole_height: 0.6,
      ccw_rotation: 90,
      layers: ["top", "bottom"],
    },
    {
      type: "pcb_plated_hole",
      shape: "pill",
      x: -3,
      y: 0,
      outer_width: 2.2,
      outer_height: 1.0,
      hole_width: 1.2,
      hole_height: 0.5,
      ccw_rotation: 90,
      layers: ["top", "bottom"],
    },
    {
      type: "pcb_plated_hole",
      shape: "pill_hole_with_rect_pad",
      x: 0,
      y: 0,
      rect_pad_width: 2.6,
      rect_pad_height: 1.4,
      hole_width: 1.4,
      hole_height: 0.6,
      hole_offset_x: 0.2,
      hole_offset_y: -0.1,
      layers: ["top", "bottom"],
    },
    {
      type: "pcb_plated_hole",
      shape: "rotated_pill_hole_with_rect_pad",
      x: 3,
      y: 0,
      rect_pad_width: 2.8,
      rect_pad_height: 1.4,
      rect_ccw_rotation: 90,
      hole_width: 1.4,
      hole_height: 0.6,
      hole_ccw_rotation: 90,
      hole_offset_x: 0,
      hole_offset_y: 0.15,
      layers: ["top", "bottom"],
    },
    {
      type: "pcb_plated_hole",
      shape: "hole_with_polygon_pad",
      x: 6,
      y: 0,
      pad_outline: [
        { x: -1.2, y: -0.8 },
        { x: 1.2, y: -0.8 },
        { x: 1.2, y: 0.8 },
        { x: -1.2, y: 0.8 },
      ],
      hole_shape: "circle",
      hole_diameter: 0.8,
      hole_offset_x: 0.1,
      hole_offset_y: 0,
      layers: ["top", "bottom"],
    },
    {
      type: "pcb_plated_hole",
      shape: "circular_hole_with_rect_pad",
      x: 9,
      y: 0,
      rect_pad_width: 2.4,
      rect_pad_height: 1.2,
      rect_ccw_rotation: 90,
      hole_diameter: 0.7,
      hole_offset_x: 0,
      hole_offset_y: 0.2,
      layers: ["top", "bottom"],
    },
  ]

  // Render via FootprintPlatedHole JSX directly
  for (const hole of circuitJson) {
    expect(() => FootprintPlatedHole({ hole })).not.toThrow()
  }

  // Also verify full CSG boolean evaluation via vanilla ExtrudedPads / createJSCADRenderer
  const {
    ExtrudedPads: VanillaExtrudedPads,
    createJSCADRenderer,
    h,
  } = await importVanilla()
  const geometries: any[] = []
  const { createJSCADRoot } = createJSCADRenderer(jscad)
  createJSCADRoot(geometries).render(h(VanillaExtrudedPads, { circuitJson }))
  expect(geometries).toHaveLength(6)

  // Verify 90-degree rotated oval & rect pads swap X/Y bounding box extents
  const [ovalMin, ovalMax] = jscad.measurements.measureBoundingBox(
    geometries[0]!.geom,
  )
  expect(ovalMax[0] - ovalMin[0]).toBeCloseTo(1.2, 1)
  expect(ovalMax[1] - ovalMin[1]).toBeCloseTo(2.4, 1)

  const [rotPillRectMin, rotPillRectMax] =
    jscad.measurements.measureBoundingBox(geometries[3]!.geom)
  expect(rotPillRectMax[0] - rotPillRectMin[0]).toBeCloseTo(1.4, 5)
  expect(rotPillRectMax[1] - rotPillRectMin[1]).toBeCloseTo(2.8, 5)

  const [polyMin, polyMax] = jscad.measurements.measureBoundingBox(
    geometries[4]!.geom,
  )
  expect(polyMax[0] - polyMin[0]).toBeCloseTo(2.4, 5)
  expect(polyMax[1] - polyMin[1]).toBeCloseTo(1.6, 5)
  expect((polyMax[0] + polyMin[0]) / 2).toBeCloseTo(6, 5)

  void getJscadModelForFootprintWithPads
})
