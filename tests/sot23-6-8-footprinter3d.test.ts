import { expect, test } from "bun:test"
import * as jscad from "@jscad/modeling"
import { fp } from "@tscircuit/footprinter"
import { Footprinter3d } from "../lib/Footprinter3d"
import { getComponentModel } from "./helpers/component-model"

test("Footprinter3d renders 3D body and leads for sot23_6 and sot23_8", () => {
  const cases = [
    { footprint: "sot23_6", expectedWidth: 1.6, expectedLength: 2.9 },
    { footprint: "sot23_8", expectedWidth: 1.6, expectedLength: 3.85 },
    { footprint: "sot23_6_w2mm", expectedWidth: 2, expectedLength: 2.9 },
  ]

  for (const { footprint, expectedWidth, expectedLength } of cases) {
    const pads = fp
      .string(footprint)
      .circuitJson()
      .filter((element) => element.type === "pcb_smtpad")

    const solids = getComponentModel(Footprinter3d, {
      footprint,
    }).geometries.map((geometry) => geometry.geom)

    // 1 moulded body + 1 gull-wing lead per pad
    expect(solids.length).toBe(1 + pads.length)

    const [body, ...leads] = solids
    expect(Math.abs(jscad.measurements.measureVolume(body!))).toBeGreaterThan(0)

    const bodyBounds = jscad.measurements.measureBoundingBox(body!)
    expect(bodyBounds[0][2]).toBeGreaterThanOrEqual(0)
    expect(bodyBounds[1][0] - bodyBounds[0][0]).toBeCloseTo(expectedWidth, 3)
    expect(bodyBounds[1][1] - bodyBounds[0][1]).toBeCloseTo(expectedLength, 3)
    expect(bodyBounds[1][2] - bodyBounds[0][2]).toBeCloseTo(1.3, 1)

    const leadBoundsList = leads.map((lead) =>
      jscad.measurements.measureBoundingBox(lead),
    )

    for (let i = 0; i < leads.length; i++) {
      const leadBounds = leadBoundsList[i]!
      expect(
        Math.abs(jscad.measurements.measureVolume(leads[i]!)),
      ).toBeGreaterThan(0)
      expect(leadBounds[0][2]).toBeCloseTo(0, 5)
      // Every lead must extend into the moulded body along X, Y, and Z.
      expect(leadBounds[1][0]).toBeGreaterThan(bodyBounds[0][0])
      expect(leadBounds[0][0]).toBeLessThan(bodyBounds[1][0])
      expect(leadBounds[0][1]).toBeGreaterThanOrEqual(bodyBounds[0][1])
      expect(leadBounds[1][1]).toBeLessThanOrEqual(bodyBounds[1][1])
      expect(leadBounds[1][2]).toBeGreaterThan(bodyBounds[0][2])

      // Leads must remain separated from one another.
      for (let j = i + 1; j < leadBoundsList.length; j++) {
        const other = leadBoundsList[j]!
        const separated =
          leadBounds[1][0] <= other[0][0] ||
          other[1][0] <= leadBounds[0][0] ||
          leadBounds[1][1] <= other[0][1] ||
          other[1][1] <= leadBounds[0][1]
        expect(separated).toBe(true)
      }
    }
  }
})
