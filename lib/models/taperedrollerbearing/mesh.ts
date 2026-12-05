import jscad from "@jscad/modeling"
import {
  getTaperedRollerBearingDimensions,
  type TaperedRollerBearingModelPropsInput,
} from "@tscircuit/modelprinter"
import { geom3ToIndexedMesh } from "../../mechanical/geom3-to-indexed-mesh"

type Mesh = { positions: number[]; indices: number[] }

export interface TaperedRollerBearingMeshPart {
  name: "cone assembly" | "outer cup"
  color: string
  mesh: Mesh
}

export interface TaperedRollerBearingMesh extends Mesh {
  parts: TaperedRollerBearingMeshPart[]
}

const { subtract, union } = jscad.booleans
const { cylinder, cylinderElliptic } = jscad.primitives
const { rotateY, rotateZ, translate } = jscad.transforms

/** Single-row separable tapered-roller bearing from Z=0 to Z=width with inner cone + inclined rollers and separable outer cup. */
export function createTaperedRollerBearingMesh(
  input: TaperedRollerBearingModelPropsInput = {},
): TaperedRollerBearingMesh {
  const d = getTaperedRollerBearingDimensions(input)
  const segments = 64
  const rollerSegments = 28

  const taperDelta = d.width * 0.35 * Math.tan(d.contactAngleRadians)
  const rCone0 = d.innerRadius + d.radialSection * 0.22
  const rCone1 = rCone0 + taperDelta
  const rCup1 = d.outerRadius - d.radialSection * 0.22
  const rCup0 = rCup1 - taperDelta
  const gap = rCup0 - rCone0

  // Inner cone ring (Z in [0..width])
  const coneOuter = cylinderElliptic({
    height: d.width,
    center: [0, 0, d.width / 2],
    startRadius: [rCone0, rCone0],
    endRadius: [rCone1, rCone1],
    segments,
  })
  const boreCut = cylinder({
    radius: d.innerRadius,
    height: d.width * 3,
    center: [0, 0, d.width / 2],
    segments,
  })
  const coneRing = subtract(coneOuter, boreCut)

  // Inclined tapered rollers distributed around mid-raceway pitch circle
  const rMidCenter = (rCone0 + rCone1 + rCup0 + rCup1) / 4
  const tilt = Math.atan2(taperDelta, d.width)
  const rollerRadiusLow = gap * 0.33
  const rollerRadiusHigh = gap * 0.36
  const rollerLength = d.width * 0.68

  const rollers = Array.from({ length: d.rollerCount }, (_, i) => {
    const theta = (i * 2 * Math.PI) / d.rollerCount
    const localRoller = cylinderElliptic({
      height: rollerLength,
      center: [0, 0, 0],
      startRadius: [rollerRadiusLow, rollerRadiusLow],
      endRadius: [rollerRadiusHigh, rollerRadiusHigh],
      segments: rollerSegments,
    })
    return rotateZ(
      theta,
      translate([rMidCenter, 0, d.width / 2], rotateY(tilt, localRoller)),
    )
  })

  // Separable outer cup ring (Z in [0..width])
  const cupOuter = cylinder({
    radius: d.outerRadius,
    height: d.width,
    center: [0, 0, d.width / 2],
    segments,
  })
  const eps = d.width * 0.02
  const sl = taperDelta / d.width
  const cupInnerCut = cylinderElliptic({
    height: d.width + 2 * eps,
    center: [0, 0, d.width / 2],
    startRadius: [rCup0 - sl * eps, rCup0 - sl * eps],
    endRadius: [rCup1 + sl * eps, rCup1 + sl * eps],
    segments,
  })
  const cupRing = subtract(cupOuter, cupInnerCut)

  const coneAssemblyGeom = union(coneRing, ...rollers)
  const coneRaw = geom3ToIndexedMesh(coneAssemblyGeom)
  const cupRaw = geom3ToIndexedMesh(cupRing)

  const coneMesh: Mesh = {
    positions: Array.from(coneRaw.positions),
    indices: Array.from(coneRaw.indices),
  }
  const cupMesh: Mesh = {
    positions: Array.from(cupRaw.positions),
    indices: Array.from(cupRaw.indices),
  }

  const parts: TaperedRollerBearingMeshPart[] = [
    { name: "cone assembly", color: "#c5ccd6", mesh: coneMesh },
    { name: "outer cup", color: "#8c95a2", mesh: cupMesh },
  ]
  const offset = coneMesh.positions.length / 3
  return {
    positions: [...coneMesh.positions, ...cupMesh.positions],
    indices: [...coneMesh.indices, ...cupMesh.indices.map((i) => i + offset)],
    parts,
  }
}
