import { Rotate } from "jscad-fiber"
import { ChipBody } from "./ChipBody"
import { SmdChipLead } from "./SmdChipLead"

export interface SmdLeadPad {
  x: number
  y: number
  width?: number
  height?: number
}

export interface GullWingBodyProps {
  /** X extent of the moulded body. */
  bodyWidth: number
  /** Y extent of the moulded body. */
  bodyLength: number
  bodyHeight?: number
  /** Where each lead meets the board, from the footprint's own pads. */
  pads: SmdLeadPad[]
  leadThickness?: number
  /** How high the lead rises from the board to the body, as a fraction of the body height. */
  leadHeightRatio?: number
}

/**
 * A small-outline package with gull-wing leads on its left and right faces,
 * one lead per PAD.
 */
export const GullWingBody = ({
  bodyWidth,
  bodyLength,
  bodyHeight = 1,
  pads,
  leadThickness = 0.15,
  leadHeightRatio = 0.75,
}: GullWingBodyProps) => {
  const rowsAlongY =
    pads.length > 0 &&
    pads.every((pad) => (pad.height ?? 0.4) > (pad.width ?? 0.4))
  const localPads: SmdLeadPad[] = []
  for (const pad of pads) {
    if (rowsAlongY) {
      localPads.push({
        x: pad.y,
        y: -pad.x,
        width: pad.height,
        height: pad.width,
      })
    } else {
      localPads.push(pad)
    }
  }
  const centerX =
    localPads.reduce((sum, pad) => sum + pad.x, 0) / (localPads.length || 1)
  const centerY =
    localPads.reduce((sum, pad) => sum + pad.y, 0) / (localPads.length || 1)
  const leadHeight = bodyHeight * leadHeightRatio

  const content = (
    <>
      <ChipBody
        center={{ x: centerX, y: centerY, z: 0 }}
        width={bodyWidth}
        length={bodyLength}
        height={bodyHeight}
      />

      {localPads.map((pad) => {
        const padWidth = pad.width ?? 0.4
        const padLength = pad.height ?? 0.4
        const side = pad.x >= centerX ? 1 : -1
        const outerX = pad.x + (side * padWidth) / 2
        const run = Math.max(Math.abs(outerX - centerX) - bodyWidth / 2, 0.1)
        const overlap = Math.min(0.15, bodyWidth * 0.15)

        return (
          <SmdChipLead
            key={`lead-${pad.x}-${pad.y}`}
            rotation={side > 0 ? Math.PI : 0}
            position={{
              x: outerX,
              y: pad.y,
              z: leadThickness / 2,
            }}
            width={padLength}
            thickness={leadThickness}
            padContactLength={padWidth * 0.6}
            bodyDistance={run + overlap}
            height={leadHeight}
          />
        )
      })}
    </>
  )

  return rowsAlongY ? (
    <Rotate rotation={[0, 0, Math.PI / 2]}>{content}</Rotate>
  ) : (
    content
  )
}

export default GullWingBody
