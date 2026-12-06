import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { mp } from "@tscircuit/modelprinter"
import { ExtrudedPads } from "../lib/ExtrudedPads"
import { Footprinter3d } from "../lib/Footprinter3d"
import {
  createTaperedRollerBearingGeom,
  createTaperedRollerBearingMesh,
  TaperedRollerBearing,
} from "../lib/models/taperedrollerbearing"
import { importVanilla } from "./fixtures/importVanilla.js"
import { getComponentModel } from "./helpers/component-model"

const bearingString =
  "taperedrollerbearing_id25mm_od52mm_w16mm_rows1_contactangle15deg_separable"

test("taperedrollerbearing routes through React and built vanilla with two parts and no pads", async () => {
  const vanilla = await importVanilla()
  const definition = mp.string(bearingString).json()
  if (definition.fn !== "taperedrollerbearing") {
    throw new Error("Wrong model family")
  }
  const { fn, ...props } = definition
  const mesh = createTaperedRollerBearingMesh(props)
  const geometry = createTaperedRollerBearingGeom(props)

  expect(vanilla.createTaperedRollerBearingMesh(props)).toEqual(mesh)
  expect(typeof vanilla.TaperedRollerBearing).toBe("function")
  expect(ExtrudedPads({ footprint: bearingString })).toBeNull()

  for (const result of [
    getComponentModel(TaperedRollerBearing, props),
    getComponentModel(Footprinter3d, { footprint: bearingString }),
    vanilla.getJscadModelForFootprintWithPads(bearingString, jscad),
  ]) {
    expect(result.geometries).toHaveLength(2)
    const solids: jscad.geometries.geom3.Geom3[] = result.geometries.map(
      (item: { geom: unknown }) => item.geom as jscad.geometries.geom3.Geom3,
    )
    for (const solid of solids) jscad.geometries.geom3.validate(solid)
    expect(jscad.measurements.measureAggregateBoundingBox(...solids)).toEqual(
      jscad.measurements.measureBoundingBox(geometry),
    )
    expect(
      solids.reduce(
        (sum, solid) => sum + jscad.measurements.measureVolume(solid),
        0,
      ),
    ).toBeCloseTo(jscad.measurements.measureVolume(geometry), 5)
  }

  const overridden = getComponentModel(TaperedRollerBearing, {
    color: "#334455",
  })
  for (const { geom } of overridden.geometries) {
    expect(geom.color).toEqual([51 / 255, 68 / 255, 85 / 255, 1])
  }

  expect(() =>
    getComponentModel(Footprinter3d, {
      footprint: "taperedrollerbearing_id0mm",
    }),
  ).toThrow()
})
