import type { TSlotWallBracketModelPropsInput } from "@tscircuit/modelprinter"
import { Colorize, Custom } from "jscad-fiber"
import { indexedMeshToGeom3 } from "../../mechanical/indexedMeshToGeom3"
import { createTSlotWallBracketMesh } from "./mesh"

export type TSlotWallBracketProps = TSlotWallBracketModelPropsInput & {
  color?: string
}

export function createTSlotWallBracketGeom(
  input: TSlotWallBracketModelPropsInput = {},
) {
  return indexedMeshToGeom3(createTSlotWallBracketMesh(input))
}

export function TSlotWallBracket({
  color = "#9aa4b0",
  ...props
}: TSlotWallBracketProps) {
  return (
    <Colorize color={color}>
      <Custom geometry={createTSlotWallBracketGeom(props)} />
    </Colorize>
  )
}

export { createTSlotWallBracketMesh } from "./mesh"
export type { TSlotWallBracketMesh } from "./mesh"
