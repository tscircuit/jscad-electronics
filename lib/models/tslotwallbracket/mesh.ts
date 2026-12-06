import jscad from "@jscad/modeling"
import {
  getTSlotWallBracketDimensions,
  type TSlotWallBracketModelPropsInput,
} from "@tscircuit/modelprinter"
import { geom3ToIndexedMesh } from "../../mechanical/geom3-to-indexed-mesh"

export interface TSlotWallBracketMesh {
  positions: number[]
  indices: number[]
}

const { subtract, union } = jscad.booleans
const { cuboid, cylinder } = jscad.primitives
const { rotateX, translate } = jscad.transforms

/** Z-offset wall bracket centered in X/Y with Z in [0..height], parallel outer fixing faces at Y=+-depth/2, and four horizontal through mounting holes. */
export function createTSlotWallBracketMesh(
  input: TSlotWallBracketModelPropsInput = {},
): TSlotWallBracketMesh {
  const d = getTSlotWallBracketDimensions(input)
  const segments = 64

  const lowerFlange = cuboid({
    size: [d.width, d.thickness, d.webTopZ],
    center: [0, d.rearFaceY + d.thickness / 2, d.webTopZ / 2],
  })
  const centralWeb = cuboid({
    size: [d.width, d.depth, d.thickness],
    center: [0, 0, (d.webBottomZ + d.webTopZ) / 2],
  })
  const upperFlangeHeight = d.height - d.webBottomZ
  const upperFlange = cuboid({
    size: [d.width, d.thickness, upperFlangeHeight],
    center: [
      0,
      d.frontFaceY - d.thickness / 2,
      d.webBottomZ + upperFlangeHeight / 2,
    ],
  })

  const holeCutouts = d.mountingHoles.map((hole) =>
    translate(
      [
        hole.center.x,
        hole.center.y + hole.direction.y * (d.thickness / 2),
        hole.center.z,
      ],
      rotateX(
        Math.PI / 2,
        cylinder({
          radius: hole.diameter / 2,
          height: d.thickness * 3,
          segments,
        }),
      ),
    ),
  )

  const solid = subtract(
    union(lowerFlange, centralWeb, upperFlange),
    ...holeCutouts,
  )
  const raw = geom3ToIndexedMesh(solid)
  return {
    positions: Array.from(raw.positions),
    indices: Array.from(raw.indices),
  }
}
