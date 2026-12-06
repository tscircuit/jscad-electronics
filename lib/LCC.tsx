import { fp } from "@tscircuit/footprinter"
import { mm } from "@tscircuit/mm"
import {
  Colorize,
  Cuboid,
  Cylinder,
  Rotate,
  Subtract,
  Translate,
} from "jscad-fiber"
import { componentMaterials } from "./materials"
import { getSmtPadRects } from "./utils/getSmtPadRects"

export interface LCCProps {
  footprint?: string
  bodyWidth?: number
  bodyLength?: number
  bodyHeight?: number
}

const parseDim = (value: unknown, fallback: number): number => {
  if (value === undefined || value === null) return fallback
  const parsed = mm(value as any)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

/**
 * Ceramic Leadless Chip Carrier (LCC / CLCC) aligned to `@tscircuit/footprinter`'s `lcc` contract.
 * Models a dark-alumina body with a Pin-1 corner bevel at (-X, +Y), perimeter semi-cylindrical
 * castellation flutes, gold-plated castellation walls and bottom lands, a brazed gold Kovar lid,
 * and optional exposed thermal pad.
 */
export const LCC = ({
  footprint = "lcc20",
  bodyWidth: explicitWidth,
  bodyLength: explicitLength,
  bodyHeight: explicitHeight,
}: LCCProps) => {
  const canonical = footprint.replace(/_pin1location\([^)]*\)/g, "")
  const canonicalJson = fp.string(canonical).json() as unknown as {
    w?: number | string
    h?: number | string
    p?: number | string
    pw?: number | string
    pl?: number | string
    num_pins?: number
    bodywidth?: number | string
    bodylength?: number | string
    bodyheight?: number | string
    bodythickness?: number | string
  }

  const canonicalPads = getSmtPadRects(canonical)
  const targetPads = getSmtPadRects(footprint)
  const firstCanonical = canonicalPads[0]
  const firstTarget = targetPads[0]
  const pin1RotationAngle =
    firstCanonical && firstTarget
      ? Math.atan2(firstTarget.y, firstTarget.x) -
        Math.atan2(firstCanonical.y, firstCanonical.x)
      : 0

  const numPins = canonicalJson.num_pins ?? 20
  const pitch = parseDim(canonicalJson.p, 0.5)
  const bodyWidth =
    explicitWidth ??
    parseDim(canonicalJson.bodywidth, parseDim(canonicalJson.w, 4.5))
  const bodyLength =
    explicitLength ??
    parseDim(canonicalJson.bodylength, parseDim(canonicalJson.h, 4.5))
  const totalHeight =
    explicitHeight ??
    parseDim(
      canonicalJson.bodyheight,
      parseDim(canonicalJson.bodythickness, 1.8),
    )

  const standoff = Math.min(0.04, totalHeight * 0.03)
  const landThickness = Math.min(0.08, totalHeight * 0.06)
  const lidThickness = Math.min(0.22, totalHeight * 0.14)
  const ceramicBottomZ = standoff
  const ceramicTopZ = totalHeight - lidThickness
  const ceramicHeight = ceramicTopZ - ceramicBottomZ
  const ceramicCenterZ = (ceramicBottomZ + ceramicTopZ) / 2

  const cornerBevel = Math.max(0.25, Math.min(bodyWidth, bodyLength) * 0.1)
  const bevelBlockSize = cornerBevel * Math.SQRT2

  const lidWidth = bodyWidth * 0.72
  const lidLength = bodyLength * 0.72
  const lidCenterZ = ceramicTopZ + lidThickness / 2
  const lidBevel = Math.max(0.2, Math.min(lidWidth, lidLength) * 0.12)

  const signalPads = canonicalPads.filter((pad) => {
    const pinNumber = Number(pad.pin ?? 0)
    return pinNumber >= 1 && pinNumber <= numPins
  })
  const thermalPads = canonicalPads.filter((pad) => {
    const pinNumber = Number(pad.pin ?? 0)
    return !(pinNumber >= 1 && pinNumber <= numPins)
  })

  const castellations = signalPads.map((pad, idx) => {
    const onLeftOrRight =
      Math.abs(pad.x) / bodyWidth >= Math.abs(pad.y) / bodyLength
    const sideSign = onLeftOrRight ? (pad.x < 0 ? -1 : 1) : pad.y < 0 ? -1 : 1

    const rawAlongSpan = onLeftOrRight ? pad.height : pad.width
    const rawRadialSpan = onLeftOrRight ? pad.width : pad.height
    const safeLandWidth = Math.min(rawAlongSpan, pitch * 0.78)
    const fluteRadius = Math.max(
      0.07,
      Math.min(safeLandWidth * 0.36, pitch * 0.32),
    )
    const linerWall = Math.max(0.035, fluteRadius * 0.35)

    const wallCoord = onLeftOrRight
      ? sideSign * (bodyWidth / 2)
      : sideSign * (bodyLength / 2)
    const alongCoord = onLeftOrRight ? pad.y : pad.x

    const padCenterRadial = onLeftOrRight ? pad.x : pad.y
    const innerEdge = padCenterRadial - sideSign * (rawRadialSpan / 2)
    const clampedInner =
      sideSign < 0
        ? Math.min(-0.15, Math.max(wallCoord + fluteRadius, innerEdge))
        : Math.max(0.15, Math.min(wallCoord - fluteRadius, innerEdge))
    const landRadialLength = Math.max(
      fluteRadius * 1.4,
      Math.abs(wallCoord - clampedInner),
    )
    const landCenterRadial = wallCoord - sideSign * (landRadialLength / 2)

    return {
      key: `cast-${idx}`,
      onLeftOrRight,
      sideSign,
      wallX: onLeftOrRight ? wallCoord : alongCoord,
      wallY: onLeftOrRight ? alongCoord : wallCoord,
      fluteRadius,
      linerWall,
      landCenterX: onLeftOrRight ? landCenterRadial : alongCoord,
      landCenterY: onLeftOrRight ? alongCoord : landCenterRadial,
      landSizeX: onLeftOrRight ? landRadialLength : safeLandWidth,
      landSizeY: onLeftOrRight ? safeLandWidth : landRadialLength,
    }
  })

  const castellationGoldHeight = ceramicTopZ * 0.85

  return (
    <Rotate rotation={[0, 0, pin1RotationAngle]}>
      <Colorize color="#45383d" material={componentMaterials.moldedPlastic}>
        <Subtract>
          <Cuboid
            size={[bodyWidth, bodyLength, ceramicHeight]}
            center={[0, 0, ceramicCenterZ]}
          />
          <Translate offset={[-bodyWidth / 2, bodyLength / 2, ceramicCenterZ]}>
            <Rotate rotation={[0, 0, Math.PI / 4]}>
              <Cuboid
                size={[bevelBlockSize, bevelBlockSize, ceramicHeight + 0.4]}
              />
            </Rotate>
          </Translate>
          {castellations.map((c) => (
            <Cylinder
              key={`flute-${c.key}`}
              radius={c.fluteRadius}
              height={ceramicHeight + 0.4}
              center={[c.wallX, c.wallY, ceramicCenterZ]}
            />
          ))}
        </Subtract>
      </Colorize>

      <Colorize color="#d4af37" material={componentMaterials.goldContact}>
        <Subtract>
          <Cuboid
            size={[lidWidth, lidLength, lidThickness]}
            center={[0, 0, lidCenterZ]}
          />
          <Translate offset={[-lidWidth / 2, lidLength / 2, lidCenterZ]}>
            <Rotate rotation={[0, 0, Math.PI / 4]}>
              <Cuboid
                size={[
                  lidBevel * Math.SQRT2,
                  lidBevel * Math.SQRT2,
                  lidThickness + 0.2,
                ]}
              />
            </Rotate>
          </Translate>
        </Subtract>

        {castellations.map((c) => (
          <Subtract key={`liner-${c.key}`}>
            <Cylinder
              radius={c.fluteRadius}
              height={castellationGoldHeight}
              center={[c.wallX, c.wallY, castellationGoldHeight / 2]}
            />
            <Cylinder
              radius={Math.max(0.02, c.fluteRadius - c.linerWall)}
              height={castellationGoldHeight + 0.2}
              center={[c.wallX, c.wallY, castellationGoldHeight / 2]}
            />
            <Cuboid
              size={[
                c.fluteRadius * 2 + 0.2,
                c.fluteRadius * 2 + 0.2,
                castellationGoldHeight + 0.2,
              ]}
              center={[
                c.onLeftOrRight
                  ? c.wallX + c.sideSign * (c.fluteRadius + 0.1)
                  : c.wallX,
                c.onLeftOrRight
                  ? c.wallY
                  : c.wallY + c.sideSign * (c.fluteRadius + 0.1),
                castellationGoldHeight / 2,
              ]}
            />
          </Subtract>
        ))}

        {castellations.map((c) => (
          <Cuboid
            key={`land-${c.key}`}
            size={[c.landSizeX, c.landSizeY, landThickness]}
            center={[c.landCenterX, c.landCenterY, landThickness / 2]}
          />
        ))}

        {thermalPads.map((pad, idx) => (
          <Cuboid
            key={`thermal-${idx}`}
            size={[
              Math.min(pad.width, bodyWidth * 0.55),
              Math.min(pad.height, bodyLength * 0.55),
              landThickness,
            ]}
            center={[pad.x, pad.y, landThickness / 2]}
          />
        ))}
      </Colorize>
    </Rotate>
  )
}

export default LCC
