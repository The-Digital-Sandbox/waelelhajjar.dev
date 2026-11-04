# Render prompts

Seven Nano Banana prompts for the device scenes. Each is a Higgsfield job that Wael approves individually: tick `[ ] Wael` under "Go" in the prompt file, then run it. Nothing here runs by itself.

After a render is approved: export it to `renders/`, measure the screen quad (see `../README.md`), write it into the sidecar, and leave everything else alone.

## Order

Cards first, then the standalones.

| # | Prompt | Serves |
|---|--------|--------|
| 1 | `spondula-apps-card.md` | `spondula-apps-card`, `spondula-apps-hero` |
| 2 | `spondula-web-card.md` | `spondula-web-card`, `spondula-web-hero` (laptop only) |
| 3 | `the-digital-sandbox-card.md` | `the-digital-sandbox-card`, `the-digital-sandbox-hero` |
| 4 | `thursday-phone-blank.md` | `thursday-card`, `thursday-hero` (blank bezel PNG with alpha at `renders/thursday-phone-blank.png`) |
| 5 | `phone-upright.md` | `phone-upright`: every lineup phone on the project pages |
| 6 | `laptop-open.md` | `laptop-open`: the lineup laptop on Spondula web |
| 7 | `spondula-web-pair.md` | standalone; no scene consumes it yet (the Spondula web lineup uses `phone-upright` and `laptop-open`) |

Heroes reuse their card's image, so their sidecars name the card's WebP; `thursday-hero` reuses the Thursday bezel. `phone-upright` and `laptop-open` are shared by every lineup scene of that type, so one render replaces them all. `crimson-desert-card`, `crimson-desert-hero`, `smaller-things-card` and `smaller-things-hero` have no render planned: their sidecars have `"image": null` and the CSS device stays.
