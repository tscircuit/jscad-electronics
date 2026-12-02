import { ExtrudedPads } from "../ExtrudedPads"
import { FootprintPad } from "../FootprintPad"
import { FootprintPlatedHole } from "../FootprintPlatedHole"
import { Footprinter3d } from "../Footprinter3d"
import { Fragment, type VNode, h } from "./h"
import { type ColoredGeom, type RenderResult, render } from "./render"
export * from "./convertCSGToThreeGeom"
export * from "../named-edges"
export * from "../mechanical/geom3-to-indexed-mesh"
import type * as jscadModeling from "@jscad/modeling"

export { h, Fragment, ExtrudedPads, FootprintPad, FootprintPlatedHole }
export type { VNode, RenderResult, ColoredGeom }
export { renderToJscadModel } from "./render"
export type {
  JscadModel,
  JscadReferenceFeature,
  NativeGeometry,
} from "./render"

export function getJscadModelForFootprint(
  footprint: string,
  jscad: typeof jscadModeling,
): RenderResult {
  const vnode = h(Footprinter3d, { footprint })
  return render(vnode, jscad)
}

export function getJscadModelForFootprintWithPads(
  footprint: string,
  jscad: typeof jscadModeling,
): RenderResult {
  const vnode = h(
    Fragment,
    {},
    h(Footprinter3d, { footprint }),
    h(ExtrudedPads, { footprint }),
  )
  return render(vnode, jscad)
}

export function createJSCADRenderer(jscad: typeof jscadModeling) {
  function createJSCADRoot(container: ColoredGeom[]) {
    return {
      render(element: VNode) {
        const { geometries } = render(element, jscad)
        container.splice(0, container.length, ...geometries)
      },
    }
  }

  return { createJSCADRoot }
}

export * from "../generated/vanilla-models"
