# Images to generate

Save each image into `public/images/` under the **exact filename** listed. The site picks it up
automatically: until a file exists, that spot shows the drawn SVG placeholder.

All prompts are written to match the look of your two comparison photos
(`compare-former-white.jpeg` / `compare-former-green.jpeg`). If your AI tool accepts a reference
image, attach `compare-former-white.jpeg` as a **style reference** for every image below. That keeps
the ceramic, the grey-blue base band and the lighting consistent.

**Add this to the end of every prompt (or put it in the negative prompt field):**

> No human hands, no people, no worn gloves, no text, no logos, no watermark. Exactly five fingers
> and one thumb, anatomically correct proportions, no extra or fused fingers. Photorealistic product
> photography, not a 3D render, not an illustration.

---

## 1. Hero image: done

The hero now uses your `cement-bg.jpeg` backdrop with the cut-out `hero-ceramic-former.png`, so no
hero image needs generating. (`hero-former.jpg` is no longer used.)

---

## 2. "Four things" closer look: five views

The picture on the right changes with each item, so this section needs **five** images: one overview
and one per item. Save them in `public/images` with these names and they appear by themselves
(restart or refresh the site). Any view without a file keeps using the stand-in former.

| File | Opens with | What it shows |
|---|---|---|
| `former-view-overview.webp` | Nothing open yet | One upright former, palm forward, centred (its fingers peek into the hero) |
| `former-view-coating.webp` | Coating | Cutaway of the coating layer over the ceramic |
| `former-view-finish.webp` | Surface finish | Macro of the fingertips, light raking across the surface |
| `former-view-shape.webp` | Shape and length | Full side profile, thumb towards the camera |
| `former-view-material.webp` | Raw material | Low angle on the open cuff, showing the raw ceramic edge |

**All five:** 2000 x 2400 px portrait (5 : 6), **transparent background**, WebP or PNG. Same former,
same warm-white ceramic, same grey-blue band. Soft window light from the **right**. No floor, table or
cast shadow. The overview and shape views keep about 11% clear space at the top and bottom. Close-ups may run off
the top or bottom edge (the page fades those edges), but never off the left or right.

Attach `hero-ceramic-former.png` as the reference for every one. If the tool cannot export a
transparent background, ask for a plain flat mid-grey one and cut it out afterwards.

**Overview**
> Studio product photograph of one warm-white matte ceramic glove former, perfectly upright and
> centred, palm facing the camera, fingers pointing straight up, with a thin grey-blue glazed band at
> the cuff. Whole former visible from fingertips to base, soft light from the right, crisp detail on
> the fingertips, isolated on a transparent background.

**Coating**
> Extreme close-up of the palm and lower fingers of a warm-white ceramic glove former, turned 30
> degrees. A clean curved section of the smooth outer coating is cut away to reveal the slightly
> rougher ceramic body beneath, the edge of the coating clearly visible as a thin, even layer. Soft
> light from the right catching that edge, technical product cutaway, isolated on a transparent background.

**Surface finish**
> Macro photograph looking up along the fingertips of a warm-white ceramic glove former, 45 degree
> angle, two fingertips in sharp focus. Low light raking from the right reveals the fine satin
> semi-glazed texture, with a soft highlight running along each finger. Isolated on a transparent background.

**Shape and length**
> Full-length side profile of a warm-white ceramic glove former, rotated 90 degrees with the thumb
> towards the camera, showing the natural curve of the fingers, the wrist and the long cuff with its
> grey-blue band. Whole former visible, upright, tilted 10 degrees, soft light from the right,
> isolated on a transparent background.

**Raw material**
> Low-angle close-up of the open base of a warm-white ceramic glove former lying at a diagonal, looking
> into the hollow cuff. The unglazed rim shows the dense, fine-grained ceramic wall and its thickness,
> with the grey-blue glazed band just behind it. Soft light from the right, isolated on a transparent background.

Check these against a real Gotaj former before publishing, especially the coating cutaway and the rim.

---

## 3. Product cards (range grid)

All cards share one setup so the grid looks like one photo shoot:

| | |
|---|---|
| Size / ratio | 1200 × 1200 px (1 : 1, square) |
| Shared setup | Start each card prompt with the block below |

**Shared opening for every card prompt:**

> Photorealistic studio product photograph of a single ceramic glove former (a hand-shaped industrial
> mould for dipping gloves), standing upright, centred, palm facing the camera, on a seamless warm
> beige paper background (#efe2d4) with a soft lighter glow behind it (#f7ede3). A narrow dark brown
> glazed band at the base. Soft overhead softbox light, gentle contact shadow under the base. 85mm
> lens, f/8, the whole former in sharp focus, filling about 75% of the frame height, centred with
> even margins.

Then add the line for that card:

| File | Card | Add to the shared opening |
|---|---|---|
| `former-examination.jpg` | Examination glove former | White matte porcelain. Short wrist-length cuff. Straight fingers, slightly apart. Simple, clean silhouette. |
| `former-surgical.jpg` | Surgical glove former | White glossy glazed porcelain. Anatomical shape: fingers gently curved forward in a natural relaxed pose, thumb angled inward. Medium-length cuff with a slight flare. |
| `former-electrical.jpg` | Electrical glove former | White matte porcelain. Bulky, thicker fingers and palm. Long gauntlet cuff reaching to the elbow, wider at the opening. |
| `former-household.jpg` | House glove former | White semi-gloss porcelain. Long forearm cuff with a raised rolled rim near the opening. Finely textured grip pattern on the palm and fingertips. |
| `former-pvc.jpg` | PVC / vinyl glove former | Bright white high-gloss glazed porcelain with a smooth mirror-like reflection. Straight fingers held close together. Wrist-length cuff. |
| `former-industrial.jpg` | Industrial former, ambidextrous or hand-specific | Warm cream-beige unglazed ceramic (#dccab1). Ambidextrous flat hand shape with the thumb in the same plane as the palm. Long sturdy cuff. |
| `former-long-cuff.jpg` | Long-cuff chemical former | White matte porcelain. Extra-long straight forearm extending well past the elbow line, so the whole former is tall and slender. Fingers slightly apart. |
| `former-finger-cot.jpg` | Finger cot former | Replace "a single ceramic glove former" with: a neat row of five small finger-shaped cream-beige ceramic formers (rounded tips, about 8 cm tall) standing upright side by side on a narrow dark brown ceramic bar. |
| `former-textured.jpg` | Textured grip former | White matte porcelain. Raised diamond-pattern grip texture moulded across the whole palm and all fingers, clearly visible in raking side light. |
| `former-custom.jpg` | Custom shape former | Cream-beige ceramic (#dccab1). Unusual made-to-order shape: a three-finger work-mitt former, with the thumb, index finger and the other three fingers joined into one section. |

---

## Optional: process photos

The four process steps use the project's original stock photos (cups, a pottery wheel, plates, a
factory). If you want them on-brand too, use these prompts at **2160 × 1000 px (about 2.15 : 1)**
and save them over the existing files:

| File | Step | Prompt |
|---|---|---|
| `process-3.jpg` | 1. Send drawing or sample | Overhead photograph of a wooden workshop table with a technical pencil drawing of a glove former on paper, a ruler, calipers and a white ceramic hand former lying beside it. Warm window light, muted earthy tones. |
| `process-2.jpg` | 2. Modelling | Close photograph of a ceramicist's hands smoothing a plaster mould of a hand former on a workbench, plaster dust in the air, warm side light, shallow depth of field, earthy brown tones. |
| `former-3.jpg` | 3. Sample and line trial | A short row of white ceramic glove formers mounted on a steel bar in a glove dipping line, just lifted out of a tank of cream latex, glistening wet coating, industrial factory background softly blurred, warm tones. |
| `process-4.jpg` | 4. Sign-off, then production | Wide photograph of a glove factory production line with hundreds of ceramic hand formers moving on a chain conveyor, warm light, slight haze, rich brown and amber tones, documentary style. |

(For the process photos only, drop "No human hands" from the closing negative text for step 2.)
