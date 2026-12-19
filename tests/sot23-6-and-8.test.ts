import { expect, test } from "bun:test"
import * as jscadModeling from "@jscad/modeling"
import { fp } from "@tscircuit/footprinter"
import { importVanilla } from "./fixtures/importVanilla.js"

const getBodyAndLeads = (geometries: Array<{ geom: unknown }>) => {
  const geoms = geometries.map(({ geom }) => geom as never)
  let body = geoms[0]!
  let largestVolume = -1
  for (const geom of geoms) {
    const volume = jscadModeling.measurements.measureVolume(geom)
    if (volume > largestVolume) {
      largestVolume = volume
      body = geom
    }
  }
  return {
    body,
    leads: geoms.filter((geom) => geom !== body),
  }
}

test("sot23_6 and SOT-23-6 aliases render a 6-lead SOT-23 body matching KiCad outline", async () => {
  const { getJscadModelForFootprint } = await importVanilla()

  for (const footprint of ["sot23_6", "SOT-23-6", "sot23-6"]) {
    const { geometries } = getJscadModelForFootprint(footprint, jscadModeling)
    expect(geometries).toHaveLength(7)

    const { body, leads } = getBodyAndLeads(geometries)
    expect(leads).toHaveLength(6)

    const [bodyMin, bodyMax] =
      jscadModeling.measurements.measureBoundingBox(body)
    expect(bodyMax[0]! - bodyMin[0]!).toBeCloseTo(1.6, 2)
    expect(bodyMax[1]! - bodyMin[1]!).toBeCloseTo(2.9, 2)
    expect(bodyMax[2]! - bodyMin[2]!).toBeCloseTo(1.3, 1)
    expect(bodyMin[2]!).toBeGreaterThan(0)

    const pads = fp
      .string(footprint)
      .circuitJson()
      .filter((elm) => elm.type === "pcb_smtpad")
    expect(pads).toHaveLength(6)

    for (const lead of leads) {
      const [leadMin, leadMax] =
        jscadModeling.measurements.measureBoundingBox(lead)
      expect(leadMin[2]!).toBeCloseTo(0, 3)
      // Every lead intersects the body with zero daylight gap
      expect(
        jscadModeling.measurements.measureVolume(
          jscadModeling.booleans.intersect(body, lead),
        ),
      ).toBeGreaterThan(0)
      // Every lead sits within the body's Y span
      expect(leadMin[1]!).toBeGreaterThanOrEqual(bodyMin[1]! - 0.01)
      expect(leadMax[1]!).toBeLessThanOrEqual(bodyMax[1]! + 0.01)
      // Lead center Y matches one of the footprint pads
      const leadCenterY = (leadMin[1]! + leadMax[1]!) / 2
      expect(
        pads.some((pad) => "y" in pad && Math.abs(pad.y - leadCenterY) < 0.02),
      ).toBe(true)
    }
  }
})

test("sot23_8 renders an 8-lead SOT-23 body for both JEDEC 0.65mm and default 0.95mm pitch", async () => {
  const { getJscadModelForFootprint } = await importVanilla()

  // Standard JEDEC SOT-23-8 (0.65 mm pitch) fits within the 1.60 x 2.90 mm body
  {
    const { geometries } = getJscadModelForFootprint(
      "sot23_8_w1.6_p0.65",
      jscadModeling,
    )
    expect(geometries).toHaveLength(9)
    const { body, leads } = getBodyAndLeads(geometries)
    expect(leads).toHaveLength(8)

    const [bodyMin, bodyMax] =
      jscadModeling.measurements.measureBoundingBox(body)
    expect(bodyMax[0]! - bodyMin[0]!).toBeCloseTo(1.6, 2)
    expect(bodyMax[1]! - bodyMin[1]!).toBeCloseTo(2.9, 2)
    expect(bodyMax[2]! - bodyMin[2]!).toBeCloseTo(1.3, 1)
    expect(bodyMin[2]!).toBeGreaterThan(0)

    for (const lead of leads) {
      const [leadMin, leadMax] =
        jscadModeling.measurements.measureBoundingBox(lead)
      expect(leadMin[2]!).toBeCloseTo(0, 3)
      expect(
        jscadModeling.measurements.measureVolume(
          jscadModeling.booleans.intersect(body, lead),
        ),
      ).toBeGreaterThan(0)
      expect(leadMin[1]!).toBeGreaterThanOrEqual(bodyMin[1]! - 0.01)
      expect(leadMax[1]!).toBeLessThanOrEqual(bodyMax[1]! + 0.01)
    }
  }

  // Footprinter's default sot23_8 uses 0.95 mm pitch; body extends so outer leads stay embedded
  for (const footprint of ["sot23_8", "SOT-23-8"]) {
    const { geometries } = getJscadModelForFootprint(footprint, jscadModeling)
    expect(geometries).toHaveLength(9)
    const { body, leads } = getBodyAndLeads(geometries)
    expect(leads).toHaveLength(8)

    const [bodyMin, bodyMax] =
      jscadModeling.measurements.measureBoundingBox(body)
    expect(bodyMax[0]! - bodyMin[0]!).toBeCloseTo(1.6, 2)
    expect(bodyMax[1]! - bodyMin[1]!).toBeGreaterThanOrEqual(3.7)
    expect(bodyMax[2]! - bodyMin[2]!).toBeCloseTo(1.3, 1)
    expect(bodyMin[2]!).toBeGreaterThan(0)

    for (const lead of leads) {
      const [leadMin, leadMax] =
        jscadModeling.measurements.measureBoundingBox(lead)
      expect(leadMin[2]!).toBeCloseTo(0, 3)
      expect(
        jscadModeling.measurements.measureVolume(
          jscadModeling.booleans.intersect(body, lead),
        ),
      ).toBeGreaterThan(0)
      expect(leadMin[1]!).toBeGreaterThanOrEqual(bodyMin[1]! - 0.01)
      expect(leadMax[1]!).toBeLessThanOrEqual(bodyMax[1]! + 0.01)
    }
  }
})

test("sot23_6 honors explicit custom body width", async () => {
  const { getJscadModelForFootprint } = await importVanilla()

  const { geometries } = getJscadModelForFootprint(
    "sot23_6_w2.0_p0.95",
    jscadModeling,
  )
  expect(geometries).toHaveLength(7)
  const { body, leads } = getBodyAndLeads(geometries)
  const [bodyMin, bodyMax] = jscadModeling.measurements.measureBoundingBox(body)
  expect(bodyMax[0]! - bodyMin[0]!).toBeCloseTo(2.0, 2)
  for (const lead of leads) {
    expect(
      jscadModeling.measurements.measureVolume(
        jscadModeling.booleans.intersect(body, lead),
      ),
    ).toBeGreaterThan(0)
  }
})
