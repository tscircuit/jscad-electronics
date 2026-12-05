import { taperedRollerBearingModelDefinitionSchema } from "@tscircuit/modelprinter"
import {
  defineModelRenderer,
  type ModelRendererRegistry,
} from "../../model-registry"
import { TaperedRollerBearing } from "./TaperedRollerBearing"

export const model = defineModelRenderer({
  name: "taperedrollerbearing",
  schema: taperedRollerBearingModelDefinitionSchema,
  render: ({ fn, ...props }) => <TaperedRollerBearing {...props} />,
  pads: "none",
})

export function register(registry: ModelRendererRegistry): void {
  registry.register(model)
}
