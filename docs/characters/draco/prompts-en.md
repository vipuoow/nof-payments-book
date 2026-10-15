# Draco — Image Prompts (Higgsfield)

English prompts for generating the **Draco** character assets. Item IDs match the Korean guide [`image-guide.md`](./image-guide.md) (e.g. `F1` ↔ `F1`).

## How to use

1. **Always attach a reference image.**
   - For `M1`–`M4`: attach the landing still (`media/landing.jpg`, the orange character at the top-left) as the style/character reference.
   - For front parts attach approved `M2`; for side parts attach approved `M3`. Also attach `M1` for identity consistency when useful. Master views must agree before part production.
2. **Approved design:** preserve the orange mascot with a PINK HEART-SHAPED tail tip and ONE PAIR OF SMALL BACK WINGS. No tail flame. Establish wing size and attachment points in M1, then keep them consistent in every view. Fire-breath/trick effects remain optional actions, never a tail redesign.
3. **Build each prompt as:** `BASE` + applicable scope rules + item prompt. For parts include `PART RULES` + `R1` + `R2`; for articulated production parts also include `R3`. Use the explicit front or side reference, not a random view from a turnaround.
4. Full-body and effect prompts must not override the isolated-part scope. `M1` is a multi-view reference sheet, not a single-part production canvas.
5. Generate several variations and keep the one that best matches the reference.
6. Save with the file name shown next to each item.

---

## BASE (paste at the start of every prompt)

```
Draco, an original cute chubby baby dragon mascot character. Round orange-red body, very large round head (chibi proportions, head about as big as the body), big glossy blue eyes with white highlights, rosy pink cheeks, two small cream-colored horns, a pale cream belly, short stubby arms and legs with tiny rounded claws, a thick tail ending in a small PINK HEART-SHAPED tip (NO flame), and one pair of small bat-like wings attached to the upper back, with orange frames and cream-colored membranes. Folded wings remain small behind the torso and do not obscure the face, belly or heart tail.
Style: soft 3D-rendered toy look, smooth matte-glossy surfaces, gentle subsurface glow, warm and friendly, exactly matching the attached reference image in colors, proportions and rendering style.
Lighting: soft studio light from the upper left, consistent across all images.
Background: fully transparent background (if transparency is not possible, a flat solid pure green #00FF00 background with no gradient). No ground, no floor, no cast shadow, no props, no text, no watermark, no signature.
Framing: 1024x1024 square. Full-body single-view masters have about 10% margin. Production parts MUST instead preserve the exact scale and location on the approved 1024x1024 assembly canvas; do not enlarge or recenter individual parts. A multi-view turnaround is a reference only, not the assembly canvas.
Scope priority: the anatomy above describes identity, NOT what must appear in every image. Item and part rules determine visible content. Never add the full character, heart tip or wings to an isolated part or effect unless explicitly requested.
```

## PART RULES (append to every `F`, `S`, `H` prompt)

```
Isolated single body part only, as a separate game sprite asset for 2D cut-out animation. Show ONLY the described part; no other body parts, no head unless asked, no props. Where the part attaches to the body, finish the joint end with a smooth rounded cap that extends slightly, so it can be hidden under the body when rotated. Same scale and style as the approved view-specific assembly reference. Keep the part at its original assembly coordinates, with the rest of the 1024x1024 canvas transparent. Do not crop, auto-fit or center-enlarge it. Complete concealed surfaces; no hollow sockets or cutaway holes.
```

---

## M — Master references (create first)

**M1 · `ref-turnaround.png`** ★
```
Character turnaround sheet of Draco in a neutral standing pose: four views side by side at the same scale and the same height line — front view, three-quarter view, side view facing right, back view. Wings folded. Arms slightly away from the body. Evenly spaced, no labels, no text.
```

**M2 · `ref-front.png`** ★
```
Full-body front view of Draco standing in a neutral pose, arms slightly away from the body, wings folded behind the back, tail curling out to the lower right behind the body, gentle smile.
```

**M3 · `ref-side.png`** ★
```
Full-body side view of Draco standing, facing right, wings folded, tail extending behind to the left, gentle smile.
```

**M4 · `ref-fly-side.png`** ★
```
Full-body side view of Draco flying to the right, wings fully spread upward, legs tucked slightly back, tail streaming behind, happy expression.
```

---

## F — Front-view body parts

(`BASE` + `PART RULES` + `R1` + `R2` + item prompt)

**F1 · `front-torso.png`** ★
```
Front view of Draco's torso only: the round orange body with the pale cream belly. No head, no arms, no legs, no tail, no wings. Continuous finished body surface under neck, shoulders and hips; no holes, sockets or baked shadows from removed limbs.
```

**F2 · `front-arm-left.png`** ★
```
Front view of Draco's left arm only (the character's left, appearing on the right side of the image), hanging straight down, tiny rounded claws, rounded shoulder end at the top.
```

**F3 · `front-arm-right.png`** ★
```
Front view of Draco's right arm only (the character's right, appearing on the left side of the image), hanging straight down, tiny rounded claws, rounded shoulder end at the top.
```

**F4 · `front-leg-left.png`** ★
```
Front view of Draco's left leg and foot only, short and stubby, tiny cream claws on the foot, rounded hip end at the top.
```

**F5 · `front-leg-right.png`** ★
```
Front view of Draco's right leg and foot only, short and stubby, tiny cream claws on the foot, rounded hip end at the top.
```

**F6 · `front-tail.png`** ★
```
Draco's tail only, as seen from the front peeking out from behind the body to the lower right: thick at the base, curving up and outward, tapering toward the tip. No heart attached in this tail-shaft asset; generate the separate heart using F7. No fire. Rounded base end.
```

**F7 · `tail-heart.png`** ★
```
Only the small pink heart-shaped tip attached to Draco's tail, preserving the approved heart silhouette, pink color and soft matte toy shading. Include a small concealed attachment overlap at the base. Place at the exact tail-end coordinates of the approved assembly canvas. No orange tail shaft, no fire, no glow, nothing else.
```

**F8 · `front-wing-left-folded.png`** ★
```
Front view of Draco's left wing only, folded close, small and tucked, orange frame with cream membrane, rounded root end where it attaches to the back.
```

**F9 · `front-wing-left-half.png`**
```
Front view of Draco's left wing only, half spread, orange frame with cream membrane, rounded root end where it attaches to the back.
```

**F10 · `front-wing-left-open.png`** ★
```
Front view of Draco's left wing only, fully spread wide and raised, orange frame with cream membrane, rounded root end where it attaches to the back.
```

**F11 · `front-wing-right-folded.png`** · **F12 · `front-wing-right-half.png`** · **F13 · `front-wing-right-open.png`**
```
Same as the matching left wing prompt (F8 / F9 / F10), but the right wing. Lighting still from the upper left.
```

---

## S — Side-view body parts (all facing right)

(`BASE` + `PART RULES` + `R1` + `R2` + item prompt)

**S1 · `side-torso.png`** ★
```
Side view facing right of Draco's torso only: round orange body with the cream belly on the right side. No head, no limbs, no tail, no wings. Continuous finished surface at neck, shoulder, hip and tail base, no holes or baked shadows from removed parts.
```

**S2 · `side-arm-near.png`** ★
```
Side view facing right of Draco's near arm only (the arm closest to the viewer), hanging down slightly forward, tiny rounded claws, rounded shoulder end.
```

**S3 · `side-arm-far.png`** ★
```
Side view facing right of Draco's far arm only (the arm on the far side of the body), same approved view-specific light and palette, not arbitrarily darkened, tiny rounded claws, rounded shoulder end.
```

**S4 · `side-leg-near.png`** ★
```
Side view facing right of Draco's near leg and foot only, short and stubby, foot pointing right, rounded hip end.
```

**S5 · `side-leg-far.png`** ★
```
Side view facing right of Draco's far leg and foot only, same approved view-specific lighting, foot pointing right, rounded hip end.
```

**S6 · `side-tail.png`** ★
```
Side view of Draco's full tail only, extending to the left from a thick rounded base and curving gently upward toward a tapered tip. No heart attached in this tail-shaft asset; generate the separate heart using F7. No fire.
```

**S7 · `side-wing-near-folded.png`** ★
```
Side view facing right of Draco's near wing only, folded against the back, orange frame with cream membrane, rounded root end.
```

**S8 · `side-wing-near-open.png`** ★
```
Side view facing right of Draco's near wing only, fully spread and raised high (top of a wing flap), orange frame with cream membrane, rounded root end.
```

**S9 · `side-wing-near-down.png`** ★
```
Side view facing right of Draco's near wing only, swept fully downward (bottom of a wing flap), orange frame with cream membrane, rounded root end.
```

**S10 · `side-wing-near-half.png`**
```
Side view facing right of Draco's near wing only, half spread, held horizontally, orange frame with cream membrane, rounded root end.
```

**S11 · `side-wing-far-open.png`** ★
```
Side view facing right of Draco's far wing only, spread and raised, draw the COMPLETE wing including normally occluded portions, not only the visible sliver, same approved view-specific lighting, rounded root end.
```

**S12 · `side-wing-far-down.png`**
```
Side view facing right of Draco's far wing only, swept downward, same approved view-specific lighting, rounded root end.
```

---

## H — Heads and expressions

(`BASE` + `PART RULES` + `R1` + `R2` + `HEAD RULES` + item prompt)

```
HEAD RULES: Draco's head only, including the two small horns. No neck below the chin except a short rounded neck cap. Same head size, shape and angle in every expression image; only the face changes.
```

**H1 · `front-head-neutral.png`** ★
```
Front view. Neutral friendly expression: open blue eyes with highlights, small gentle smile, pink cheeks.
```

**H2 · `front-head-happy.png`** ★
```
Front view. Very happy: eyes closed in upward curved arcs (^^), big open smile, pink cheeks glowing.
```

**H3 · `front-head-blink.png`** ★
```
Front view. Identical to the neutral face but with both eyes gently closed as flat curved lines (mid-blink), small smile.
```

**H4 · `front-head-angry.png`** ★
```
Front view. Angry but still cute: furrowed eyebrows angled down toward the center, narrowed eyes, mouth open showing small teeth in a grimace, cheeks flushed red.
```

**H5 · `front-head-displeased.png`** ★
```
Front view. Displeased and unimpressed: half-closed eyes glancing sideways, one eyebrow slightly raised, small pouting mouth pushed to one side.
```

**H6 · `front-head-firebreath.png`** ★
```
Front view. Mouth opened very wide as if about to breathe fire, eyes squeezed with effort. No fire in the image.
```

**H7 · `front-head-sparkle.png`**
```
Front view. Excited: big eyes filled with star-shaped sparkles, open happy smile.
```

**H8 · `front-head-surprised.png`**
```
Front view. Surprised: wide round eyes, small round open mouth, eyebrows raised.
```

**H9 · `front-head-tired.png`**
```
Front view. Exhausted: droopy half-closed eyes, small open mouth panting, a single sweat drop on the side of the head.
```

**H10 · `front-head-proud.png`**
```
Front view. Proud and smug: eyes closed, chin tilted slightly up, confident closed-mouth smile.
```

**H11 · `front-head-inhale.png`**
```
Front view. Taking a deep breath: cheeks puffed out round, mouth closed tight, eyes focused.
```

**H12 · `side-head-neutral.png`** ★
```
Side view facing right. Neutral friendly expression, small gentle smile.
```

**H13 · `side-head-firebreath.png`** ★
```
Side view facing right. Mouth opened very wide toward the right as if breathing fire, eyes squeezed with effort. No fire in the image.
```

**H14 · `side-head-angry.png`** ★
```
Side view facing right. Angry: furrowed eyebrow, narrowed eye, small teeth showing, flushed cheek.
```

**H15 · `side-head-happy.png`**
```
Side view facing right. Very happy: eye closed in an upward arc, big open smile.
```

**H16 · `side-head-displeased.png`**
```
Side view facing right. Displeased: half-closed eye, pouting mouth.
```

**H17 · `side-head-blink.png`**
```
Side view facing right. Identical to the side neutral face but with the eye closed (mid-blink).
```

**H18 · `side-head-inhale.png`**
```
Side view facing right. Cheeks puffed out, mouth closed tight, taking a deep breath.
```

---

## X — Effects (optional)

Fire effects are separate performance effects, NOT part of the tail. Keep the pink heart tail and small back wings unchanged in full-character fire poses. `fx-heart.png` is a decorative effect, not the rigged `tail-heart.png` asset.

(`BASE` lighting/background/framing rules apply; these are effects only, no character)

```
EFFECT RULES: Effect sprite only, no character. Cute stylized cartoon look matching the soft 3D toy style of the reference. Transparent background (or flat #00FF00).
```

**X1 · `fx-flame-puff.png`**
```
A single small puff of fire shaped like a rounded teardrop, bright yellow-white core, orange middle, red-orange edge, pointing to the right.
```

**X2 · `fx-flame-burst.png`**
```
A round burst of fire spreading outward in all directions, layered yellow, orange and red flame tongues.
```

**X3 · `fx-fire-ring.png`**
```
A circular ring made of swirling flames, empty in the center.
```

**X4 · `fx-fireball.png`**
```
A small glowing fireball, round, with a short flickering flame trail.
```

**X5 · `fx-smoke.png`**
```
A soft cartoon smoke cloud made of a few round puffy blobs, light gray with subtle shading.
```

**X6 · `fx-anger-mark.png`**
```
A cartoon anger mark: a red cross-shaped popping vein symbol, bold and cute.
```

**X7 · `fx-sweat.png`**
```
A single cartoon sweat drop, light blue, glossy, with a white highlight.
```

**X8 · `fx-sparkle.png`**
```
A four-pointed sparkle star, warm yellow, glossy, with a soft glow.
```

**X9 · `fx-heart.png`**
```
A small glossy pink heart, soft and rounded.
```

---

## P — Motion reference poses (optional)

All full-body poses retain the approved pink heart tail and small back wings. Fire-breathing and juggling do not replace the tail tip with fire.

(`BASE` only. Backgrounds are allowed here; these are references for animation, not sprites.)

**P1 · `pose-firebreath-side.png`**
```
Side view facing right: Draco leaning forward and breathing a long stream of cartoon fire to the right, wings half spread for balance, tail raised.
```

**P2 · `pose-angry-stomp.png`**
```
Front view: Draco stomping one foot angrily, fists clenched at the sides, angry face, a small puff of smoke from the nostrils, anger mark above the head.
```

**P3 · `pose-fire-trick.png`**
```
Front view: Draco proudly juggling three small fireballs above its head, happy sparkling eyes.
```

**P4 · `pose-poke-down.png`**
```
Three-quarter view from slightly above: Draco hovering with wings spread, leaning down and poking something below with one finger, displeased face.
```

**P5 · `pose-disapprove.png`**
```
Front view: Draco hovering with arms crossed, shaking its head, displeased half-closed eyes, pouting.
```

**P6 · `pose-fly-down.png`**
```
View from slightly above: Draco gliding downward with wings fully spread, body angled down, looking down curiously.
```

**P7 · `pose-perch.png`**
```
Front view: Draco sitting small and relaxed, wings folded, tail wrapped around its feet, calm happy face.
```

**P8 · `pose-tired-sit.png`**
```
Front view: Draco flopped down sitting, exhausted, arms limp, droopy eyes, sweat drop.
```

**P9 · `pose-happy-jump.png`**
```
Front view: Draco jumping in the air with both arms raised, wings spread, big happy smile.
```

**P10 · `pose-hatch.png`**
```
Front view: baby Draco hatching, popping its head and arms out of a cracked egg, wearing the broken top shell piece like a little hat, surprised and delighted expression, tiny shell fragments flying. Keep the approved pink heart tail and small back wings visible where natural.
```

---

## E — Egg (create early: users see the egg first and for at least a month)

The egg is a single rigid object, so it is not split into limbs. Crack stages are delivered as **crack-only overlays** that sit on top of `egg-base.png`. Every egg asset uses the same egg-specific 1024x1024 assembly canvas defined by `E1` (same position and scale, rest transparent), following the same registration rules as `R2`.

```
EGG RULES: A round egg belonging to Draco, in the same soft 3D toy rendering style as the reference. Cream base color with soft orange spots and one small pink heart mark. Upper-left lighting, transparent background (or flat #00FF00), no ground, no cast shadow, no character visible, no text. Keep the exact egg position and scale of the approved E1 canvas.
```

(`BASE` lighting/background rules + `EGG RULES` + item prompt. Ignore the character anatomy in `BASE`; no dragon appears in E1–E8.)

**E1 · `egg-base.png`** ★
```
The intact egg, slightly taller than wide, centered on the 1024x1024 canvas with about 15% margin. No cracks. This image defines the egg assembly canvas for E2–E8.
```

**E2 · `egg-crack-1.png`** ★
```
Crack overlay only: a single short crack line near the top of the egg, drawn exactly where it would sit on the approved E1 egg. Do NOT draw the egg body; everything except the crack line is transparent.
```

**E3 · `egg-crack-2.png`** ★
```
Crack overlay only: the crack from E2 extended into two or three branching lines across the upper half of the egg, matching E1 registration. Do NOT draw the egg body; everything else transparent.
```

**E4 · `egg-crack-3.png`** ★
```
Crack overlay only: cracks spreading across most of the egg as if about to burst, including the earlier lines from E2 and E3, matching E1 registration. Do NOT draw the egg body; everything else transparent.
```

**E5 · `egg-shell-top.png`** ★
```
Only the upper shell piece after hatching, broken along a zigzag edge, same pattern and colors as E1, positioned where it sat on the intact egg. Show the inner shell surface where visible.
```

**E6 · `egg-shell-bottom.png`** ★
```
Only the lower shell piece after hatching, a bowl shape with a zigzag rim, same pattern and colors as E1, with the complete inner surface visible so a baby dragon can sit inside.
```

**E7 · `egg-shell-bits.png`**
```
Several small broken shell fragments scattered loosely across the canvas, same colors and pattern as E1, each fragment clearly separated from the others.
```

**E8 · `egg-glow.png`**
```
Only a soft warm golden glow halo that would sit behind the E1 egg, fading smoothly to transparent. Do NOT draw the egg.
```


## R — Mandatory production rules (same IDs as image-guide.md §6)

These are image instructions and acceptance requirements, not a claim that an image generator exports a rig. Existing F/S whole limbs and H expression heads remain useful references, but are not sufficient for independent elbow, knee, eye and mouth control.

### R1 — Complete hidden surfaces
```text
Reconstruct all normally occluded surfaces of this part. Draw the complete attachment end, including a rounded overlap extension initially about 10–20% of part length, to be validated in the assembled rig. No hollow sockets, exposed cut surfaces, baked cast shadows from removed body parts, or pre-cut occlusion by another limb. Far-side parts must also be complete. Do not draw joint markers or metadata into the image.
```

### R2 — Shared assembly canvas and shading
```text
Use the approved front M2 or right-facing side M3 as the exact view-specific 1024x1024 assembly canvas. Preserve this part's original size, position, orientation, light direction and attachment coordinates. Make all other areas transparent. Do not center, enlarge, auto-crop or auto-fit the isolated part. Keep neutral joint posture consistent across related parts. Lighting from upper left; no arbitrary darkening of far limbs and no hard specular highlights that break under rotation. Preserve alpha and avoid colored fringe. Exact registration must be measured and corrected after generation, not assumed from this instruction.
```
Mirroring reverses lighting and asymmetric anatomy. A flipped asset is a placeholder until corrected and inspected, not an automatically accepted final asset. Green-background output requires verified removal and edge cleanup before production use.

### R3 — Articulated limb and facial assets

Produce each item as a separate image; replace placeholders before submitting. These filenames match the Korean guide. `view` = `front` / `side`; `side` = character-left/right for front, near/far for side. Only generate anatomically visible side-face features.

| Output filename | Item prompt appended after BASE + PART RULES + R1 + R2 |
|---|---|
| `{view}-upper-arm-{side}.png` | Only the upper arm, from rounded shoulder overlap to rounded elbow overlap. No forearm or hand. |
| `{view}-forearm-{side}.png` | Only the forearm, from rounded elbow overlap to wrist overlap. No upper arm or hand. |
| `{view}-hand-{side}-{pose}.png` | Only the hand with a short rounded wrist overlap. Pose: relaxed, open, or pointing; preserve scale and wrist registration. |
| `{view}-thigh-{side}.png` | Only the thigh with rounded hip and knee overlaps. No shin or foot. |
| `{view}-shin-{side}.png` | Only the shin with rounded knee and ankle overlaps. No thigh or foot. |
| `{view}-foot-{side}.png` | Only the foot and tiny cream claws with ankle overlap; no leg above ankle. |
| `{view}-tail-base.png` | Only the thick tail root segment with overlaps at both ends. |
| `{view}-tail-middle.png` | Only the middle tail segment with overlaps at both ends. |
| `{view}-tail-tip.png` | Only the tapered orange tail segment with overlap; omit the separately generated pink heart endpoint `tail-heart.png`. |
| `{view}-head-base.png` | Head shell with horns and cheeks, with eye, eyebrow and mouth areas restored to continuous skin. No visible eyes, eyebrows or mouth; no holes. |
| `{view}-eye-white-{side}.png` | Only the eye white at its approved position and size, no pupil or eyelid. |
| `{view}-pupil-{side}.png` | Only the blue iris and black pupil with reference highlights at the neutral eye position. No white or eyelid. |
| `{view}-eyelid-{side}-{state}.png` | Only the skin-colored eyelid for open, half, or closed state. Preserve exact eye registration; no eyeball baked in. |
| `{view}-eyebrow-{side}.png` | Only the eyebrow at its neutral reference position. |
| `{view}-mouth-{expression}.png` | Only mouth artwork for neutral, smile, or open expression at identical mouth anchor; no head or surrounding skin patch. |

For eye and mouth sprites, rounded limb-cap instructions do not apply; retain clean appropriate facial alpha edges. For limbs and facial sprites, the absence of other requested layers is intentional. Horns remain part of the head base in this delivery; separate them only if independent horn customization is requested.

### R4 — Assembly and acceptance (downstream, not an image-only prompt)

Deliver `assembly-front.png` and `assembly-side.png` from the actual layered assets; compare with approved M2/M3. Provide editable source layers and a measured `rig-map.json` containing part filename, view, parent, pivot, child attachment points, zIndex, verified angle limits and replacement-pose requirements. Use upper-left origin, pixels, x right/y down, clockwise positive rotation; include sourceRect for cropped derivatives. Include accessory anchors and masking order. Supply editable mesh/weights only where deformation requires them.

Validate idle, blink, wave, both-arms-up and sit in an executable preview. Test every approved joint limit for gaps, detached parts, layer errors, inconsistent lighting and expression registration. Walking/flying require additional validated clips, not an assumption that any action works. Record passed/needs-fix/unverified results in `acceptance.md`; do not invent successful validation.

**Higgsfield image generation supplies draft raster assets only.** Rig metadata, meshes, editable rig projects and runtime previews require separate authoring and inspection. Do not request a single generated picture containing PNGs, JSON and a working rig, and do not treat unmeasured images as production-ready.
