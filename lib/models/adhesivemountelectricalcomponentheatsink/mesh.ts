import {
  type AdhesiveMountElectricalComponentHeatsinkModelPropsInput,
  adhesiveMountElectricalComponentHeatsinkModelPropsSchema,
  getAdhesiveMountElectricalComponentHeatsinkDimensions,
} from "@tscircuit/modelprinter"
import {
  extrudePlanarProfile,
  type ProfilePoint,
} from "../../mechanical/extrude-planar-profile"

export interface AdhesiveMountElectricalComponentHeatsinkMesh {
  positions: number[]
  indices: number[]
}

/** Extruded flat-base finned heatsink body centered in X/Y with adhesive bonding face at Z=0 and longitudinal channels running along Y. */
export function createAdhesiveMountElectricalComponentHeatsinkMesh(
  input: AdhesiveMountElectricalComponentHeatsinkModelPropsInput = {},
): AdhesiveMountElectricalComponentHeatsinkMesh {
  const p =
    adhesiveMountElectricalComponentHeatsinkModelPropsSchema.parse(input)
  const dims = getAdhesiveMountElectricalComponentHeatsinkDimensions(p)
  const halfW = p.width / 2
  const halfL = p.length / 2
  const outline: ProfilePoint[] = [
    [-halfW, 0],
    [halfW, 0],
  ]

  for (let i = p.finCount - 1; i >= 0; i--) {
    const finLeft = i === 0 ? -halfW : -halfW + i * dims.finPitch
    const finRight = i === p.finCount - 1 ? halfW : finLeft + p.finThickness
    outline.push([finRight, p.height], [finLeft, p.height])
    if (i > 0) {
      const prevFinRight =
        (i - 1 === 0 ? -halfW : -halfW + (i - 1) * dims.finPitch) +
        p.finThickness
      outline.push([finLeft, p.baseThickness], [prevFinRight, p.baseThickness])
    }
  }

  return extrudePlanarProfile({
    outer: outline,
    start: -halfL,
    end: halfL,
    project: (x, z, y) => [x, y, z],
    reverse: true,
  })
}
