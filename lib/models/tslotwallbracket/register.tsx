import { tSlotWallBracketModelDefinitionSchema } from "@tscircuit/modelprinter"
import {
  defineModelRenderer,
  type ModelRendererRegistry,
} from "../../model-registry"
import { TSlotWallBracket } from "./TSlotWallBracket"

export const model = defineModelRenderer({
  name: "tslotwallbracket",
  schema: tSlotWallBracketModelDefinitionSchema,
  render: ({ fn, ...props }) => <TSlotWallBracket {...props} />,
  pads: "none",
})

export function register(registry: ModelRendererRegistry): void {
  registry.register(model)
}
