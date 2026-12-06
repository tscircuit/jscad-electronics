import { test } from "bun:test"
import { getTaperedRollerBearingDimensions, mp } from "@tscircuit/modelprinter"
import { createTaperedRollerBearingMesh } from "../../lib/models/taperedrollerbearing"
import { expectPngSnapshot } from "../fixtures/expect-png-snapshot"
import { renderModelSnapshot } from "../fixtures/render-model-snapshot"

const bearingString =
  "taperedrollerbearing_id25mm_od52mm_w16mm_rows1_contactangle15deg_separable"

test("taperedrollerbearing: standard labeled four-view visual snapshot", async () => {
  const definition = mp.string(bearingString).json()
  if (definition.fn !== "taperedrollerbearing") {
    throw new Error("Wrong model family")
  }
  const { fn, ...props } = definition
  const dims = getTaperedRollerBearingDimensions(props)
  const { parts } = createTaperedRollerBearingMesh(props)
  const cone = parts[0]!.mesh
  const cup = parts[1]!.mesh
  const target: [number, number, number] = [0, 0, dims.width / 2]
  const span = dims.outerDiameter * 1.45
  const eye = (x: number, y: number, z: number): [number, number, number] => [
    target[0] + x * span,
    target[1] + y * span,
    target[2] + z * span,
  ]

  await expectPngSnapshot(
    await renderModelSnapshot({
      mesh: cone,
      color: [0.76, 0.8, 0.85, 1],
      metalness: 0.45,
      roughness: 0.35,
      additionalMeshes: [
        {
          mesh: cup,
          color: [0.5, 0.55, 0.62, 1],
        },
      ],
      title: "SEPARABLE TAPERED-ROLLER BEARING",
      modelString: bearingString,
      footer:
        "POPPYGL / ISOMETRIC + TOP + FRONT + SIDE / NOMINAL mm / 15 DEG TAPER / Z IN [0..16]",
      views: [
        {
          name: "ISOMETRIC",
          detail: "25 mm BORE / INCLINED ROLLERS + OUTER CUP",
          eye: eye(1.1, -1.2, 1.05),
          target,
          span,
        },
        {
          name: "TOP",
          detail: "52 mm OD / SEPARABLE CONE AND CUP RINGS",
          eye: eye(0, 0, 2.2),
          target,
          span,
        },
        {
          name: "FRONT",
          detail: "16 mm AXIAL WIDTH / BACK FACE AT Z=0",
          eye: eye(0, -2.2, 0),
          target,
          span,
        },
        {
          name: "SIDE",
          detail: "SINGLE-ROW TAPERED RACEWAY ENVELOPE",
          eye: eye(2.2, 0, 0),
          target,
          span,
        },
      ],
    }),
    import.meta.path,
  )
}, 30000)
