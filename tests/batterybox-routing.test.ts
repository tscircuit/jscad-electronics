import { expect, test } from "bun:test"
import jscad from "@jscad/modeling"
import { mp } from "@tscircuit/modelprinter"
import { ExtrudedPads } from "../lib/ExtrudedPads"
import { Footprinter3d } from "../lib/Footprinter3d"
import {
  BatteryBox,
  createBatteryBoxGeom,
  createBatteryBoxMesh,
} from "../lib/models/batterybox"
import { importVanilla } from "./fixtures/importVanilla.js"
import { getComponentModel } from "./helpers/component-model"

const batteryBoxString =
  "batterybox_w80mm_d45mm_h25mm_wall2mm_aaparallel2_cellod14.5mm_celll50.5mm_slidinglid_mounts2_hole3mm_hp68mm"

test("batterybox routes through React and built vanilla with two parts and no pads", async () => {
  const vanilla = await importVanilla()
  const definition = mp.string(batteryBoxString).json()
  if (definition.fn !== "batterybox") throw new Error("Wrong model family")
  const { fn, ...props } = definition
  const mesh = createBatteryBoxMesh(props)
  const geometry = createBatteryBoxGeom(props)

  expect(vanilla.createBatteryBoxMesh(props)).toEqual(mesh)
  expect(typeof vanilla.BatteryBox).toBe("function")
  expect(ExtrudedPads({ footprint: batteryBoxString })).toBeNull()

  for (const result of [
    getComponentModel(BatteryBox, props),
    getComponentModel(Footprinter3d, { footprint: batteryBoxString }),
    vanilla.getJscadModelForFootprintWithPads(batteryBoxString, jscad),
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

  const overridden = getComponentModel(BatteryBox, { color: "#123456" })
  for (const { geom } of overridden.geometries) {
    expect(geom.color).toEqual([18 / 255, 52 / 255, 86 / 255, 1])
  }

  expect(() =>
    getComponentModel(Footprinter3d, {
      footprint: "batterybox_hole0mm",
    }),
  ).toThrow()
})
