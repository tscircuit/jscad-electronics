import { expect, test } from "bun:test"
import "../fixtures/png-matcher"
import { renderContactSheet } from "../helpers/render-contact-sheet"
import { probeFor } from "./footprint-probes"

test("lcc six-view body coverage", async () => {
  await expect(
    await renderContactSheet(probeFor("lcc"), "back"),
  ).toMatchPngSnapshot(import.meta.path)
}, 30000)
