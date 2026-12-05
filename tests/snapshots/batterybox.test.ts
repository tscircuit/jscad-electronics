import { test } from "bun:test"
import { getBatteryBoxDimensions, mp } from "@tscircuit/modelprinter"
import { createBatteryBoxMesh } from "../../lib/models/batterybox"
import { expectPngSnapshot } from "../fixtures/expect-png-snapshot"
import { renderModelSnapshot } from "../fixtures/render-model-snapshot"

const batteryBoxString =
  "batterybox_w80mm_d45mm_h25mm_wall2mm_aaparallel2_cellod14.5mm_celll50.5mm_slidinglid_mounts2_hole3mm_hp68mm"

test("batterybox: standard labeled four-view visual snapshot", async () => {
  const definition = mp.string(batteryBoxString).json()
  if (definition.fn !== "batterybox") throw new Error("Wrong model family")
  const { fn, ...props } = definition
  const dims = getBatteryBoxDimensions(props)
  const { parts } = createBatteryBoxMesh(props)
  const housing = parts[0]!.mesh
  const lid = parts[1]!.mesh
  const target: [number, number, number] = [0, 0, dims.height / 2]
  const span = Math.max(...dims.size) * 1.35
  const eye = (x: number, y: number, z: number): [number, number, number] => [
    target[0] + x * span,
    target[1] + y * span,
    target[2] + z * span,
  ]

  await expectPngSnapshot(
    await renderModelSnapshot({
      mesh: housing,
      color: [0.22, 0.25, 0.3, 1],
      additionalMeshes: [
        {
          mesh: lid,
          color: [0.36, 0.41, 0.49, 1],
        },
      ],
      title: "MOUNTED TWO-CELL AA BATTERY BOX",
      modelString: batteryBoxString,
      footer:
        "POPPYGL / ISOMETRIC + TOP + FRONT + SIDE / NOMINAL mm / BASE Z=0 / TWO 3 mm FIXING HOLES",
      views: [
        {
          name: "ISOMETRIC",
          detail: "SLIDING TOP COVER / TWO END FIXING TABS",
          eye: eye(1.05, -1.25, 0.95),
          target,
          span,
        },
        {
          name: "TOP",
          detail: "80 x 45 mm ENVELOPE / 68 mm HOLE PITCH",
          eye: eye(0, 0, 2.2),
          target,
          span: Math.max(dims.width, dims.depth) * 1.35,
        },
        {
          name: "FRONT",
          detail: "25 mm OVERALL HEIGHT / 2 mm FIXING FLANGES",
          eye: eye(0, -2.2, 0),
          target,
          span,
        },
        {
          name: "SIDE",
          detail: "45 mm COMPARTMENT DEPTH / 23 mm BODY + 2 mm LID",
          eye: eye(2.2, 0, 0),
          target,
          span,
        },
      ],
    }),
    import.meta.path,
  )
}, 30000)
