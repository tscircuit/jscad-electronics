import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { mp } from "@tscircuit/modelprinter"
import { ExtrudedPads } from "../lib/ExtrudedPads"
import { Footprinter3d } from "../lib/Footprinter3d"
import {
  AdhesiveMountElectricalComponentHeatsink,
  createAdhesiveMountElectricalComponentHeatsinkGeom,
  createAdhesiveMountElectricalComponentHeatsinkMesh,
} from "../lib/models/adhesivemountelectricalcomponentheatsink"
import { importVanilla } from "./fixtures/importVanilla.js"
import { getComponentModel } from "./helpers/component-model"

const heatsinkString =
  "adhesivemountelectricalcomponentheatsink_w20mm_l25mm_h12mm_base2mm_fin1mm_fins6"

test("adhesivemountelectricalcomponentheatsink routes through React and built vanilla with no copper pads", async () => {
  const vanilla = await importVanilla()
  const definition = mp.string(heatsinkString).json()
  if (definition.fn !== "adhesivemountelectricalcomponentheatsink") {
    throw new Error("Wrong model family")
  }
  const { fn, ...props } = definition
  const mesh = createAdhesiveMountElectricalComponentHeatsinkMesh(props)
  const geometry = createAdhesiveMountElectricalComponentHeatsinkGeom(props)
  const expectedVolume = jscad.measurements.measureVolume(geometry)

  expect(
    vanilla.createAdhesiveMountElectricalComponentHeatsinkMesh(props),
  ).toEqual(mesh)
  expect(typeof vanilla.AdhesiveMountElectricalComponentHeatsink).toBe(
    "function",
  )
  expect(ExtrudedPads({ footprint: heatsinkString })).toBeNull()

  for (const result of [
    getComponentModel(AdhesiveMountElectricalComponentHeatsink, props),
    getComponentModel(Footprinter3d, { footprint: heatsinkString }),
    vanilla.getJscadModelForFootprintWithPads(heatsinkString, jscad),
  ]) {
    expect(result.geometries).toHaveLength(1)
    const solid = result.geometries[0]!.geom as jscad.geometries.geom3.Geom3
    jscad.geometries.geom3.validate(solid)
    expect(jscad.measurements.measureBoundingBox(solid)).toEqual(
      jscad.measurements.measureBoundingBox(geometry),
    )
    expect(jscad.measurements.measureVolume(solid)).toBeCloseTo(
      expectedVolume,
      6,
    )
  }

  const overridden = getComponentModel(
    AdhesiveMountElectricalComponentHeatsink,
    { ...props, color: "#224466" },
  )
  expect(overridden.geometries[0]!.geom.color).toEqual([
    34 / 255,
    68 / 255,
    102 / 255,
    1,
  ])

  expect(() =>
    getComponentModel(Footprinter3d, {
      footprint: "adhesivemountelectricalcomponentheatsink_fins1",
    }),
  ).toThrow()
})
