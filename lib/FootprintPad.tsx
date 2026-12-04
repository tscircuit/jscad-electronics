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
const EPSILON = 1e-9

const renderPillGeometry = (
  width: number,
  height: number,
  rawRadius?: number,
) => {
  const halfWidth = width / 2
  const halfHeight = height / 2
  const radius = Math.max(
    0,
    Math.min(
      typeof rawRadius === "number" && Number.isFinite(rawRadius)
        ? rawRadius
        : Math.min(halfWidth, halfHeight),
      halfWidth,
      halfHeight,
    ),
  )
  const dx = halfWidth - radius
  const dy = halfHeight - radius

  if (radius <= EPSILON) {
    return <Cuboid size={[width, height, PAD_THICKNESS]} />
  }
  if (dx <= EPSILON && dy <= EPSILON) {
    return <Cylinder radius={radius} height={PAD_THICKNESS} />
  }
  if (dy <= EPSILON) {
    return (
      <Hull>
        <Cylinder radius={radius} height={PAD_THICKNESS} center={[-dx, 0, 0]} />
        <Cylinder radius={radius} height={PAD_THICKNESS} center={[dx, 0, 0]} />
      </Hull>
    )
  }
  if (dx <= EPSILON) {
    return (
      <Hull>
        <Cylinder radius={radius} height={PAD_THICKNESS} center={[0, -dy, 0]} />
        <Cylinder radius={radius} height={PAD_THICKNESS} center={[0, dy, 0]} />
      </Hull>
    )
  }
  return (
    <Hull>
      <Cylinder radius={radius} height={PAD_THICKNESS} center={[-dx, -dy, 0]} />
      <Cylinder radius={radius} height={PAD_THICKNESS} center={[dx, -dy, 0]} />
      <Cylinder radius={radius} height={PAD_THICKNESS} center={[dx, dy, 0]} />
      <Cylinder radius={radius} height={PAD_THICKNESS} center={[-dx, dy, 0]} />
    </Hull>
  )
}

export const FootprintPad = ({
  pad,
  isPin1,
}: { pad: PcbSmtPad; isPin1?: boolean }) => {
  const color: [number, number, number] = isPin1 ? [0, 255, 0] : [255, 0, 0]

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

  if (pad.shape === "pill" || pad.shape === "rotated_pill") {
    const angle =
      pad.shape === "rotated_pill"
        ? ((pad.ccw_rotation ?? 0) * Math.PI) / 180
        : 0
    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[pad.x, pad.y, -0.005]}>
          <Rotate angles={[0, 0, angle]}>
            {renderPillGeometry(pad.width, pad.height, pad.radius)}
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

  throw new Error("Shape not supported: " + (pad as { shape?: string }).shape)
}
