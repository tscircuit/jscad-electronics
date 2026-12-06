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

test("usba default and parametric footprints align shell, cavity, contacts, and through-hole tails", async () => {
  const { getJscadModelForFootprint } = await importVanilla()

  const base = getJscadModelForFootprint("usba", jscadModeling)
  expect(base.geometries.length).toBeGreaterThan(0)
  const { min, max } = measureModelBounds(base.geometries)

  // Shell spans Y in [-12.99, +0.86], height 5.72mm above board, tails below Z=0
  expect(min[1]).toBeCloseTo(-12.99, 2)
  expect(max[1]).toBeCloseTo(0.86, 2)
  expect(max[2]).toBeCloseTo(5.72, 2)
  expect(min[2]).toBeLessThan(-2.0)

  // Every plated hole in footprinter has intersecting geometry below Z=0
  const holes = fp
    .string("usba")
    .circuitJson()
    .filter((el) => el.type === "pcb_plated_hole")
  expect(holes).toHaveLength(6)
  for (const hole of holes) {
    if (!("x" in hole)) continue
    const probe = jscadModeling.primitives.cuboid({
      size: [0.3, 0.3, 0.5],
      center: [hole.x, hole.y, -1.0],
    })
    const hits = base.geometries.some(({ geom }: { geom: unknown }) => {
      const inter = jscadModeling.booleans.intersect(geom as never, probe)
      return jscadModeling.measurements.measureVolume(inter) > 0
    })
    expect(hits).toBe(true)
  }

  // Parametric width/length/bodybottom overrides shift the 3D shell envelope accordingly
  const custom = getJscadModelForFootprint(
    "usba_w14mm_h15mm_bodybottom13.5mm",
    jscadModeling,
  )
  const customBounds = measureModelBounds(custom.geometries)
  expect(customBounds.min[1]).toBeCloseTo(-13.5, 2)
  expect(customBounds.max[1]).toBeCloseTo(1.5, 2)
})

test("usbmicro default and parametric footprints align beveled shell, flange, slot tabs, and SMD tails", async () => {
  const { getJscadModelForFootprint } = await importVanilla()

  const base = getJscadModelForFootprint("usbmicro", jscadModeling)
  expect(base.geometries.length).toBeGreaterThan(0)
  const { min, max } = measureModelBounds(base.geometries)

  // Default flange width 8.0mm, front mouth Y=-2.3, rear SMD tails behind rowy=2.675, height ~2.45mm
  expect(max[0]! - min[0]!).toBeCloseTo(8.0, 2)
  expect(min[1]).toBeCloseTo(-2.3, 2)
  expect(max[1]).toBeGreaterThan(2.7)
  expect(max[2]).toBeCloseTo(2.45, 2)
  expect(min[2]).toBeLessThan(-0.5)

  const elements = fp.string("usbmicro").circuitJson()
  const slots = elements.filter((el) => el.type === "pcb_plated_hole")
  expect(slots).toHaveLength(4)
  for (const slot of slots) {
    if (!("x" in slot)) continue
    const probe = jscadModeling.primitives.cuboid({
      size: [0.25, 0.25, 0.4],
      center: [slot.x, slot.y, -0.4],
    })
    const hits = base.geometries.some(({ geom }: { geom: unknown }) => {
      const inter = jscadModeling.booleans.intersect(geom as never, probe)
      return jscadModeling.measurements.measureVolume(inter) > 0
    })
    expect(hits).toBe(true)
  }

  const pads = elements.filter(
    (el) => el.type === "pcb_smtpad" && el.shape === "rect",
  )
  expect(pads).toHaveLength(7)
  for (const pad of pads) {
    const probe = jscadModeling.primitives.cuboid({
      size: [0.2, 0.2, 0.1],
      center: [pad.x, pad.y, 0.06],
    })
    const hits = base.geometries.some(({ geom }: { geom: unknown }) => {
      const inter = jscadModeling.booleans.intersect(geom as never, probe)
      return jscadModeling.measurements.measureVolume(inter) > 0
    })
    expect(hits).toBe(true)
  }
})
