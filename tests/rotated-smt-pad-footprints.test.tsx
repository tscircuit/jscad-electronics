import { expect, test } from "bun:test"
import * as jscad from "@jscad/modeling"
import type { Geom3 } from "@jscad/modeling/src/geometries/types"
import { createJSCADRenderer } from "jscad-fiber"
import { Footprinter3d } from "../lib/Footprinter3d"
import { getSmtPadRects } from "../lib/utils/getSmtPadRects"

const renderFootprintGeoms = (footprint: string): Geom3[] => {
  const container: Array<{ geom: Geom3 }> = []
  const { createJSCADRoot } = createJSCADRenderer(jscad as never)
  createJSCADRoot(container).render(<Footprinter3d footprint={footprint} />)
  return container.map((entry) => entry.geom)
}

test("getSmtPadRects and Footprinter3d preserve leads and axis orientation for pin1location-rotated footprints", () => {
  const sot343RotatedPads = getSmtPadRects("sot343_pin1location(leftside,top)")
  expect(sot343RotatedPads).toHaveLength(4)
  expect(sot343RotatedPads[0]!.width).toBeCloseTo(0.45, 6)
  expect(sot343RotatedPads[0]!.height).toBeCloseTo(1.05, 6)

  const sot343Geoms = renderFootprintGeoms("sot343_pin1location(leftside,top)")
  expect(sot343Geoms.length).toBeGreaterThanOrEqual(5)

  const wson180Pads = getSmtPadRects("wson8_pin1location(topside,right)")
  expect(wson180Pads).toHaveLength(9)

  const wsonUnrotated = renderFootprintGeoms("wson8")
  const wsonRotated180 = renderFootprintGeoms(
    "wson8_pin1location(topside,right)",
  )
  const [unrotMin, unrotMax] =
    jscad.measurements.measureAggregateBoundingBox(wsonUnrotated)
  const [rot180Min, rot180Max] =
    jscad.measurements.measureAggregateBoundingBox(wsonRotated180)
  expect(rot180Max[0] - rot180Min[0]).toBeCloseTo(unrotMax[0] - unrotMin[0], 5)
  expect(rot180Max[1] - rot180Min[1]).toBeCloseTo(unrotMax[1] - unrotMin[1], 5)
})
