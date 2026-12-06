import { expect, test } from "bun:test"
import * as jscad from "@jscad/modeling"
import type { PcbSmtPadPill, PcbSmtPadRotatedPill } from "circuit-json"
import { ExtrudedPads } from "../lib/ExtrudedPads"
import { FootprintPad } from "../lib/FootprintPad"
import { importVanilla } from "./fixtures/importVanilla.js"
import { getComponentModel } from "./helpers/component-model"

test("FootprintPad renders circular pad with explicit radius", () => {
  const pad: any = {
    shape: "circle",
    x: 1.5,
    y: -2.0,
    radius: 0.75,
  }

  const element: any = FootprintPad({ pad })
  expect(element).toBeDefined()
  const translate = element.props.children
  const cylinder = translate.props.children
  expect(cylinder.props.radius).toBe(0.75)
  expect(translate.props.offset).toEqual([1.5, -2.0, -0.005])
})

test("FootprintPad renders circular pad using 'r' property", () => {
  const pad: any = {
    shape: "circle",
    x: 0,
    y: 0,
    r: 0.4,
  }

  const element: any = FootprintPad({ pad })
  const translate = element.props.children
  const cylinder = translate.props.children
  expect(cylinder.props.radius).toBe(0.4)
})

test("FootprintPad falls back to default radius when neither radius nor r is provided", () => {
  const pad: any = {
    shape: "circle",
    x: 0,
    y: 0,
  }

  const element: any = FootprintPad({ pad })
  const translate = element.props.children
  const cylinder = translate.props.children
  expect(cylinder.props.radius).toBe(0.25)
})

test("FootprintPad renders horizontal, vertical, and rounded-rect pill pads", () => {
  const horizontal: PcbSmtPadPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-h",
    layer: "top",
    shape: "pill",
    x: 1.5,
    y: -2.0,
    width: 2.0,
    height: 1.0,
    radius: 0.5,
  }
  const hModel = getComponentModel(FootprintPad, { pad: horizontal })
  expect(hModel.geometries).toHaveLength(1)
  const hGeom = hModel.geometries[0]!.geom
  const [hMin, hMax] = jscad.measurements.measureBoundingBox(hGeom)
  expect(hMin[0]).toBeCloseTo(0.5, 4)
  expect(hMax[0]).toBeCloseTo(2.5, 4)
  expect(hMin[1]).toBeCloseTo(-2.5, 4)
  expect(hMax[1]).toBeCloseTo(-1.5, 4)
  expect(hMin[2]).toBeCloseTo(-0.01, 5)
  expect(hMax[2]).toBeCloseTo(0, 5)
  const expectedHorizontalVol = (1.0 * 1.0 + Math.PI * 0.5 * 0.5) * 0.01
  const hVol = jscad.measurements.measureVolume(hGeom)
  expect(hVol).toBeLessThan(2.0 * 1.0 * 0.01)
  expect(hVol).toBeCloseTo(expectedHorizontalVol, 3)

  const vertical: PcbSmtPadPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-v",
    layer: "top",
    shape: "pill",
    x: -1.0,
    y: 0.5,
    width: 0.8,
    height: 2.4,
    radius: 0.4,
  }
  const vGeom = getComponentModel(FootprintPad, { pad: vertical })
    .geometries[0]!.geom
  const [vMin, vMax] = jscad.measurements.measureBoundingBox(vGeom)
  expect(vMin[0]).toBeCloseTo(-1.4, 4)
  expect(vMax[0]).toBeCloseTo(-0.6, 4)
  expect(vMin[1]).toBeCloseTo(-0.7, 4)
  expect(vMax[1]).toBeCloseTo(1.7, 4)
  const expectedVerticalVol = (0.8 * 1.6 + Math.PI * 0.4 * 0.4) * 0.01
  const vVol = jscad.measurements.measureVolume(vGeom)
  expect(vVol).toBeLessThan(0.8 * 2.4 * 0.01)
  expect(vVol).toBeCloseTo(expectedVerticalVol, 3)

  const roundedRect: PcbSmtPadPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-rr",
    layer: "top",
    shape: "pill",
    x: 0,
    y: 0,
    width: 3.0,
    height: 2.0,
    radius: 0.4,
  }
  const rrGeom = getComponentModel(FootprintPad, { pad: roundedRect })
    .geometries[0]!.geom
  const [rrMin, rrMax] = jscad.measurements.measureBoundingBox(rrGeom)
  expect(rrMax[0] - rrMin[0]).toBeCloseTo(3.0, 4)
  expect(rrMax[1] - rrMin[1]).toBeCloseTo(2.0, 4)
  const expectedRoundedVol = (3.0 * 2.0 - (4 - Math.PI) * 0.4 * 0.4) * 0.01
  const rrVol = jscad.measurements.measureVolume(rrGeom)
  expect(rrVol).toBeLessThan(3.0 * 2.0 * 0.01)
  expect(rrVol).toBeCloseTo(expectedRoundedVol, 3)
})

test("FootprintPad handles pill radius edge cases (zero, circular, oversized)", () => {
  const zeroRadius: PcbSmtPadPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-zero",
    layer: "top",
    shape: "pill",
    x: 0,
    y: 0,
    width: 2.0,
    height: 1.0,
    radius: 0,
  }
  const zGeom = getComponentModel(FootprintPad, { pad: zeroRadius })
    .geometries[0]!.geom
  expect(jscad.measurements.measureVolume(zGeom)).toBeCloseTo(
    2.0 * 1.0 * 0.01,
    5,
  )

  const oversized: PcbSmtPadPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-over",
    layer: "top",
    shape: "pill",
    x: 0,
    y: 0,
    width: 1.0,
    height: 1.0,
    radius: 5.0,
  }
  const oGeom = getComponentModel(FootprintPad, { pad: oversized })
    .geometries[0]!.geom
  const [oMin, oMax] = jscad.measurements.measureBoundingBox(oGeom)
  expect(oMax[0] - oMin[0]).toBeCloseTo(1.0, 4)
  expect(oMax[1] - oMin[1]).toBeCloseTo(1.0, 4)
})

test("FootprintPad renders rotated_pill pads with ccw_rotation", () => {
  const rot90: PcbSmtPadRotatedPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-r90",
    layer: "top",
    shape: "rotated_pill",
    x: 2.0,
    y: -1.0,
    width: 2.4,
    height: 0.8,
    radius: 0.4,
    ccw_rotation: 90,
  }
  const g90 = getComponentModel(FootprintPad, { pad: rot90 }).geometries[0]!
    .geom
  const [min90, max90] = jscad.measurements.measureBoundingBox(g90)
  expect(min90[0]).toBeCloseTo(2.0 - 0.4, 4)
  expect(max90[0]).toBeCloseTo(2.0 + 0.4, 4)
  expect(min90[1]).toBeCloseTo(-1.0 - 1.2, 4)
  expect(max90[1]).toBeCloseTo(-1.0 + 1.2, 4)

  const rot45: PcbSmtPadRotatedPill = {
    type: "pcb_smtpad",
    pcb_smtpad_id: "pad-r45",
    layer: "top",
    shape: "rotated_pill",
    x: 0,
    y: 0,
    width: 2.0,
    height: 1.0,
    radius: 0.5,
    ccw_rotation: 45,
  }
  const g45 = getComponentModel(FootprintPad, { pad: rot45 }).geometries[0]!
    .geom
  const [min45, max45] = jscad.measurements.measureBoundingBox(g45)
  const expectedHalfExtent = 0.5 * Math.SQRT1_2 + 0.5
  expect(max45[0] - min45[0]).toBeCloseTo(expectedHalfExtent * 2, 3)
  expect(max45[1] - min45[1]).toBeCloseTo(expectedHalfExtent * 2, 3)
})

test("ExtrudedPads and vanilla adapter render pill-pad footprints without throwing", async () => {
  const reactPads = getComponentModel(ExtrudedPads, {
    footprint: "soic8_pillpads",
  })
  expect(reactPads.geometries).toHaveLength(8)

  const { getJscadModelForFootprintWithPads } = await importVanilla()
  const soicModel = getJscadModelForFootprintWithPads("soic8_pillpads", jscad)
  expect(soicModel.geometries.length).toBeGreaterThan(8)
  const qfnModel = getJscadModelForFootprintWithPads("qfn32_pillpads", jscad)
  expect(qfnModel.geometries.length).toBeGreaterThan(32)
  const singlePill = getJscadModelForFootprintWithPads(
    "smtpad_pill_w2_h1",
    jscad,
  )
  expect(singlePill.geometries).toHaveLength(1)
  const [min, max] = jscad.measurements.measureBoundingBox(
    singlePill.geometries[0]!.geom,
  )
  expect(max[0] - min[0]).toBeCloseTo(2.0, 4)
  expect(max[1] - min[1]).toBeCloseTo(1.0, 4)
})
