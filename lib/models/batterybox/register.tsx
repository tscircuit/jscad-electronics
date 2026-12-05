import { batteryBoxModelDefinitionSchema } from "@tscircuit/modelprinter"
import {
  defineModelRenderer,
  type ModelRendererRegistry,
} from "../../model-registry"
import { BatteryBox } from "./BatteryBox"

export const model = defineModelRenderer({
  name: "batterybox",
  schema: batteryBoxModelDefinitionSchema,
  render: ({ fn, ...props }) => <BatteryBox {...props} />,
  pads: "none",
})

export function register(registry: ModelRendererRegistry): void {
  registry.register(model)
}
