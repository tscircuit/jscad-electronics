import { expect, test } from "bun:test"
import * as jscadModeling from "@jscad/modeling"
import { fp } from "@tscircuit/footprinter"
import { importVanilla } from "./fixtures/importVanilla.js"

const measureModelBounds = (geometries: Array<{ geom: unknown }>) => {
  const flat = geometries.flat(Infinity) as Array<{ geom: unknown }>
  const [min, max] = jscadModeling.measurements.measureAggregateBoundingBox(
    ...flat.map((entry) => entry.geom as never),
  )
  return { min, max }
}

test("lcc20 default and parametric footprints align ceramic body, lid, castellations, and bottom lands", async () => {
  const { getJscadModelForFootprint } = await importVanilla()

  const base = getJscadModelForFootprint("lcc20", jscadModeling)
  expect(base.geometries.length).toBeGreaterThan(0)
  const { min, max } = measureModelBounds(base.geometries)

  // Default lcc20 spans [-2.25, +2.25] in X/Y and 1.80mm height above the board
  expect(min[0]).toBeCloseTo(-2.25, 2)
  expect(max[0]).toBeCloseTo(2.25, 2)
  expect(min[1]).toBeCloseTo(-2.25, 2)
  expect(max[1]).toBeCloseTo(2.25, 2)
  expect(min[2]).toBeCloseTo(0, 2)
  expect(max[2]).toBeCloseTo(1.8, 2)

  // Every PCB pad in lcc20 has intersecting bottom gold land geometry at z = 0.04mm
  const pads = fp
    .string("lcc20")
    .circuitJson()
    .filter((el) => el.type === "pcb_smtpad" && el.shape === "rect")
  expect(pads).toHaveLength(20)
  for (const pad of pads) {
    const probe = jscadModeling.primitives.cuboid({
      size: [0.2, 0.2, 0.06],
      center: [pad.x, pad.y, 0.04],
    })
    const hits = base.geometries.some(({ geom }: { geom: unknown }) => {
      const inter = jscadModeling.booleans.intersect(geom as never, probe)
      return jscadModeling.measurements.measureVolume(inter) > 0
    })
    expect(hits).toBe(true)
  }

  // Pin-1 (-X, +Y) corner bevel removes volume relative to opposite (+X, -Y) corner
  const pin1CornerProbe = jscadModeling.primitives.cuboid({
    size: [0.2, 0.2, 0.8],
    center: [-2.2, 2.2, 0.8],
  })
  const oppositeCornerProbe = jscadModeling.primitives.cuboid({
    size: [0.2, 0.2, 0.8],
    center: [2.2, -2.2, 0.8],
  })
  const pin1CornerVolume = base.geometries.reduce(
    (sum: number, { geom }: { geom: unknown }) =>
      sum +
      jscadModeling.measurements.measureVolume(
        jscadModeling.booleans.intersect(geom as never, pin1CornerProbe),
      ),
    0,
  )
  const oppositeCornerVolume = base.geometries.reduce(
    (sum: number, { geom }: { geom: unknown }) =>
      sum +
      jscadModeling.measurements.measureVolume(
        jscadModeling.booleans.intersect(geom as never, oppositeCornerProbe),
      ),
    0,
  )
  expect(pin1CornerVolume).toBeLessThan(oppositeCornerVolume)

  // Parametric JEDEC 9x9mm 1.27mm-pitch LCC-20 + thermalpad variant scale cleanly
  const custom = getJscadModelForFootprint(
    "lcc20_w9_h9_p1.27_pw0.65_pl1.25_thermalpad",
    jscadModeling,
  )
  const customBounds = measureModelBounds(custom.geometries)
  expect(customBounds.min[0]).toBeCloseTo(-4.5, 2)
  expect(customBounds.max[0]).toBeCloseTo(4.5, 2)
  expect(customBounds.min[1]).toBeCloseTo(-4.5, 2)
  expect(customBounds.max[1]).toBeCloseTo(4.5, 2)
  expect(customBounds.max[2]).toBeCloseTo(1.8, 2)

  // Thermal pad at center (0, 0) has intersecting bottom metallization
  const centerProbe = jscadModeling.primitives.cuboid({
    size: [0.5, 0.5, 0.06],
    center: [0, 0, 0.04],
  })
  const hasThermalLand = custom.geometries.some(
    ({ geom }: { geom: unknown }) =>
      jscadModeling.measurements.measureVolume(
        jscadModeling.booleans.intersect(geom as never, centerProbe),
      ) > 0,
  )
  expect(hasThermalLand).toBe(true)
})
