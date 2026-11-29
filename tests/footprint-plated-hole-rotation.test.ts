import { expect, test } from "bun:test"
import * as jscad from "@jscad/modeling"
import { fp } from "@tscircuit/footprinter"
import type { PcbPlatedHole } from "circuit-json"
import { FootprintPlatedHole } from "../lib/FootprintPlatedHole"
import { UsbCMidmount } from "../lib/UsbCMidmount"
import { getComponentModel } from "./helpers/component-model"

test("quarter-turned pill plated holes rotate with the footprint and clear UsbCMidmount tabs", () => {
  const footprint = "usbcmidmount16_pin1location(topside,right)"
  const bodyGeometries = getComponentModel(UsbCMidmount, {
    footprint,
  }).geometries
  const mountingTabs = bodyGeometries.slice(-4)
  const platedHoles = fp
    .string(footprint)
    .circuitJson()
    .filter((element) => element.type === "pcb_plated_hole")

  expect(platedHoles).toHaveLength(4)
  for (const [index, hole] of platedHoles.entries()) {
    if (hole.shape !== "pill") throw new Error("Expected pill plated hole")
    const [ring] = getComponentModel(FootprintPlatedHole, { hole }).geometries
    const tab = mountingTabs[index]
    if (!ring || !tab) throw new Error("Expected rendered ring and tab")
    const [min, max] = jscad.measurements.measureBoundingBox(ring.geom)
    expect(max[0] - min[0]).toBeCloseTo(hole.outer_height, 5)
    expect(max[1] - min[1]).toBeCloseTo(hole.outer_width, 5)
    expect(
      jscad.measurements.measureVolume(
        jscad.booleans.intersect(ring.geom, tab.geom),
      ),
    ).toBeCloseTo(0, 6)
  }
})

test("circular_hole_with_rect_pad honors rect_ccw_rotation and drill offsets", () => {
  const hole: PcbPlatedHole = {
    type: "pcb_plated_hole",
    pcb_plated_hole_id: "ph_offset",
    shape: "circular_hole_with_rect_pad",
    hole_shape: "circle",
    pad_shape: "rect",
    x: 2,
    y: -1,
    rect_pad_width: 1.4,
    rect_pad_height: 2.6,
    rect_ccw_rotation: 90,
    hole_diameter: 0.8,
    hole_offset_x: 0.4,
    hole_offset_y: -0.15,
    layers: ["top", "bottom"],
  }

  const [ring] = getComponentModel(FootprintPlatedHole, { hole }).geometries
  if (!ring) throw new Error("Expected rendered plated hole")
  const [min, max] = jscad.measurements.measureBoundingBox(ring.geom)
  expect(max[0] - min[0]).toBeCloseTo(2.6, 5)
  expect(max[1] - min[1]).toBeCloseTo(1.4, 5)

  const drillProbe = jscad.primitives.cylinder({
    radius: 0.35,
    height: 0.02,
    center: [2.4, -1.15, 0],
  })
  expect(
    jscad.measurements.measureVolume(
      jscad.booleans.intersect(ring.geom, drillProbe),
    ),
  ).toBeCloseTo(0, 6)
})
