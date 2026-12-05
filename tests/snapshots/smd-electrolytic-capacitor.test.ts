import { test, expect } from "bun:test"
import "../fixtures/png-matcher"
import { renderContactSheet } from "../helpers/render-contact-sheet"

// JLCPCB's land pattern for a 6.3 x 5.4mm aluminium can. The pads are the only
// description of the part, and they used to be drawn as a chip.
test("cap_p5.3398mm_pw3.5mm_ph1.2mm_h5.4mm_polarized", async () => {
  const pngBuffer = await renderContactSheet(
    "cap_p5.3398mm_pw3.5mm_ph1.2mm_h5.4mm_polarized",
  )
  await expect(pngBuffer).toMatchPngSnapshot(import.meta.path)
}, 30000)
