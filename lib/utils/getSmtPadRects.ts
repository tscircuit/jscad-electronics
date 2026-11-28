import { fp } from "@tscircuit/footprinter"
import type { AnyCircuitElement, PcbSmtPad } from "circuit-json"

export interface SmtPadRect {
  x: number
  y: number
  width: number
  height: number
  pin?: string
}

/**
 * A footprint's rectangular SMT pads, for bodies that build a lead per pad.
 *
 * Lead COUNT is not a property of a package outline — SOT-23-5 and SOT-23-6
 * share a body, SC-70-4 and SC-70-6 share a body — so a body picked by outline
 * alone can end up with more or fewer leads than the footprint has pads.
 * Reading the pads makes that impossible.
 *
 * Polygon pads (a SOT-89 tab, say) are skipped: they are not lead feet.
 */
export const getSmtPadRects = (footprint: string): SmtPadRect[] => {
  const elements: AnyCircuitElement[] = fp.string(footprint).circuitJson()

  return elements
    .filter(
      (
        element,
      ): element is Extract<PcbSmtPad, { shape: "rect" | "rotated_rect" }> =>
        element.type === "pcb_smtpad" &&
        (element.shape === "rect" || element.shape === "rotated_rect") &&
        Number.isFinite(element.x) &&
        Number.isFinite(element.y),
    )
    .map((pad) => {
      const radians =
        pad.shape === "rotated_rect" && Number.isFinite(pad.ccw_rotation)
          ? (pad.ccw_rotation * Math.PI) / 180
          : 0
      const absCos = Math.abs(Math.cos(radians))
      const absSin = Math.abs(Math.sin(radians))
      return {
        x: pad.x,
        y: pad.y,
        width: pad.width * absCos + pad.height * absSin,
        height: pad.width * absSin + pad.height * absCos,
        pin: pad.port_hints?.[0],
      }
    })
}
