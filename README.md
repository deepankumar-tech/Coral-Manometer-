# Coral Manometer

An interactive **HTML5 Canvas** hydrostatic pressure balancing puzzle game set inside a bioluminescent coral reef calibration laboratory. Zero external runtime dependencies — runs directly in any modern browser or via **GitHub Pages**.

---

## Overview

Slide **charged bioluminescent coral pressure nodes** along brass calibration rails to equalize twin glass pressure tanks (**Tank A** and **Tank B**) linked by a wide **U-tube manometer**.

### Authentic Manometer Physics
- Each node carries a signed pressure value (`+` Pressurizer coral in coral-amber, `−` Vacuum coral in bioluminescent cyan) multiplied by its rail socket leverage (`2×A`, `1×A`, `PARK`, `1×B`, `2×B`, and `1×C` in Level 2).
- The differential pressure `ΔP = P_A − P_B` drives a second-order **spring-damper incompressible fluid column simulation** inside the U-tube manometer:
  - Higher **Tank A** pressure (`ΔP > 0`) pushes the **left fluid column DOWN** and the **right fluid column UP**.
  - Equalized pressure (`|ΔP| ≤ 0.25 kPa`) aligns both menisci at the glowing `0` equilibrium line.
- Holding equilibrium steady for the stabilization duration completes the chamber and triggers a synchronized bioluminescent coral bloom!

---

## Levels

### Chamber 1 — Reef Calibration
- **Layout:** 2 horizontal 6-slot calibration rails (`Upper` & `Lower`), 5 charged coral nodes.
- **Objective:** Balance Tank A and Tank B (`|ΔP| ≤ 0.25 kPa`) and hold steady for `2.5s` within `90s`.

### Chamber 2 — Calcifying Tide
- **Layout:** 3 coupled calibration rails (`Upper Manifold`, `Mid Relay Bridge`, `Deep Conduit`), 6 coral nodes, **Auxiliary Chamber C**, and **2 periodic Calcifying Tide Barriers**.
- **Pressure Propagation:** Center `1×C` slots feed Auxiliary Chamber C (`SAFE 6–16 kPa`), which propagates `ΔC = P_C − 10` through animated glass conduits into Tank A (`+0.5 × ΔC`) and Tank B (`−0.5 × ΔC`).
- **Calcifying Tide Barriers:** Watch each slot's phase cycle (**Clear** → **Warning telegraph** → **Calcified/Locked**). Active crystal walls block rail travel; crystallizing onto a parked node ejects it and deals `25%` hull damage.
- **Objective:** Balance `|ΔP| ≤ 0.25 kPa` while keeping Chamber C inside `SAFE 6–16 kPa`, hold steady for `3.0s` within `120s`, and keep hull integrity above `0%`.

---

## Core Mechanics & Rules

1. **Rail Occupancy Validation:** Each rail socket holds at most one node. Moving into an occupied slot or across another node is blocked.
2. **Identical-Charge Collision Restrictions:** Same-charge coral nodes (`+` & `+`, or `−` & `−`) exert electrostatic repulsion — they **cannot sit in adjacent slots** or **cross each other** on the same rail. Opposite charges (`+` and `−`) *are* allowed adjacent.
3. **Tank Overpressure Protection:** Sustaining extreme tank pressures or `|ΔP|` fills the overload meter toward seal rupture.
4. **Scoring & Progression:** Points award Chamber Base + Move Efficiency Bonus (vs. Par) + Tide Time Remaining Bonus + Hull/Calibration Bonus, with Best Score persisted in `localStorage`.

---

## Controls

| Action | Pointer / Touch | Keyboard |
| --- | --- | --- |
| Select node | Click / tap node | `Tab` / `Shift+Tab`, `↑` / `↓` |
| Move node along rail | Drag & drop or click target slot | `←` / `→` |
| Deselect / cancel drag | Click empty space | `Esc` |
| Pause / Resume | `❚❚` button | `P` (or `Esc` during play) |
| Restart chamber | `↻` button | `R` |
| Mute / Unmute audio | `♪` button | `M` |
| Rules & legend | `?` button | `H` |

---

## Architecture

```text
coral-manometer/
├── index.html                  # HTML5 entry point, HUD & modal overlays
├── css/styles.css              # Responsive deep-sea layout & glassmorphism UI
├── js/
│   ├── config.js               # Logical dimensions, colors, layout & physics constants
│   ├── canvas.js               # HiDPI scaling, coordinate mapping & RAF loop
│   ├── state.js                # State machine, transitions & localStorage persistence
│   ├── main.js                 # Orchestrator linking physics, renderers, input, HUD & audio
│   ├── physics/
│   │   ├── pressure.js         # Tank calculation, leverage & Aux C propagation
│   │   └── fluid.js            # Spring-damper U-tube fluid simulation
│   ├── core/
│   │   ├── nodes.js            # Pressure node model, hit-testing & spring lerp
│   │   ├── rails.js            # Rail slot geometry & snapping helpers
│   │   ├── validation.js       # Occupancy, path, barrier & same-charge checks
│   │   ├── barriers.js         # Calcifying tide cycle & trapped-node ejection
│   │   └── rules.js            # Win/lose conditions & score breakdown
│   ├── levels/
│   │   ├── level1.js           # Chamber 1: Reef Calibration
│   │   └── level2.js           # Chamber 2: Calcifying Tide
│   ├── renderer/
│   │   ├── background.js       # Pelagic gradient, sunbeams, reef ridges & kelp
│   │   ├── corals.js           # Reactive bioluminescent corals
│   │   ├── particles.js        # Rising bubbles, plankton, sparks, shards & blooms
│   │   ├── tanks.js            # Tanks, sloshing liquid, dials, LEDs & Aux C
│   │   ├── manometer.js        # U-tube glass, menisci, ticks & equilibrium HUD
│   │   ├── conduits.js         # Animated propagation pipes
│   │   ├── rails.js            # Brass calibration tracks & slot preview rings
│   │   ├── barriers.js         # Calcifying crystal walls & telegraph bars
│   │   └── nodes.js            # Glowing coral nodes & repulsion arcs
│   ├── input/controller.js     # Pointer drag/click & keyboard controls
│   ├── ui/hud.js               # Live HUD bars, timers & modal views
│   └── audio/sound.js          # Procedural Web Audio API synthesizer
└── tests/test-core.js          # Node.js unit & BFS solvability test suite
```

---

## Local Development & Testing

Open `index.html` directly in a browser, or serve locally:

```bash
# Optional static server
npx serve .

# Run automated unit, physics, validation & BFS solvability tests
npm test
```

## GitHub Pages Deployment

The project uses static relative assets with zero build step and includes `.nojekyll` for clean serving from the `main` branch root:

1. Push to GitHub on `main`.
2. In the repository **Settings → Pages**, select **Deploy from a branch** → Branch `main` / `/ (root)`.
3. Save and open the published Pages URL.

## License

MIT
