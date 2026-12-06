import { test } from "bun:test"
import {
  getAdhesiveMountElectricalComponentHeatsinkDimensions,
  mp,
} from "@tscircuit/modelprinter"
import { createAdhesiveMountElectricalComponentHeatsinkMesh } from "../../lib/models/adhesivemountelectricalcomponentheatsink"
import { expectPngSnapshot } from "../fixtures/expect-png-snapshot"
import { renderModelSnapshot } from "../fixtures/render-model-snapshot"

const heatsinkString =
  "adhesivemountelectricalcomponentheatsink_w20mm_l25mm_h12mm_base2mm_fin1mm_fins6"

test("adhesivemountelectricalcomponentheatsink: standard labeled four-view visual snapshot", async () => {
  const definition = mp.string(heatsinkString).json()
  if (definition.fn !== "adhesivemountelectricalcomponentheatsink") {
    throw new Error("Wrong model family")
  }
  const { fn, ...props } = definition
  const dims = getAdhesiveMountElectricalComponentHeatsinkDimensions(props)
  const target: [number, number, number] = [0, 0, dims.height / 2]
  const span = Math.max(dims.width, dims.length, dims.height) * 1.55
  const eye = (x: number, y: number, z: number): [number, number, number] => [
    target[0] + x * span,
    target[1] + y * span,
    target[2] + z * span,
  ]

  await expectPngSnapshot(
    await renderModelSnapshot({
      mesh: createAdhesiveMountElectricalComponentHeatsinkMesh(props),
      title: "ADHESIVE-MOUNT COMPONENT HEATSINK",
      modelString: heatsinkString,
      color: [0.24, 0.28, 0.34, 1],
      metalness: 0.35,
      roughness: 0.45,
      footer:
        "POPPYGL / ISOMETRIC + TOP + FRONT + SIDE / NOMINAL mm / ADHESIVE BONDING BASE AT Z=0",
      views: [
        {
          name: "ISOMETRIC",
          detail: "6 LONGITUDINAL FINS / 2 mm FLAT BASE",
          eye: eye(1.1, -1.25, 1.05),
          target,
          span,
        },
        {
          name: "TOP",
          detail: "20 x 25 mm ENVELOPE / 3.8 mm FIN PITCH",
          eye: eye(0, 0, 2.2),
          target,
          span: Math.max(dims.width, dims.length) * 1.45,
        },
        {
          name: "FRONT",
          detail: "12 mm OVERALL HEIGHT / 2.8 mm FIN CHANNELS",
          eye: eye(0, -2.2, 0),
          target,
          span,
        },
        {
          name: "SIDE",
          detail: "25 mm EXTRUDED LENGTH / CONTINUOUS BASE",
          eye: eye(2.2, 0, 0),
          target,
          span,
        },
      ],
    }),
    import.meta.path,
  )
}, 30000)
