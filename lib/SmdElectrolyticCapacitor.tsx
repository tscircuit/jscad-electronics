import { componentMaterials } from "./materials"
import {
  Colorize,
  Cuboid,
  Cylinder,
  ExtrudeLinear,
  Polygon,
  RoundedCylinder,
  Subtract,
  Translate,
} from "jscad-fiber"

export interface SmdElectrolyticCapacitorProps {
  /** Can diameter. */
  diameter?: number
  /**
   * Overall height above the board. The same can is made in several heights
   * (a 6.3mm can is 5.4, 5.8 or 7.7mm tall), and a land pattern does not say
   * which, so a caller that knows should pass it. Defaults to
   * `heightToDiameterRatio * diameter`, never less than `minHeight`.
   */
  height?: number
  /**
   * Used only when `height` is not given. 1.25 covers the tall variant of
   * every common diameter, so the default is an OVER-estimate for the short
   * ones -- the safe direction for a clearance check, and the same choice the
   * radial `ElectrolyticCapacitor` makes.
   */
  heightToDiameterRatio?: number
  /** The shortest can made: 5.4mm, down to the 4mm diameter. */
  minHeight?: number
  /** Edge-to-edge gap between the two pads; the terminals start there. */
  padGap?: number
  /** Width of each terminal, across the part. */
  leadWidth?: number
  canColor?: string
  baseColor?: string
}

/**
 * The plastic base is a square a little larger than the can, and the two
 * terminals run out from under it by about this much on each side.
 */
const BASE_OVER_CAN = 0.3
const LEAD_PAST_BASE = 0.3

/**
 * How far a can land pattern's copper reaches past the base it carries, both
 * ends together. Manufacturers' recommended lands for 4, 5, 6.3, 8 and 10mm
 * cans span 6.2, 7.4, 8.9, 10.0 and 12.0mm for bases of 4.3, 5.3, 6.6, 8.3 and
 * 10.3mm: 1.7 to 2.3mm of overhang, so 2.1 puts the derived base within 6% of
 * the real one across the range.
 */
const LAND_SPAN_PAST_BASE = 2.1

/**
 * Recognise an SMD aluminium-can land pattern from the three numbers a
 * parametric `cap_p.._pw.._ph..` footprint carries, and size the can from it.
 *
 * A chip's pads are wider ACROSS the part than along it, because its
 * terminations are end caps. A can's terminals are two narrow strips that run
 * out from under the base, so its pads are the other way round: long along the
 * part, narrow across it (3.5 x 1.2mm for a 6.3mm can). That inversion, on a
 * land pattern too long to be anything small, is the signature.
 *
 * Returns `undefined` for anything else, which leaves the chip model in charge.
 */
export const getSmdElectrolyticCapacitorFromLandPattern = ({
  padPitch,
  padWidth,
  padHeight,
  height,
}: {
  /** Centre-to-centre distance between the two pads, mm. */
  padPitch: number
  /** Pad extent along the part, mm. */
  padWidth: number
  /** Pad extent across the part, mm. */
  padHeight: number
  /** Body height, when the footprint states one (`_h5.4mm`). */
  height?: number
}): SmdElectrolyticCapacitorProps | undefined => {
  if (![padPitch, padWidth, padHeight].every(Number.isFinite)) return undefined
  const landSpan = padPitch + padWidth
  if (padWidth < padHeight * 1.2) return undefined
  // The smallest can in production is 3mm, on a land about 5mm long.
  if (landSpan < 5) return undefined

  const baseSide = landSpan - LAND_SPAN_PAST_BASE
  return {
    diameter: baseSide - BASE_OVER_CAN,
    height: height !== undefined && height > 0 ? height : undefined,
    padGap: Math.max(padPitch - padWidth, 0),
    leadWidth: padHeight * 0.55,
  }
}

/**
 * SMD aluminium electrolytic capacitor ("V-chip"): a can standing on a square
 * plastic base, with two flat terminals folded out underneath.
 *
 * The part lies along X with pin 1 at -X, the way footprinter lays out `cap`.
 * Pin 1 is the positive terminal, so the base's two chamfered corners are on
 * the -X side and the negative marking on top of the can is on the +X side --
 * the two polarity cues an assembler actually reads.
 */
export const SmdElectrolyticCapacitor = ({
  diameter = 6.3,
  heightToDiameterRatio = 1.25,
  minHeight = 5.4,
  height = Math.max(diameter * heightToDiameterRatio, minHeight),
  padGap = diameter * 0.3,
  leadWidth = Math.max(diameter * 0.1, 0.5),
  canColor = "#b8bcc2",
  baseColor = "#1a1a1a",
}: SmdElectrolyticCapacitorProps) => {
  const radius = diameter / 2
  const baseSide = diameter + BASE_OVER_CAN
  const half = baseSide / 2
  const chamfer = baseSide * 0.2
  const leadThickness = 0.2
  // The base stands on the terminals, so they stay visible from underneath
  // instead of z-fighting with its bottom face.
  const baseBottom = leadThickness / 2
  const baseTop = Math.min(Math.max(diameter * 0.25, 1), 2.2, height * 0.4)
  const markThickness = 0.04
  const canBottom = baseTop - 0.1
  const canTop = height - markThickness / 2
  const canHeight = Math.max(canTop - canBottom, 0.1)
  const leadOuter = half + LEAD_PAST_BASE
  const leadInner = Math.min(padGap / 2, half * 0.6)
  const leadLength = leadOuter - leadInner
  const markRadius = Math.max(radius - 0.45, radius * 0.6)

  return (
    <>
      {/* plastic base, chamfered on the positive side */}
      <Colorize color={baseColor} material={componentMaterials.moldedPlastic}>
        <Translate offset={{ x: 0, y: 0, z: baseBottom }}>
          <ExtrudeLinear height={baseTop - baseBottom}>
            <Polygon
              points={[
                [-half + chamfer, -half],
                [half, -half],
                [half, half],
                [-half + chamfer, half],
                [-half, half - chamfer],
                [-half, -half + chamfer],
              ]}
            />
          </ExtrudeLinear>
        </Translate>
      </Colorize>

      {/* aluminium can */}
      <Colorize color={canColor} material={componentMaterials.brushedMetal}>
        <RoundedCylinder
          radius={radius}
          height={canHeight}
          roundRadius={Math.min(0.3, radius * 0.15)}
          center={[0, 0, canBottom + canHeight / 2]}
        />
      </Colorize>

      {/* negative marking: the printed segment of the can top, on the +X side */}
      <Colorize color="#111111" material={componentMaterials.moldedPlastic}>
        <Subtract>
          <Cylinder
            radius={markRadius}
            height={markThickness}
            center={[0, 0, height - markThickness / 2]}
          />
          <Cuboid
            size={[diameter, diameter, markThickness * 2]}
            center={[radius * 0.35 - radius, 0, height - markThickness / 2]}
          />
        </Subtract>
      </Colorize>

      {/* terminals, lying on the pads */}
      {[-1, 1].map((side) => (
        <Colorize
          material={componentMaterials.tinnedLead}
          color="#c0c0c0"
          key={`lead-${side}`}
        >
          <Cuboid
            size={[leadLength, leadWidth, leadThickness]}
            center={[side * (leadInner + leadLength / 2), 0, leadThickness / 2]}
          />
        </Colorize>
      ))}
    </>
  )
}

export default SmdElectrolyticCapacitor
