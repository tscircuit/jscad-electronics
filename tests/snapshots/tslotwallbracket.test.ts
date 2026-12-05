import { test } from "bun:test"
import { getTSlotWallBracketDimensions, mp } from "@tscircuit/modelprinter"
import { createTSlotWallBracketMesh } from "../../lib/models/tslotwallbracket"
import { expectPngSnapshot } from "../fixtures/expect-png-snapshot"
import { renderModelSnapshot } from "../fixtures/render-model-snapshot"

const bracketString =
  "tslotwallbracket_w40mm_d50mm_h80mm_t5mm_zoffset_holes4_hole6mm_hp(24mm,50mm)"

test("tslotwallbracket: standard labeled four-view visual snapshot", async () => {
  const definition = mp.string(bracketString).json()
  if (definition.fn !== "tslotwallbracket") throw new Error("Wrong family")
  const { fn, ...props } = definition
  const dims = getTSlotWallBracketDimensions(props)
  const target: [number, number, number] = [0, 0, dims.height / 2]
  const span = Math.max(...dims.size) * 1.4
  const eye = (x: number, y: number, z: number): [number, number, number] => [
    target[0] + x * span,
    target[1] + y * span,
    target[2] + z * span,
  ]

  await expectPngSnapshot(
    await renderModelSnapshot({
      mesh: createTSlotWallBracketMesh(props),
      title: "T-SLOT Z-OFFSET WALL BRACKET",
      modelString: bracketString,
      color: [0.55, 0.6, 0.66, 1],
      metalness: 0.4,
      roughness: 0.45,
      footer:
        "POPPYGL / ISOMETRIC + TOP + FRONT + SIDE / NOMINAL mm / 50 mm STANDOFF / FOUR 6 mm HOLES",
      views: [
        {
          name: "ISOMETRIC",
          detail: "50 mm Z-STANDOFF / PARALLEL FIXING FACES",
          eye: eye(1.15, -1.25, 0.95),
          target,
          span,
        },
        {
          name: "TOP",
          detail: "40 x 50 mm ENVELOPE / 5 mm FLANGES",
          eye: eye(0, 0, 2.2),
          target,
          span: Math.max(dims.width, dims.depth) * 1.55,
        },
        {
          name: "FRONT",
          detail: "80 mm HEIGHT / 24 x 50 mm FOUR-HOLE PITCH",
          eye: eye(0, -2.2, 0),
          target,
          span,
        },
        {
          name: "SIDE",
          detail: "Z-OFFSET PROFILE / 5 mm PLATE THICKNESS",
          eye: eye(2.2, 0, 0),
          target,
          span,
        },
      ],
    }),
    import.meta.path,
  )
}, 30000)
