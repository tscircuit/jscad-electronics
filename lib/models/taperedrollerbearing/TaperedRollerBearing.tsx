import type { TaperedRollerBearingModelPropsInput } from "@tscircuit/modelprinter"
import { Colorize, Custom } from "jscad-fiber"
import { indexedMeshToGeom3 } from "../../mechanical/indexedMeshToGeom3"
import { createTaperedRollerBearingMesh } from "./mesh"

export type TaperedRollerBearingProps = TaperedRollerBearingModelPropsInput & {
  color?: string
}

export function createTaperedRollerBearingGeom(
  input: TaperedRollerBearingModelPropsInput = {},
) {
  return indexedMeshToGeom3(createTaperedRollerBearingMesh(input))
}

export function TaperedRollerBearing({
  color,
  ...props
}: TaperedRollerBearingProps) {
  const { parts } = createTaperedRollerBearingMesh(props)
  return (
    <>
      {parts.map((part) => (
        <Colorize key={part.name} color={color ?? part.color}>
          <Custom geometry={indexedMeshToGeom3(part.mesh)} />
        </Colorize>
      ))}
    </>
  )
}

export { createTaperedRollerBearingMesh } from "./mesh"
export type {
  TaperedRollerBearingMesh,
  TaperedRollerBearingMeshPart,
} from "./mesh"
