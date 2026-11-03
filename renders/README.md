# Renders

One image and one sidecar per scene, named after the scene's `data-scene` value.

## Schema

`renders/<scene>.json`:

```json
{ "image": "spondula-apps-card.webp", "width": 2880, "height": 1800,
  "screens": [ { "id": 0, "quad": [[0.41,0.18],[0.59,0.18],[0.59,0.82],[0.41,0.82]], "radius": 0.04 } ] }
```

- `quad` is the screen corners as fractions of the image, in order top-left, top-right, bottom-right, bottom-left. `null` means not measured yet and the CSS device stays.
- `radius` is the screen corner radius as a fraction of the screen width.
- `id` matches the `.screen[data-screen]` element in the scene.

## Measuring a quad

Measure on the full image, exactly as exported, never on a crop. Open the render in Preview, read each screen corner's pixel coordinates, and divide x by `width` and y by `height`. All four corners must be inside the image, so every render shows the complete device.

## How a render is placed

On cards and project heroes a rendered scene is full-bleed: it fills the card or hero box, and the image is drawn with `object-fit: cover; object-position: 50% 100%` (scaled to cover, centred horizontally, anchored to the bottom edge). The cut-off look on a card comes from this crop, not from the render. `composite()` maps each screen through the same transform: `scale = max(W / w, H / h)` for a scene box of `W x H` and an image of `w x h`, offset `(W - w * scale) / 2` across and `H - h * scale` down, then the normalised quad is mapped through that scale and offset. It re-places on resize.

Scenes marked `data-fit="device"` (the Thursday bezel, the lineup phones and laptops) are not full-bleed: they keep the width of the CSS device they replace and take the render's aspect ratio, so the cover crop is exact and nothing is cut.

Once rendered, the fallback `.phone`, `.laptop` and `.slot` in the scene are hidden (`css/device.css`).

## Swapping in a render

Drop `<scene>.webp` and `<scene>.json` into `renders/`. Nothing else changes. If either is missing, or the quad is `null`, the scene keeps its CSS device and gets `is-fallback`.

## Acceptance

- Screen content lands inside the bezel with no gap or overspill at 1440, 1100 and 390 px wide.
- Corners are rounded to match the device; the video or image stays sharp.
- No console output, with or without the render present.
- The page looks correct with the render missing.
- Image is WebP, under 400 KB, with the screen area blank.
