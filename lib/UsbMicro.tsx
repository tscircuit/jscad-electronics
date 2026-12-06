import { fp } from "@tscircuit/footprinter"
import {
  Colorize,
  Cuboid,
  Hull,
  Rotate,
  Subtract,
  Translate,
} from "jscad-fiber"
import { componentMaterials } from "./materials"

const BeveledShellSolid = ({
  topWidth,
  bottomWidth,
  height,
  depth,
}: {
  topWidth: number
  bottomWidth: number
  height: number
  depth: number
}) => {
  const upperHeight = height * 0.48
  const lowerHeight = 0.26
  return (
    <Hull>
      <Cuboid
        size={[topWidth, depth, upperHeight]}
        center={[0, 0, height / 2 - upperHeight / 2]}
      />
      <Cuboid
        size={[bottomWidth, depth, lowerHeight]}
        center={[0, 0, -height / 2 + lowerHeight / 2]}
      />
    </Hull>
  )
}

/** Surface-mount USB Micro-B receptacle aligned to footprinter's `usbmicro` contract. */
export const UsbMicro = ({
  footprint = "usbmicro",
}: { footprint?: string }) => {
  const canonical = footprint.replace(/_pin1location\([^)]*\)/g, "")
  const builder = fp.string(canonical)
  type UsbMicroParams = Extract<
    ReturnType<typeof builder.json>[number],
    { fn: "usbmicro" }
  >
  const params = builder.json() as unknown as UsbMicroParams
  const elements = builder.circuitJson()

  const rectPads = elements.filter(
    (e) => e.type === "pcb_smtpad" && e.shape === "rect",
  )
  const slots = elements.filter((e) => e.type === "pcb_plated_hole")

  const target = fp
    .string(footprint)
    .circuitJson()
    .find((e) => e.type === "pcb_plated_hole")
  const first = slots[0]
  const angle =
    first && target && "x" in target && "x" in first
      ? Math.atan2(target.y, target.x) - Math.atan2(first.y, first.x)
      : 0

  const flangeWidth = params.w ?? 8
  const barrelWidth = Math.max(3.6, flangeWidth - 0.5)
  const bottomWidth = Math.max(2.6, barrelWidth - 1.3)
  const frontY = -(params.bodybottom ?? 2.3)
  const backY = params.bodytop ?? 2.7
  const depth = Math.max(2.5, backY - frontY)
  const centerY = (frontY + backY) / 2

  const shellHeight = 2.43
  const baseClearanceZ = 0.02
  const centerZ = baseClearanceZ + shellHeight / 2
  const wall = 0.24

  const rearBlockDepth = Math.min(0.95, depth * 0.22)
  const cavityDepth = Math.max(1.2, depth - wall - rearBlockDepth)
  const cavityOffsetY = -depth / 2 + (cavityDepth - 0.2) / 2

  const tongueFrontY = frontY + 0.45
  const tongueBackY = backY - wall - rearBlockDepth + 0.15
  const tongueLength = Math.max(0.8, tongueBackY - tongueFrontY)
  const tongueCenterY = (tongueFrontY + tongueBackY) / 2
  const tongueWidth = Math.max(1.8, Math.min(4.8, bottomWidth - 1.4))
  const tongueThickness = 0.52
  const tongueCenterZ = centerZ + 0.16

  const signalPads = rectPads.slice(0, 5)
  const bellyTabs = rectPads.slice(5)

  const tabBottomZ = -0.85
  const tabTopZ = centerZ + 0.15

  return (
    <Rotate rotation={[0, 0, angle]}>
      <Colorize color="#b8bdc4" material={componentMaterials.brushedMetal}>
        <Translate offset={[0, centerY, centerZ]}>
          <Subtract>
            <BeveledShellSolid
              topWidth={barrelWidth}
              bottomWidth={bottomWidth}
              height={shellHeight}
              depth={depth}
            />
            <Translate offset={[0, cavityOffsetY, 0]}>
              <BeveledShellSolid
                topWidth={barrelWidth - 2 * wall}
                bottomWidth={bottomWidth - 2 * wall}
                height={shellHeight - 2 * wall}
                depth={cavityDepth + 0.2}
              />
            </Translate>
          </Subtract>
        </Translate>

        {Boolean(params.frontflange) && !Boolean(params.noflange) ? (
          <Translate offset={[0, frontY + 0.13, centerZ]}>
            <Subtract>
              <BeveledShellSolid
                topWidth={flangeWidth}
                bottomWidth={Math.max(bottomWidth, flangeWidth - 1.3)}
                height={shellHeight}
                depth={0.26}
              />
              <BeveledShellSolid
                topWidth={barrelWidth - 2 * wall}
                bottomWidth={bottomWidth - 2 * wall}
                height={shellHeight - 2 * wall}
                depth={0.5}
              />
            </Subtract>
          </Translate>
        ) : null}

        {slots.map((slot, index) => {
          if (!("x" in slot)) return null
          const slotW =
            "hole_width" in slot && slot.hole_width !== undefined
              ? Math.max(0.28, slot.hole_width - 0.12)
              : 0.4
          const slotH =
            "hole_height" in slot && slot.hole_height !== undefined
              ? Math.max(0.28, slot.hole_height - 0.12)
              : 0.8
          return (
            <Cuboid
              key={`slot-tab-${index}`}
              size={[slotW, slotH, tabTopZ - tabBottomZ]}
              center={[slot.x, slot.y, (tabTopZ + tabBottomZ) / 2]}
            />
          )
        })}

        {slots.map((slot, index) => {
          if (!("x" in slot)) return null
          const sideSign = slot.x < 0 ? -1 : 1
          const anchorX =
            sideSign * Math.min(Math.abs(slot.x), barrelWidth / 2 - wall)
          const bridgeW = Math.abs(slot.x - anchorX) + 0.35
          return (
            <Cuboid
              key={`slot-bridge-${index}`}
              size={[bridgeW, 0.55, 0.7]}
              center={[(slot.x + anchorX) / 2, slot.y, centerZ - 0.2]}
            />
          )
        })}

        {bellyTabs.map((pad, index) => (
          <Cuboid
            key={`belly-${index}`}
            size={[pad.width * 0.8, pad.height * 0.8, 0.12]}
            center={[pad.x, pad.y, 0.06]}
          />
        ))}
      </Colorize>

      <Colorize color="#242529" material={componentMaterials.moldedPlastic}>
        <Translate offset={[0, backY - wall - rearBlockDepth / 2, centerZ]}>
          <BeveledShellSolid
            topWidth={barrelWidth - 2 * wall}
            bottomWidth={bottomWidth - 2 * wall}
            height={shellHeight - 2 * wall}
            depth={rearBlockDepth}
          />
        </Translate>
        <Cuboid
          size={[tongueWidth, tongueLength, tongueThickness]}
          center={[0, tongueCenterY, tongueCenterZ]}
        />
      </Colorize>

      <Colorize color="#d3ad57" material={componentMaterials.goldContact}>
        {signalPads.map((pad, index) => (
          <Cuboid
            key={`contact-${index}`}
            size={[
              Math.min(pad.width * 0.72, 0.3),
              Math.max(0.5, tongueLength - 0.25),
              0.06,
            ]}
            center={[
              pad.x,
              tongueCenterY + 0.05,
              tongueCenterZ - tongueThickness / 2 - 0.02,
            ]}
          />
        ))}
        {signalPads.map((pad, index) => {
          const leadFrontY = Math.min(backY - 0.35, pad.y - pad.height * 0.35)
          const leadBackY = pad.y + pad.height * 0.38
          return (
            <Cuboid
              key={`tail-${index}`}
              size={[
                Math.min(pad.width * 0.72, 0.32),
                Math.max(0.4, leadBackY - leadFrontY),
                0.15,
              ]}
              center={[pad.x, (leadFrontY + leadBackY) / 2, 0.075]}
            />
          )
        })}
      </Colorize>
    </Rotate>
  )
}
