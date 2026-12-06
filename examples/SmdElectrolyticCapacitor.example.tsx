import { JsCadView } from "jscad-fiber"
import { Footprinter3d } from "../lib/Footprinter3d"
import { ExtrudedPads } from "../lib/ExtrudedPads"

// JLCPCB's land pattern for a 6.3 x 5.4mm aluminium can.
const footprint = "cap_p5.3398mm_pw3.5mm_ph1.2mm_h5.4mm_polarized"

export default () => {
  return (
    <JsCadView zAxisUp showGrid>
      <Footprinter3d footprint={footprint} />
      <ExtrudedPads footprint={footprint} />
    </JsCadView>
  )
}
