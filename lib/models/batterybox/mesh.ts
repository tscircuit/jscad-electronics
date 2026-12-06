import jscad from "@jscad/modeling"
import {
  type BatteryBoxModelPropsInput,
  getBatteryBoxDimensions,
} from "@tscircuit/modelprinter"
import { geom3ToIndexedMesh } from "../../mechanical/geom3-to-indexed-mesh"

type Mesh = { positions: number[]; indices: number[] }

export interface BatteryBoxMeshPart {
  name: "housing" | "sliding lid"
  color: string
  mesh: Mesh
}

export interface BatteryBoxMesh extends Mesh {
  parts: BatteryBoxMeshPart[]
}

const { subtract, union } = jscad.booleans
const { cuboid, cylinder } = jscad.primitives
const { rotateY, translate } = jscad.transforms

/** Mounted two-cell AA compartment with parallel semicircular cradles, two end fixing tabs, and a sliding top cover; base bottom is Z=0. */
export function createBatteryBoxMesh(
  input: BatteryBoxModelPropsInput = {},
): BatteryBoxMesh {
  const d = getBatteryBoxDimensions(input)
  const segments = 48

  const compartmentOuter = cuboid({
    size: [d.compartmentWidth, d.depth, d.lidBottomZ],
    center: [0, 0, d.lidBottomZ / 2],
  })
  const baseWithTabs = cuboid({
    size: [d.width, d.depth, d.wallThickness],
    center: [0, 0, d.wallThickness / 2],
  })

  const cradleCutouts = d.cradles.map((cradle) => {
    const semiCylinder = translate(
      [0, cradle.y, cradle.z],
      rotateY(
        Math.PI / 2,
        cylinder({
          radius: d.cellRadius,
          height: d.cellLength,
          segments,
        }),
      ),
    )
    const upperBayHeight = d.lidBottomZ - cradle.z + d.wallThickness
    const upperSlot = cuboid({
      size: [d.cellLength, d.cellDiameter, upperBayHeight],
      center: [0, cradle.y, cradle.z + upperBayHeight / 2],
    })
    return union(semiCylinder, upperSlot)
  })

  const holeCutouts = d.mountingHoles.map((hole) =>
    cylinder({
      radius: hole.diameter / 2,
      height: d.wallThickness * 3,
      center: [hole.x, hole.y, d.wallThickness / 2],
      segments,
    }),
  )

  const housingGeom = subtract(
    union(compartmentOuter, baseWithTabs),
    ...cradleCutouts,
    ...holeCutouts,
  )

  const lidBlank = cuboid({
    size: [d.compartmentWidth, d.depth, d.wallThickness],
    center: [0, 0, d.lidBottomZ + d.wallThickness / 2],
  })
  const gripDepth = Math.min(d.wallThickness * 0.35, 0.8)
  const gripWidth = Math.min(d.compartmentWidth * 0.12, 6)
  const gripLength = d.depth * 0.5
  const gripCutout = cuboid({
    size: [gripWidth, gripLength, gripDepth * 2],
    center: [d.compartmentWidth * 0.32, 0, d.height],
  })
  const lidGeom = subtract(lidBlank, gripCutout)

  const housingRaw = geom3ToIndexedMesh(housingGeom)
  const lidRaw = geom3ToIndexedMesh(lidGeom)
  const housing: Mesh = {
    positions: Array.from(housingRaw.positions),
    indices: Array.from(housingRaw.indices),
  }
  const lid: Mesh = {
    positions: Array.from(lidRaw.positions),
    indices: Array.from(lidRaw.indices),
  }

  const parts: BatteryBoxMeshPart[] = [
    { name: "housing", color: "#2b3038", mesh: housing },
    { name: "sliding lid", color: "#434c59", mesh: lid },
  ]
  const offset = housing.positions.length / 3
  return {
    positions: [...housing.positions, ...lid.positions],
    indices: [...housing.indices, ...lid.indices.map((i) => i + offset)],
    parts,
  }
}
