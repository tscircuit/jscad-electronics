import {
  perforatedSheetModelPropsSchema,
  type PerforatedSheetModelPropsInput,
  type PerforatedSheetModelProps,
} from "@tscircuit/modelprinter"
import {
  circularProfile,
  extrudePlanarProfile,
} from "../../mechanical/extrude-planar-profile"
import { indexedMeshToGeom3 } from "../../mechanical/indexedMeshToGeom3"

const HOLE_SEGMENTS = 48

function perforatedSheetProfile(p: PerforatedSheetModelProps) {
  const holes: [number, number][][] = []
  const rows = Math.floor((p.width - 2 * p.edgeY) / p.pitchY + 1 + 1e-10)
  const cols = Math.floor((p.length - 2 * p.edgeX) / p.pitchX + 1 + 1e-10)
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const x = p.edgeX + col * p.pitchX + (row % 2 ? p.stagger : 0)
      if (x > p.length - p.edgeX + 1e-10) continue
      holes.push(
        circularProfile(
          x - p.length / 2,
          p.edgeY + row * p.pitchY - p.width / 2,
          p.holeDiameter / 2,
          HOLE_SEGMENTS,
        ),
      )
    }
  return { holes }
}

/** Flat XY panel, bottom Z=0. Hole centers begin edgeX/edgeY from the negative edges, continue on stated pitches while respecting both opposite margins. Odd rows shift +stagger; incomplete edge holes are omitted. At most 2500 holes. */
export function createPerforatedSheetGeom(
  input: PerforatedSheetModelPropsInput,
) {
  return indexedMeshToGeom3(createPerforatedSheetMesh(input))
}

export function createPerforatedSheetMesh(
  input: PerforatedSheetModelPropsInput,
) {
  const p = perforatedSheetModelPropsSchema.parse(input)
  const { holes } = perforatedSheetProfile(p)
  return extrudePlanarProfile({
    outer: [
      [-p.length / 2, -p.width / 2],
      [p.length / 2, -p.width / 2],
      [p.length / 2, p.width / 2],
      [-p.length / 2, p.width / 2],
    ],
    holes,
    start: 0,
    end: p.thickness,
    project: (u, v, depth) => [u, v, depth],
  })
}
