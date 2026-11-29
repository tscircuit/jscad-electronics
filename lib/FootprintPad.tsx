import type { PcbSmtPad } from "circuit-json"
import {
  Colorize,
  Cuboid,
  Cylinder,
  ExtrudeLinear,
  Hull,
  Polygon,
  Rotate,
  Translate,
} from "jscad-fiber"
import { componentMaterials } from "./materials"

const PAD_THICKNESS = 0.01

export const FootprintPad = ({
  pad,
  isPin1,
}: { pad: PcbSmtPad; isPin1?: boolean }) => {
  const color: [number, number, number] = isPin1 ? [0, 255, 0] : [255, 0, 0]
  const padShape: string = pad.shape

  if (pad.shape === "rect" || pad.shape === "rotated_rect") {
    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[pad.x, pad.y, -0.005]}>
          <Rotate
            angles={[
              0,
              0,
              pad.shape === "rotated_rect"
                ? (pad.ccw_rotation * Math.PI) / 180
                : 0,
            ]}
          >
            <Cuboid size={[pad.width, pad.height, PAD_THICKNESS]} />
          </Rotate>
        </Translate>
      </Colorize>
    )
  }

  if (pad.shape === "circle") {
    const radius = (pad as any).radius ?? (pad as any).r ?? 0.25
    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[pad.x, pad.y, -0.005]}>
          <Cylinder radius={radius} height={PAD_THICKNESS} />
        </Translate>
      </Colorize>
    )
  }

  if (pad.shape === "pill" || pad.shape === "rotated_pill") {
    const maxRadius = Math.min(pad.width, pad.height) / 2
    const radius = Math.min(Math.max(pad.radius ?? maxRadius, 0), maxRadius)
    const offsetX = pad.width / 2 - radius
    const offsetY = pad.height / 2 - radius
    const rotationRadians =
      pad.shape === "rotated_pill" ? (pad.ccw_rotation * Math.PI) / 180 : 0
    const xs = offsetX > 0 ? [-offsetX, offsetX] : [0]
    const ys = offsetY > 0 ? [-offsetY, offsetY] : [0]
    const centers = xs.flatMap((cx) =>
      ys.map((cy): [number, number, number] => [cx, cy, 0]),
    )
    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[pad.x, pad.y, -0.005]}>
          <Rotate angles={[0, 0, rotationRadians]}>
            {radius <= 0 ? (
              <Cuboid size={[pad.width, pad.height, PAD_THICKNESS]} />
            ) : centers.length === 1 ? (
              <Cylinder radius={radius} height={PAD_THICKNESS} />
            ) : (
              <Hull>
                {centers.map(([cx, cy]) => (
                  <Cylinder
                    key={`${cx}:${cy}`}
                    radius={radius}
                    height={PAD_THICKNESS}
                    center={[cx, cy, 0]}
                  />
                ))}
              </Hull>
            )}
          </Rotate>
        </Translate>
      </Colorize>
    )
  }

  // A polygon pad is how footprinter describes a tab — SOT-89's, for one. It
  // used to throw, which meant a footprint could not be rendered WITH ITS PADS
  // at all, and the failure named the shape rather than the footprint.
  if (pad.shape === "polygon") {
    const points = (pad.points ?? []).map(
      ({ x, y }) => [x, y] as [number, number],
    )
    if (points.length < 3) return null
    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[0, 0, -0.005]}>
          <ExtrudeLinear height={PAD_THICKNESS}>
            <Polygon points={points} />
          </ExtrudeLinear>
        </Translate>
      </Colorize>
    )
  }

  throw new Error("Shape not supported: " + padShape)
}
