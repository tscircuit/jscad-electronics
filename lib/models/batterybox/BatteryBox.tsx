import type { BatteryBoxModelPropsInput } from "@tscircuit/modelprinter"
import { Colorize, Custom } from "jscad-fiber"
import { indexedMeshToGeom3 } from "../../mechanical/indexedMeshToGeom3"
import { createBatteryBoxMesh } from "./mesh"

export type BatteryBoxProps = BatteryBoxModelPropsInput & {
  color?: string
}

export function createBatteryBoxGeom(input: BatteryBoxModelPropsInput = {}) {
  return indexedMeshToGeom3(createBatteryBoxMesh(input))
}

export function BatteryBox({ color, ...props }: BatteryBoxProps) {
  const { parts } = createBatteryBoxMesh(props)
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

export { createBatteryBoxMesh } from "./mesh"
export type { BatteryBoxMesh, BatteryBoxMeshPart } from "./mesh"
