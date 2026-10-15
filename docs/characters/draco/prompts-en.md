# Draco — Image Prompts (Higgsfield)

English prompts for generating the **Draco** character assets. Item IDs match the Korean guide [`image-guide.md`](./image-guide.md) (e.g. `F1` ↔ `F1`).

## How to use

1. **Always attach a reference image.**
   - For `M1`–`M4`: attach the landing still (`media/landing.jpg`, the orange character at the top-left) as the style/character reference.
   - For everything else: attach your chosen `M1` (turnaround) or `M2` (front) as the reference.
2. **Build each prompt as: `BASE` + item prompt.** Copy the `BASE` block below, then append the item prompt.
3. Generate several variations and keep the one that best matches the reference.
4. Save with the file name shown next to each item.

---

## BASE (paste at the start of every prompt)

```
Draco, an original cute chubby baby dragon mascot character. Round orange-red body, very large round head (chibi proportions, head about as big as the body), big glossy blue eyes with white highlights, rosy pink cheeks, two small cream-colored horns, a pale cream belly, short stubby arms and legs with tiny rounded claws, a thick tail ending in a small bright flame, and small bat-like wings with orange frames and cream-colored membranes.
Style: soft 3D-rendered toy look, smooth matte-glossy surfaces, gentle subsurface glow, warm and friendly, exactly matching the attached reference image in colors, proportions and rendering style.
Lighting: soft studio light from the upper left, consistent across all images.
Background: fully transparent background (if transparency is not possible, a flat solid pure green #00FF00 background with no gradient). No ground, no floor, no cast shadow, no props, no text, no watermark, no signature.
Framing: 1024x1024 square, subject centered and large with about 10% margin, nothing cropped at the edges.
```

## PART RULES (append to every `F`, `S`, `H` prompt)

```
Isolated single body part only, as a separate game sprite asset for 2D cut-out animation. Show ONLY the described part; no other body parts, no head unless asked, no props. Where the part attaches to the body, finish the joint end with a smooth rounded cap that extends slightly, so it can be hidden under the body when rotated. Same scale and style as the reference character.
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

(`BASE` + `PART RULES` + item prompt)

**F1 · `front-torso.png`** ★
```
Front view of Draco's torso only: the round orange body with the pale cream belly. No head, no arms, no legs, no tail, no wings. Rounded sockets at the neck, shoulders and hips.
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
Draco's tail only, as seen from the front peeking out from behind the body to the lower right: thick at the base, curving up and outward, tapering toward the tip. No flame at the tip. Rounded base end.
```

**F7 · `tail-flame.png`** ★
```
Only the small flame that sits on the tip of Draco's tail: a cute stylized flame, bright yellow core, orange middle, red-orange outer edge, soft glow. No tail, nothing else.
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

(`BASE` + `PART RULES` + item prompt)

**S1 · `side-torso.png`** ★
```
Side view facing right of Draco's torso only: round orange body with the cream belly on the right side. No head, no limbs, no tail, no wings. Rounded sockets at the neck, shoulder, hip and tail base.
```

**S2 · `side-arm-near.png`** ★
```
Side view facing right of Draco's near arm only (the arm closest to the viewer), hanging down slightly forward, tiny rounded claws, rounded shoulder end.
```

**S3 · `side-arm-far.png`** ★
```
Side view facing right of Draco's far arm only (the arm on the far side of the body), slightly darker shading because it is further from the light, tiny rounded claws, rounded shoulder end.
```

**S4 · `side-leg-near.png`** ★
```
Side view facing right of Draco's near leg and foot only, short and stubby, foot pointing right, rounded hip end.
```

**S5 · `side-leg-far.png`** ★
```
Side view facing right of Draco's far leg and foot only, slightly darker shading, foot pointing right, rounded hip end.
```

**S6 · `side-tail.png`** ★
```
Side view of Draco's full tail only, extending to the left from a thick rounded base and curving gently upward toward a tapered tip. No flame at the tip.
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
Side view facing right of Draco's far wing only, spread and raised, partly as it would peek out from behind the body, slightly darker shading, rounded root end.
```

**S12 · `side-wing-far-down.png`**
```
Side view facing right of Draco's far wing only, swept downward, slightly darker shading, rounded root end.
```

---

## H — Heads and expressions

(`BASE` + `PART RULES` + `HEAD RULES` + item prompt)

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
