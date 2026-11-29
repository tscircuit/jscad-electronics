import { expect, test } from "bun:test"
import * as jscad from "@jscad/modeling"
import { fp } from "@tscircuit/footprinter"
import type { PcbSmtPad } from "circuit-json"
import { renderToJscadModel } from "jscad-fiber"
import { FootprintPad } from "../lib/FootprintPad"

test("FootprintPad renders pill and rotated_pill SMT pads with accurate 3D bounds", () => {
  const footprinterPad = fp
    .string("smtpad_pill_w3mm_h1mm")
    .circuitJson()
    .find((element): element is PcbSmtPad => element.type === "pcb_smtpad")
  if (!footprinterPad || footprinterPad.shape !== "pill") {
    throw new Error("Expected pill pad from footprinter")
  }

  const pillModel = renderToJscadModel(
    <FootprintPad pad={footprinterPad} isPin1 />,
    jscad,
  )
  const [pillMin, pillMax] = jscad.measurements.measureAggregateBoundingBox(
    ...pillModel.geometries,
  )
  const pillVolume = jscad.measurements.measureAggregateVolume(
    ...pillModel.geometries,
  )
  expect(pillMin[0]).toBeCloseTo(-1.5, 6)
  expect(pillMin[1]).toBeCloseTo(-0.5, 6)
  expect(pillMin[2]).toBeCloseTo(-0.01, 6)
  expect(pillMax[0]).toBeCloseTo(1.5, 6)
  expect(pillMax[1]).toBeCloseTo(0.5, 6)
  expect(pillMax[2]).toBeCloseTo(0, 6)
  expect(pillVolume).toBeGreaterThan(0.025)
  expect(pillVolume).toBeLessThan(0.03)

  const rotatedPillPad: PcbSmtPad = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "rot_pill_pad",
    shape: "rotated_pill",
    x: 2,
    y: -1,
    width: 3,
    height: 1,
    radius: 0.5,
    ccw_rotation: 90,
    layer: "top",
  }
  const rotatedModel = renderToJscadModel(
    <FootprintPad pad={rotatedPillPad} />,
    jscad,
  )
  const [rotMin, rotMax] = jscad.measurements.measureAggregateBoundingBox(
    ...rotatedModel.geometries,
  )
  expect(rotMin[0]).toBeCloseTo(1.5, 6)
  expect(rotMin[1]).toBeCloseTo(-2.5, 6)
  expect(rotMin[2]).toBeCloseTo(-0.01, 6)
  expect(rotMax[0]).toBeCloseTo(2.5, 6)
  expect(rotMax[1]).toBeCloseTo(0.5, 6)
  expect(rotMax[2]).toBeCloseTo(0, 6)
})
