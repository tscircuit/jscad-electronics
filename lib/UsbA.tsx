import { fp } from "@tscircuit/footprinter"
import { Colorize, Cuboid, Cylinder, Rotate, Subtract } from "jscad-fiber"
import { componentMaterials } from "./materials"

/** Right-angle through-hole USB Type-A receptacle aligned to footprinter's `usba` contract. */
export const UsbA = ({ footprint = "usba" }: { footprint?: string }) => {
  const canonical = footprint.replace(/_pin1location\([^)]*\)/g, "")
  const builder = fp.string(canonical)
  type UsbAParams = Extract<
    ReturnType<typeof builder.json>[number],
    { fn: "usba" }
  >
  const params = builder.json() as unknown as UsbAParams
  const elements = builder.circuitJson()
  const holes = elements.filter((e) => e.type === "pcb_plated_hole")

  const target = fp
    .string(footprint)
    .circuitJson()
    .find((e) => e.type === "pcb_plated_hole")
  const first = holes[0]
  const angle =
    first && target && "x" in target && "x" in first
      ? Math.atan2(target.y, target.x) - Math.atan2(first.y, first.x)
      : 0

  const width = params.w ?? 13.1
  const depth = params.h ?? 13.85
  const bodyBottom = params.bodybottom ?? 12.99
  const shellHeight = 5.72
  const wall = 0.3

  const frontY = -bodyBottom
  const backY = frontY + depth
  const centerY = (frontY + backY) / 2
  const centerZ = shellHeight / 2

  const rearBlockDepth = Math.min(1.5, Math.max(0.8, depth * 0.12))
  const cavityDepth = Math.max(2, depth - wall - rearBlockDepth)
  const cavityCenterY = frontY + (cavityDepth - 0.2) / 2

  const tongueFrontY = frontY + Math.min(0.85, cavityDepth * 0.1)
  const tongueBackY = backY - wall - rearBlockDepth + 0.2
  const tongueLength = Math.max(1, tongueBackY - tongueFrontY)
  const tongueCenterY = (tongueFrontY + tongueBackY) / 2
  const tongueWidth = Math.max(2, width - 2 * wall - 1.4)
  const tongueThickness = 1.8
  const tongueCenterZ = shellHeight - wall - 0.55 - tongueThickness / 2

  // First 4 plated holes are electrical contacts; remaining 2 are shell mounting holes.
  const signalHoles = holes.slice(0, 4)
  const shieldHoles = holes.slice(4)

  const pinTopZ = tongueCenterZ
  const pinBottomZ = -2.4
  const pinHeight = pinTopZ - pinBottomZ
  const pinCenterZ = (pinTopZ + pinBottomZ) / 2

  const tabTopZ = 2.2
  const tabBottomZ = -2.2
  const tabHeight = tabTopZ - tabBottomZ
  const tabCenterZ = (tabTopZ + tabBottomZ) / 2

  return (
    <Rotate rotation={[0, 0, angle]}>
      <Colorize color="#b8bdc4" material={componentMaterials.brushedMetal}>
        <Subtract>
          <Cuboid
            size={[width, depth, shellHeight]}
            center={[0, centerY, centerZ]}
          />
          <Cuboid
            size={[width - 2 * wall, cavityDepth + 0.2, shellHeight - 2 * wall]}
            center={[0, cavityCenterY, centerZ]}
          />
        </Subtract>
        {shieldHoles.map((hole, index) => {
          if (!("x" in hole)) return null
          const holeDiameter =
            "hole_diameter" in hole && hole.hole_diameter !== undefined
              ? hole.hole_diameter
              : 2.3
          const tabDepth = Math.max(0.8, Math.min(1.6, holeDiameter * 0.68))
          const sideSign = hole.x < 0 ? -1 : 1
          const shellWallX = sideSign * (width / 2 - wall / 2)
          const bridgeSpanX = Math.abs(hole.x - shellWallX) + 0.35
          const bridgeCenterX = (hole.x + shellWallX) / 2
          return (
            <Cuboid
              key={`bridge-${index}`}
              size={[bridgeSpanX, tabDepth, 1.4]}
              center={[bridgeCenterX, hole.y, 1.5]}
            />
          )
        })}
        {shieldHoles.map((hole, index) => {
          if (!("x" in hole)) return null
          const holeDiameter =
            "hole_diameter" in hole && hole.hole_diameter !== undefined
              ? hole.hole_diameter
              : 2.3
          const tabDepth = Math.max(0.8, Math.min(1.6, holeDiameter * 0.68))
          return (
            <Cuboid
              key={`shield-${index}`}
              size={[0.35, tabDepth, tabHeight]}
              center={[hole.x, hole.y, tabCenterZ]}
            />
          )
        })}
      </Colorize>

      <Colorize color="#1e3a8a" material={componentMaterials.moldedPlastic}>
        <Cuboid
          size={[width - 2 * wall, rearBlockDepth, shellHeight - 2 * wall]}
          center={[0, backY - wall - rearBlockDepth / 2, centerZ]}
        />
        <Cuboid
          size={[tongueWidth, tongueLength, tongueThickness]}
          center={[0, tongueCenterY, tongueCenterZ]}
        />
      </Colorize>

      <Colorize color="#d3ad57" material={componentMaterials.goldContact}>
        {signalHoles.map((hole, index) => {
          if (!("x" in hole)) return null
          const holeDiameter =
            "hole_diameter" in hole && hole.hole_diameter !== undefined
              ? hole.hole_diameter
              : 0.92
          const pinRadius = Math.max(0.18, Math.min(0.32, holeDiameter * 0.34))
          const contactLength = Math.max(0.6, tongueLength - 0.5)
          const contactCenterY = tongueFrontY + 0.25 + contactLength / 2
          const bridgeMinY = Math.min(tongueBackY - 0.3, hole.y - pinRadius)
          const bridgeMaxY = Math.max(tongueBackY - 0.1, hole.y + pinRadius)
          return (
            <Cylinder
              key={`pin-${index}`}
              radius={pinRadius}
              height={pinHeight}
              center={[hole.x, hole.y, pinCenterZ]}
            />
          )
        })}
        {signalHoles.map((hole, index) => {
          if (!("x" in hole)) return null
          const contactLength = Math.max(0.6, tongueLength - 0.5)
          const contactCenterY = tongueFrontY + 0.25 + contactLength / 2
          return (
            <Cuboid
              key={`contact-${index}`}
              size={[0.8, contactLength, 0.12]}
              center={[
                hole.x,
                contactCenterY,
                tongueCenterZ - tongueThickness / 2 - 0.04,
              ]}
            />
          )
        })}
        {signalHoles.map((hole, index) => {
          if (!("x" in hole)) return null
          const spanMinY = Math.min(tongueBackY - 0.3, hole.y)
          const spanMaxY = Math.max(tongueBackY, hole.y)
          const spanY = Math.max(0.4, spanMaxY - spanMinY + 0.3)
          return (
            <Cuboid
              key={`lead-bridge-${index}`}
              size={[0.5, spanY, 0.28]}
              center={[hole.x, (spanMinY + spanMaxY) / 2, tongueCenterZ - 0.4]}
            />
          )
        })}
      </Colorize>
    </Rotate>
  )
}
