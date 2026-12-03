# Scene redesign v2 — read fully (overrides the scene rules in AGENT_BRIEF.md)

## Why
The user rejected the first-generation 3D scenes: «too many details, looks cheap, not clear, doesn't read as ONE object that animates, I want the essence of each lab — beautiful, comfortable, minimal». The reference for the new look is the rewritten **`labs/lab1.js`** (open it, it is ~130 lines) built on the new helper **`morph.js`**. Match that language exactly.

## Scroll model (changed)
Normal page scroll again. The stage is fixed; scrolling scrubs the scene timeline continuously (`S.form` goes 0 → N−1 as the user scrolls through the N steps). Step text appears/disappears (handled by `core3d.js`). You do not touch any of that.

## The design language (non-negotiable)
1. **One hero object made of identical rounded blocks** (`THREE.InstancedMesh`, ≈150 blocks) that **morphs** from one formation to the next, one formation per step. Nothing else "moves in" from nowhere: if something appears, it is made of the same blocks (spare blocks fly in from far away).
2. **Calm palette**: graphite blocks + ONE accent colour of the lab (+ at most one secondary colour per step; red only for attack/risk/loss, green/mint only for protected/ok). Use `mix(GRAPHITE, accent, 0.55–0.7)` for tinted blocks and `g` (glow multiplier) between 1.0 and 1.7 only for the single thing the step is about. Never `g` > 2.0 (bloom blows out). No additive "neon" meshes, no particle clouds, no glow sprites.
3. **Few labels**: at most 2 per step, each ≤ 3 words (`m.label(step, text, [x,y,z])`, optional class `'val'` for a big number). Colour a label with `l.element.style.setProperty('--c', '#hex')`.
4. **Thin line elements are allowed but sparse**: `thinRing`, `thinRect`, `thinBox`, `thinLine` (≤ 25 line objects in the whole scene, opacity ≤ 0.6). They are diagram strokes (boundaries, links, axes), never decoration.
5. **Big, simple, readable forms**: cube, ring, columns, grid, stack, dome, bar chart. The hero fits inside x ∈ [−2.6, 2.6], y ∈ [−2.3, 2.4]. Leave empty space around it.
6. **Slow and smooth**: no fast jitter, no flashing. Ambient motion = the gentle swing built into `m.apply` plus at most one time-driven highlight wave (see `colorFn` in lab1.js, the PDCA light sweep).
7. **Every step has one clear idea** that matches the step's HTML text. If you look at a single frame, you should understand in 2 seconds what is being shown.
8. Do NOT show data details (names of 12 assets etc.) in 3D; details live in the HTML text and tables. 3D shows the **structure of the idea** (e.g. heights = scores, colours = categories, distance = trust).

## API (morph.js + core3d.js) — see lab1.js for working code
```js
import { startLab, lerp, clamp01, seg, bell, smooth, fade, THREE } from '../core3d.js';
import { createMorph, createFloor, shapes, merge, move, paint, rotateY, rotateX, scaleBy, resize, mix, GRAPHITE,
         thinRing, thinRect, thinBox, thinLine } from '../morph.js';
startLab({ camZ: 11, halfWidth: 2.7, create({ stage }) {
  const m = createMorph({ stage, count: 150 });               // 150 identical blocks
  const floor = createFloor(stage, { y: -2.2, color: ACCENT }); // soft light under the object
  m.add(items, hiddenFn);   // add formation k (items.length ≤ count; the rest are hidden at positions from hiddenFn(i))
  m.label(k, 'Text', [x, y, z], 'min' | 'val');                // label visible near step k
  // per frame:  m.apply(S.form, t, { colorFn?(i, c, A, B, e) })  — c is {r,g,b} you may multiply (waves, failures)
  return { S0: { form: 0, /* extra scalars */ }, apply(S, t) {…}, timeline(tl, { S, K, D, camera, stage }) {
     for (let k = 1; k <= N - 1; k++) tl.add(S, { form: [k - 1, k], duration: D }, K(k - 1));   // + extra tweens
  } };
}});
```
- Item = `{ p:[x,y,z], s: scale (1 = block edge 0.34), c: hex|null, g: glow, a: angle?, …extra fields }`. Generators in `shapes`: `cube(nx,ny,nz,gap)`, `ring(n,r,{axis:'z'|'y'|'x', phase})`, `rings([{n,r}])`, `sphere(n,r)`, `stack(layers,nx,nz,gap,layerGap)`, `columns(heights,gap)`, `col(x,z,h,gap,{y0,id})`, `grid(nx,nz,gap,{y})`, `scatter(n,center,spread,seed)`, `line(n,from,to)`. Helpers: `merge(...)`, `move(items,[dx,dy,dz])`, `scaleBy`, `resize(items,s)`, `paint(items,(x,i)=>({c,g,s,p}))`, `rotateY/rotateX(items,rad)`, `mix(hexA,hexB,t)`.
- **Index continuity matters**: instance i keeps its identity across formations — block i of formation k morphs into block i of formation k+1. Order your items so that the morph looks meaningful (e.g. the blocks of one asset keep the same indices in every formation). Items beyond the list are hidden (scale 0) at `hiddenFn(i).p`.
- The number of `m.add(...)` calls MUST equal the number of `.step` elements in the lab's HTML (it is the step count). Extra scalar state (e.g. `S.fail`, `S.shield`) goes into `S0`, is tweened in `timeline`, and is applied in `apply` (pure function of S and t — no accumulation, no `Math.random()` inside `apply`).
- Time-driven highlights: use `colorFn` (multiply the colour of chosen instances by a smooth function of `t`) — look at the PDCA sweep in lab1.js.
- Moving things along a line (data flow): use a few spare blocks whose position is computed in a formation or derived in `colorFn`-free way; prefer formations (static positions per step) over per-frame physics.
- `window.__lab` offers `go(k,{instant:true})` — useful only for manual checks.

## Per-lab "essence" (formation story). Keep the HTML step count/titles; match each formation to the step text.
Accent colours: lab2 mint `0x7ff0d0`, lab3 coral `0xff7a8a`, lab4 violet `0xa58bff`, lab5 blue `0x6aa8ff`, lab6 amber `0xffb86b`. Secondary: steel `0x8aa3b3`, red `0xff5a6a`.

**Lab 2 — inventory & classification (10 steps).** Hero: the organization cube → 12 assets as 12 **columns** whose **height = C+I+A** (3 tinted segments per column: C, I, A), recoloured by category. Story: 0 cube · 1 cube with accent corners · 2 cube splits into 6 small clusters on a ring (6 types, one tint each; 12 asset tokens) · 3 the 12 tokens line up (owners/places = one label «12 актив · 6 түр») · 4 columns rise: heights = scores, segment tints C/I/A · 5 recolour by category (high coral-ish/accent, medium amber, low mint) with label «11 жоғары · 1 орташа» · 6 thin lines connect column tops (dependencies from `labs/data.js` `links`) · 7 failure of A06: a red wave travels along the links (time-driven `colorFn` with a `S.fail` scalar spreading by graph distance) · 8 protection: the 11 high columns get a glowing cap block each · 9 columns sort by height into a clean bar chart. Keep the `lab:focus` listener from the old scene: the column with that asset id lifts and glows.

**Lab 3 — threat model (12 steps).** Hero: the system as a cube inside a thin boundary box. Story: 0 cube · 1 thin boundary box appears around it; external entities = 2 small groups outside · 2 the cube splits into 5 component groups (web, app, DB, log, users) connected by thin flow lines · 3 three thin vertical rects = trust boundaries between groups · 4 three attacker blocks (large, red tint, different distances/tints) · 5 six glowing blocks in a ring (STRIDE) with single-letter labels S T R I D E · 6 twelve small red threat blocks sit on flows/boundaries, label «12 қауіп» · 7 one threat: 4 glowing blocks along a path attacker→asset (the chain) · 8 hero becomes a 3×3 **risk matrix of columns** (height = number of threats in the cell, colour by risk) · 9 the top-5 columns glow, others dim · 10 those columns get a green cap (measures) · 11 back to the cube, wrapped by a thin sphere (shield).

**Lab 4 — identity & access (12 steps).** Hero: a **role × resource matrix** (6 roles × 5 resources) of columns, height = number of granted operations (0–6). Story: 0 cube · 1 three thin gate rects in a row; blocks stream through (identify → authenticate → authorize) · 2 six role towers on a ring (6 tints) · 3 five resource blocks (large) at the centre · 4 six operation blocks around · 5 the flat 6×5 grid of cells appears dim · 6 columns rise = permissions (from `labs/lab4-data.js`) · 7 two conflicting columns joined by a red thin line (separation of duties) · 8 privileged roles get a violet cap (MFA/PAM) · 9 one account lifecycle ring (joiner→mover→leaver) with a travelling highlight · 10 five event blocks flow into a ledger column (audit log) · 11 three test users: 2 mint (allowed) + 2 red (denied) blocks.

**Lab 5 — network architecture (12 steps).** Hero: 30 workstations + 5 servers as a grid, then split into 6 zones. Story: 0 cube · 1 flat network: a 6×6 flat grid + 5 steel server blocks + 1 admin block · 2 infection: red wave spreads over the whole grid (time-driven by distance from a corner; `S.infect`) · 3 the grid splits into 6 zone islands at different heights (thin rect plates under them) · 4 seven device blocks (large, distinct tints: router, L3, firewall, WAF, VPN, IDS/IPS, log) sit at the island junctions · 5 default deny: thin gate frames between zones; a few mint blocks pass, a few red blocks stop before the gate · 6 admin path: a mint thin line + admin block reaching the management island only through the VPN block · 7 remote employee and contractor: two thin lines of different length/tint · 8 second thin uplink + log collector link · 9 attack 1: red starts in the DMZ island and is contained there (wave limited to the island) · 10 attacks 2–3 contained likewise (user island / admin account blocked at VPN) · 11 calm segmented structure.

**Lab 6 — continuity (12 steps).** Hero: three process towers and a time axis. Story: 0 cube · 1 three towers (3 processes) with a base row of supporting-system blocks · 2 outage impact: each tower grows a red cap that rises with `S.outage` (2/8/24/72 h) · 3 the blocks become a horizontal **time axis**: incident marker (red), RPO window to its left (amber blocks), RTO span to its right (accent blocks), MTPD limit (tall white block) · 4 three such rows (one per system) with ticks showing consistency (mint caps) · 5 vault **3-2-1**: three stacks in a triangle, two tints, one isolated far away with a thin ring · 6 protection: lock caps (mint) + one blocked red block · 7–9 scenarios: the cube takes a red hit and restores via a sweep (`S.restore`) — power / server (7), network / ransomware (8), accidental deletion + priority order lighting up three towers in sequence (9) · 10 exercise: a row of blocks as a timeline with 3 measured marks · 11 whole cube with a mint check cap.

## What to change / not change
- Rewrite ONLY `labs/lab{N}.js` (the old version is archived in `_legacy/scenes_v1/`). You may add a few label rules to `lab{N}.css` (scoped by `body[data-lab="N"]`) if needed.
- Do NOT edit `core3d.js`, `morph.js`, `lab.css`, lab1 files, other labs, `*-ui.js`, reports, HTML — except: if the HTML step text clearly contradicts the new visuals, you may edit that step's wording in `lab{N}.html` (keep step count, `data-title`, Kazakh, ≤ 45 words) and note it in NOTES.
- Run: `node --input-type=module --check < labs/lab{N}.js` (use `cmd /c` on this machine), `node tools/check_lab.mjs N`, and a self-review against the rules above (count blocks, colours, labels per step, line objects). Append a section "Scene v2" to `NOTES_lab{N}.md` listing the formation per step and any deviations.
