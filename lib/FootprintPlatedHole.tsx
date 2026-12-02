import { componentMaterials } from "./materials"
import type { PcbPlatedHole } from "circuit-json"
import {
  Colorize,
  Cuboid,
  Cylinder,
  ExtrudeLinear,
  Hull,
  Polygon,
  Rotate,
  Subtract,
  Translate,
} from "jscad-fiber"

const PAD_THICKNESS = 0.01
const DRILL_CUT_HEIGHT = 0.02
const OVAL_SEGMENTS = 32

const degToRad = (degrees?: number) => ((degrees ?? 0) * Math.PI) / 180

const createEllipsePoints = (
  width: number,
  height: number,
  segments = OVAL_SEGMENTS,
): Array<[number, number]> => {
  const rx = width / 2
  const ry = height / 2
  const pts: Array<[number, number]> = []
  for (let i = 0; i < segments; i++) {
    const theta = (2 * Math.PI * i) / segments
    pts.push([rx * Math.cos(theta), ry * Math.sin(theta)])
  }
  return pts
}

const renderPillGeometry = (
  width: number,
  height: number,
  thickness: number,
) => {
  const radius = Math.min(width, height) / 2
  if (Math.abs(width - height) < 1e-9) {
    return <Cylinder radius={radius} height={thickness} />
  }
  const isHorizontal = width > height
  const halfSpan = isHorizontal ? width / 2 - radius : height / 2 - radius
  return (
    <Hull>
      <Cylinder
        radius={radius}
        height={thickness}
        center={isHorizontal ? [-halfSpan, 0, 0] : [0, -halfSpan, 0]}
      />
      <Cylinder
        radius={radius}
        height={thickness}
        center={isHorizontal ? [halfSpan, 0, 0] : [0, halfSpan, 0]}
      />
    </Hull>
  )
}

const renderOvalGeometry = (
  width: number,
  height: number,
  thickness: number,
) => {
  if (Math.abs(width - height) < 1e-9) {
    return <Cylinder radius={width / 2} height={thickness} />
  }
  const points = createEllipsePoints(width, height)
  return (
    <Translate offset={[0, 0, -thickness / 2]}>
      <ExtrudeLinear height={thickness}>
        <Polygon points={points} />
      </ExtrudeLinear>
    </Translate>
  )
}

export const FootprintPlatedHole = ({
  hole,
  isPin1,
}: { hole: PcbPlatedHole; isPin1?: boolean }) => {
  const color = isPin1 ? "#00ff00" : "#b87333"

  if (hole.shape === "circle") {
    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[hole.x, hole.y, -0.005]}>
          <Subtract>
            <Cylinder radius={hole.outer_diameter / 2} height={PAD_THICKNESS} />
            <Cylinder radius={hole.hole_diameter / 2} height={PAD_THICKNESS} />
          </Subtract>
        </Translate>
      </Colorize>
    )
  }

  if (hole.shape === "circular_hole_with_rect_pad") {
    const padWidth = hole.rect_pad_width ?? 1
    const padHeight = hole.rect_pad_height ?? padWidth
    const rectRotation = hole.rect_ccw_rotation ?? 0
    const holeOffsetX = hole.hole_offset_x ?? 0
    const holeOffsetY = hole.hole_offset_y ?? 0

    const padSolid = rectRotation ? (
      <Rotate angles={[0, 0, degToRad(rectRotation)]}>
        <Cuboid
          size={[padWidth, padHeight, PAD_THICKNESS]}
          center={[0, 0, 0]}
        />
      </Rotate>
    ) : (
      <Cuboid size={[padWidth, padHeight, PAD_THICKNESS]} center={[0, 0, 0]} />
    )

    const drillSolid =
      holeOffsetX !== 0 || holeOffsetY !== 0 ? (
        <Cylinder
          radius={hole.hole_diameter / 2}
          height={DRILL_CUT_HEIGHT}
          center={[holeOffsetX, holeOffsetY, 0]}
        />
      ) : (
        <Cylinder radius={hole.hole_diameter / 2} height={PAD_THICKNESS} />
      )

    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[hole.x, hole.y, 0]}>
          <Subtract>
            {padSolid}
            {drillSolid}
          </Subtract>
        </Translate>
      </Colorize>
    )
  }

  if (hole.shape === "pill") {
    const width = hole.outer_width
    const height = hole.outer_height
    const holeWidth = hole.hole_width ?? 0.8
    const holeHeight = hole.hole_height ?? 0.8
    const rotation = hole.ccw_rotation ?? 0

    const pillBody = (
      <Subtract>
        {renderPillGeometry(width, height, PAD_THICKNESS)}
        {renderPillGeometry(
          holeWidth,
          holeHeight,
          rotation ? DRILL_CUT_HEIGHT : PAD_THICKNESS,
        )}
      </Subtract>
    )

    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[hole.x, hole.y, 0]}>
          {rotation ? (
            <Rotate angles={[0, 0, degToRad(rotation)]}>{pillBody}</Rotate>
          ) : (
            pillBody
          )}
        </Translate>
      </Colorize>
    )
  }

  if (hole.shape === "oval") {
    const width = hole.outer_width
    const height = hole.outer_height
    const holeWidth = hole.hole_width ?? width * 0.5
    const holeHeight = hole.hole_height ?? height * 0.5
    const rotation = hole.ccw_rotation ?? 0

    const ovalBody = (
      <Subtract>
        {renderOvalGeometry(width, height, PAD_THICKNESS)}
        {renderOvalGeometry(holeWidth, holeHeight, DRILL_CUT_HEIGHT)}
      </Subtract>
    )

    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[hole.x, hole.y, -0.005]}>
          {rotation ? (
            <Rotate angles={[0, 0, degToRad(rotation)]}>{ovalBody}</Rotate>
          ) : (
            ovalBody
          )}
        </Translate>
      </Colorize>
    )
  }

  if (
    hole.shape === "pill_hole_with_rect_pad" ||
    hole.shape === "rotated_pill_hole_with_rect_pad"
  ) {
    const padWidth = hole.rect_pad_width
    const padHeight = hole.rect_pad_height
    const rectRotation =
      (hole as { rect_ccw_rotation?: number }).rect_ccw_rotation ?? 0
    const holeRotation =
      hole.shape === "rotated_pill_hole_with_rect_pad"
        ? (hole.hole_ccw_rotation ?? 0)
        : 0
    const holeOffsetX = hole.hole_offset_x ?? 0
    const holeOffsetY = hole.hole_offset_y ?? 0

    const padSolid = rectRotation ? (
      <Rotate angles={[0, 0, degToRad(rectRotation)]}>
        <Cuboid
          size={[padWidth, padHeight, PAD_THICKNESS]}
          center={[0, 0, 0]}
        />
      </Rotate>
    ) : (
      <Cuboid size={[padWidth, padHeight, PAD_THICKNESS]} center={[0, 0, 0]} />
    )

    const rawHole = renderPillGeometry(
      hole.hole_width,
      hole.hole_height,
      DRILL_CUT_HEIGHT,
    )
    const rotatedHole = holeRotation ? (
      <Rotate angles={[0, 0, degToRad(holeRotation)]}>{rawHole}</Rotate>
    ) : (
      rawHole
    )
    const positionedHole =
      holeOffsetX !== 0 || holeOffsetY !== 0 ? (
        <Translate offset={[holeOffsetX, holeOffsetY, 0]}>
          {rotatedHole}
        </Translate>
      ) : (
        rotatedHole
      )

    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[hole.x, hole.y, -0.005]}>
          <Subtract>
            {padSolid}
            {positionedHole}
          </Subtract>
        </Translate>
      </Colorize>
    )
  }

  if (hole.shape === "hole_with_polygon_pad") {
    const points = (hole.pad_outline ?? []).map(
      ({ x, y }) => [x, y] as [number, number],
    )
    if (points.length < 3) return null

    const padRotation = hole.ccw_rotation ?? 0
    const holeOffsetX = hole.hole_offset_x ?? 0
    const holeOffsetY = hole.hole_offset_y ?? 0

    const polygonPad = (
      <Translate offset={[0, 0, -PAD_THICKNESS / 2]}>
        <ExtrudeLinear height={PAD_THICKNESS}>
          <Polygon points={points} />
        </ExtrudeLinear>
      </Translate>
    )
    const rotatedPad = padRotation ? (
      <Rotate angles={[0, 0, degToRad(padRotation)]}>{polygonPad}</Rotate>
    ) : (
      polygonPad
    )

    let drillCut: any
    if (hole.hole_shape === "oval") {
      drillCut = renderOvalGeometry(
        hole.hole_width ?? 0.5,
        hole.hole_height ?? 0.5,
        DRILL_CUT_HEIGHT,
      )
    } else if (
      hole.hole_shape === "pill" ||
      hole.hole_shape === "rotated_pill"
    ) {
      const innerPill = renderPillGeometry(
        hole.hole_width ?? 0.5,
        hole.hole_height ?? 0.5,
        DRILL_CUT_HEIGHT,
      )
      const holeCcw =
        (hole as { hole_ccw_rotation?: number }).hole_ccw_rotation ??
        padRotation
      drillCut =
        hole.hole_shape === "rotated_pill" && holeCcw ? (
          <Rotate angles={[0, 0, degToRad(holeCcw)]}>{innerPill}</Rotate>
        ) : (
          innerPill
        )
    } else {
      const diameter = hole.hole_diameter ?? 0.5
      drillCut = <Cylinder radius={diameter / 2} height={DRILL_CUT_HEIGHT} />
    }

    const positionedDrill =
      holeOffsetX !== 0 || holeOffsetY !== 0 ? (
        <Translate offset={[holeOffsetX, holeOffsetY, 0]}>{drillCut}</Translate>
      ) : (
        drillCut
      )

    return (
      <Colorize color={color} material={componentMaterials.copper}>
        <Translate offset={[hole.x, hole.y, -0.005]}>
          <Subtract>
            {rotatedPad}
            {positionedDrill}
          </Subtract>
        </Translate>
      </Colorize>
    )
  }

  throw new Error("Shape not supported: " + (hole as { shape: string }).shape)
}
