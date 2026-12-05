import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { mp } from "@tscircuit/modelprinter"
import { ExtrudedPads } from "../lib/ExtrudedPads"
import { Footprinter3d } from "../lib/Footprinter3d"
import {
  createTSlotWallBracketGeom,
  createTSlotWallBracketMesh,
  TSlotWallBracket,
} from "../lib/models/tslotwallbracket"
import { importVanilla } from "./fixtures/importVanilla.js"
import { getComponentModel } from "./helpers/component-model"

const bracketString =
  "tslotwallbracket_w40mm_d50mm_h80mm_t5mm_zoffset_holes4_hole6mm_hp(24mm,50mm)"

test("tslotwallbracket routes through React and built vanilla with no copper pads", async () => {
  const vanilla = await importVanilla()
  const definition = mp.string(bracketString).json()
  if (definition.fn !== "tslotwallbracket") throw new Error("Wrong family")
  const { fn, ...props } = definition
  const mesh = createTSlotWallBracketMesh(props)
  const geometry = createTSlotWallBracketGeom(props)
  const expectedVolume = jscad.measurements.measureVolume(geometry)

  expect(vanilla.createTSlotWallBracketMesh(props)).toEqual(mesh)
  expect(typeof vanilla.TSlotWallBracket).toBe("function")
  expect(ExtrudedPads({ footprint: bracketString })).toBeNull()

  for (const result of [
    getComponentModel(TSlotWallBracket, props),
    getComponentModel(Footprinter3d, { footprint: bracketString }),
    vanilla.getJscadModelForFootprintWithPads(bracketString, jscad),
  ]) {
    expect(result.geometries).toHaveLength(1)
    const solid = result.geometries[0]!.geom as jscad.geometries.geom3.Geom3
    jscad.geometries.geom3.validate(solid)
    expect(jscad.measurements.measureBoundingBox(solid)).toEqual(
      jscad.measurements.measureBoundingBox(geometry),
    )
    expect(jscad.measurements.measureVolume(solid)).toBeCloseTo(
      expectedVolume,
      5,
    )
  }

  const overridden = getComponentModel(TSlotWallBracket, { color: "#335577" })
  expect(overridden.geometries[0]!.geom.color).toEqual([
    51 / 255,
    85 / 255,
    119 / 255,
    1,
  ])

  expect(() =>
    getComponentModel(Footprinter3d, {
      footprint: "tslotwallbracket_hole0mm",
    }),
  ).toThrow()
})
