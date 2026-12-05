import { expect, test } from "bun:test"
import * as jscadModeling from "@jscad/modeling"
import { createJSCADRenderer } from "jscad-fiber"
import { Footprinter3d } from "../lib/Footprinter3d"

const boundsOf = (footprint: string) => {
  const geoms: any[] = []
  const { createJSCADRoot } = createJSCADRenderer(jscadModeling as any)
  createJSCADRoot(geoms).render(<Footprinter3d footprint={footprint} />)
  const [min, max] = jscadModeling.measurements.measureAggregateBoundingBox(
    ...geoms,
  )
  return {
    length: max[0]! - min[0]!,
    width: max[1]! - min[1]!,
    height: max[2]! - min[2]!,
  }
}

/**
 * JLCPCB's land pattern for a 100uF 35V 6.3 x 5.4mm aluminium can
 * (CAP-SMD_BD6.3-L6.6-W6.6-LS7.2), which is how `tsci import` writes the part
 * when the supplier has no 3D model for it. A can's pads run along the part, so
 * the parametric chip drew a 5.3 x 1.0 x 1.0mm sliver between them.
 */
const canLand = "cap_p5.3398mm_pw3.5mm_ph1.2mm"

test.each([canLand, `${canLand}_polarized`])(
  "%s is a 6.3mm can on its 6.6mm base, not a sliver",
  (footprint) => {
    const bounds = boundsOf(footprint)

    // Base, plus the terminals that run out from under it.
    expect(bounds.length).toBeGreaterThan(6.6)
    expect(bounds.length).toBeLessThan(7.8)
    expect(Math.abs(bounds.width - 6.6) / 6.6).toBeLessThan(0.06)
    // No height in the footprint: the estimate must not come in under the part.
    expect(bounds.height).toBeGreaterThanOrEqual(5.4)
  },
)

test("a height in the footprint is the height of the can", () => {
  expect(boundsOf(`${canLand}_h5.4mm_polarized`).height).toBeCloseTo(5.4, 2)
  expect(boundsOf(`${canLand}_h7.7mm_polarized`).height).toBeCloseTo(7.7, 2)
})

/**
 * Manufacturers' recommended lands for the standard can diameters: pad along
 * the part, pad across it, gap between the pads, and the base they carry.
 */
test.each([
  [4, 2.6, 1.6, 1.0, 4.3],
  [5, 3.0, 1.6, 1.4, 5.3],
  [6.3, 3.5, 1.6, 1.9, 6.6],
  [8, 3.5, 2.5, 3.0, 8.3],
  [10, 4.0, 2.5, 4.0, 10.3],
] as const)(
  "the recommended land for a %smm can derives its base within 6%%",
  (_diameter, padWidth, padHeight, padGap, baseSide) => {
    const bounds = boundsOf(
      `cap_p${padGap + padWidth}mm_pw${padWidth}mm_ph${padHeight}mm_polarized`,
    )

    expect(Math.abs(bounds.width - baseSide) / baseSide).toBeLessThan(0.06)
  },
)

/**
 * Chip pads are wider across the part than along it, however large the chip:
 * these must stay chips. The last one is a tantalum D case (7343), the largest
 * polarized chip there is.
 */
test.each([
  "cap_p0.8402mm_pw0.5mm_ph0.54mm",
  "cap_p2.925mm_pw1.2mm_ph1.75mm",
  "cap_p5.925mm_pw1.3mm_ph3.35mm",
  "cap_p5.2mm_pw2.4mm_ph2.7mm_polarized",
])("%s is still a chip", (footprint) => {
  expect(boundsOf(footprint).height).toBeLessThan(3)
})
