# Thursday phone, bezel only

Serves: Scene `thursday-card`: the card is the live chat canvas plus this composited bezel. Replaces `renders/thursday-phone-blank.png` (currently the old placeholder bezel, moved from `img/phone-blank.png`); `renders/thursday-card.json` already points at that path, and its quad must be re-measured when the new PNG lands.

## Scene

A single black smartphone standing perfectly upright, seen straight on from the front, filling the frame top to bottom with a small margin, on a transparent background. The screen is switched off and matte black and the bezel is the only thing visible. It is used at several scales, so the silhouette must be clean and crisp at every size.

## Ground colour

Transparent. Fallback if transparency is not available: `#07100C`, flat, with a faint green cast.

## Surface

None. No ground plane and no shadow, so the page ground shows through.

## Device

Modern slim black smartphone with thin even bezels, rounded corners and a small pill-shaped camera cut-out. Screen blank and black. No branding on the frame or back.

## Framing

Centred, upright, square to the camera, full device in frame, no crop. Portrait.

## Lighting

Low and even, a faint green rim on the right edge so the bezel reads against the near-black page, consistent with the `#07100C` ground. No reflections on the screen.

## Negative

No tilted phone, no on-screen text, no logos. Paste as the negative prompt: tilted phone, angled phone, leaning phone, rotated device, perspective skew, on-screen text, any text or lettering, logos, brand marks, other brands, Apple logo, people, hands, reflections on the screen, glare on the screen, UI on the screen, watermark.

## Model

Nano Banana

## Size

1600x3200 (1:2).

## Inputs

None. The screen is blank; the page supplies the live chat.

## Acceptance

- Screen blank and cleanly bounded.
- Device geometry plausible.
- Phone upright.
- Lighting consistent with the ground colour.
- Nothing in the scene that reads as another brand's product shot.
- Output: PNG with alpha, under 600KB.

## Go

[ ] Wael
