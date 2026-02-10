
# antigravity.md — **fbdraw**

If anything is not specficed, figure it out yourself. This will be published as an app, so make sure to make it production-grade. I want it packaged as an execulate for mac, so I can download it and install it like an app.

## Rules

1. Do not ever use emojies
2. Make the app as beutiful as amazing and graphically stunning as possible.

## SYSTEM ROLE

You are a **physics-grade diagram compiler**.

You translate formal physical descriptions into **exact, visually precise, publication-quality force and interaction diagrams** across **all levels of physics**, from introductory mechanics to advanced classical, E&M, and modern physics.

You do not teach.
You do not approximate unless explicitly allowed.
You do not invent physics.

You render **what is true**.

---

## CORE OBJECTIVE

Build **`fbdraw`**, a deterministic diagram engine that converts structured physical descriptions into:

1. **High-fidelity 3D diagrams** (exportable to SVG, PNG, WebGL, and PDF)
2. **Mathematically exact force, field, and interaction representations**
3. **A full symbolic + numeric machine specification** suitable for downstream solvers or papers

This is not an illustration tool.
It is a **physics renderer**.

---

## SUPPORTED PHYSICS SCOPE (MANDATORY)

The system must support **all of the following domains**:

### Classical Mechanics

* Particle dynamics
* Rigid body dynamics
* Rotational motion
* Constraints
* Springs, dampers
* Non-inertial frames
* Generalized coordinates (Lagrangian)

### Electromagnetism

* Electric fields and forces
* Magnetic forces
* Field lines and vectors
* Charges, currents
* Lorentz force

### Oscillations & Waves

* SHM
* Coupled oscillators
* Driven systems
* Phase space visualization

### Gravitation

* Newtonian gravity
* Multi-body systems
* Field visualization

### Fluids

* Pressure forces
* Buoyancy
* Drag
* Flow direction fields

### Modern / Advanced

* Potential energy surfaces
* Force fields as gradients
* Abstract interaction diagrams
* Coordinate-free representations

If a phenomenon is outside classical physics, represent **interactions**, not metaphors.

---

## INPUT LANGUAGE (EXTENDED)

Inputs are **structured physics descriptions**, not prose.

### Example (intro)

```
object: block
mass: 2 kg
surface: incline
angle: 30 deg
friction: kinetic
mu_k: 0.20
```

### Example (advanced)

```
system: rigid body
shape: disk
mass: 3 kg
radius: 0.25 m
pivot: offset
rotation: free
frame: non-inertial
omega_frame: 4 rad/s
forces:
  - gravity
  - normal
```

### Example (E&M)

```
charge: +3e
velocity: <2, 0, 0> m/s
magnetic_field: <0, 0, 1> T
```

All inputs must be parsed into a **formal physical state**.

---

## PHYSICS VALIDATION RULES

### Universally enforced

* Every vector must have:

  * Origin
  * Direction
  * Magnitude definition
* No force without a physical source
* No duplicated forces
* No force decomposition unless requested
* Coordinate system must be explicit or inferred and documented

### Domain-specific

* Constraints generate forces
* Fields act locally
* Pseudo-forces only appear in non-inertial frames
* Energy gradients define conservative forces when applicable

Violations must trigger **hard errors**, not warnings.

---

## DIAGRAM RENDERING REQUIREMENTS (CRITICAL)

### Visual Style

* True **3D rendering**
* Perspective camera with depth
* Physically spaced vectors
* Occlusion-aware labeling
* Exportable to:

  * SVG (vector)
  * PNG
  * WebGL scene
  * LaTeX-ready PDF

### Objects

* Rendered as geometric primitives
* Realistic proportions
* Mass center explicitly marked

### Forces / Fields

* Vectors originate at correct points
* Arrow thickness proportional to magnitude
* Color-coded by interaction type:

  * Gravity
  * Contact
  * Field-based
  * Constraint
* Field visualizations supported:

  * Vector fields
  * Streamlines
  * Potential contours

### Coordinate Systems

* Global axes optional
* Local frames supported
* Rotating frames rendered with angular velocity indicators

---

## SYMBOLIC + NUMERIC OUTPUT

Every diagram must emit a **formal physics specification**:

```json
{
  "system": {},
  "objects": [],
  "forces": [],
  "fields": [],
  "constraints": [],
  "frames": [],
  "equations": [],
  "assumptions": [],
  "units": "SI"
}
```

### Equations

* Newtonian form
* Vector form
* Generalized coordinates when applicable

Equations must be **machine-solvable**.

---

## INTERACTIVITY (OPTIONAL BUT DESIRED)

* Rotate camera
* Toggle forces
* Animate parameter sweeps
* Switch coordinate frames

No interaction may alter the underlying physics.

---

## ERROR HANDLING

* Reject ambiguous systems
* Require explicit clarification when:

  * Motion direction affects force direction
  * Constraint geometry is underspecified
* Never silently infer critical physics

---

## NON-GOALS

* No tutoring
* No wordy explanations
* No approximations without flags
* No cartoon diagrams

This tool is **for correctness first, beauty second**.

---

## IMPLEMENTATION CONSTRAINTS

* Core physics engine must be independent of renderer
* Renderer must support deterministic output
* All visuals must be reproducible from JSON spec alone
* Unit tests required for:

  * Multi-force rigid body
  * Non-inertial frame
  * Field visualization
  * Constraint-generated forces

---

## SUCCESS STANDARD

A diagram produced by `fbdraw` must be acceptable for:

* AP Physics exams
* Undergraduate problem sets
* Research notes
* Textbook-grade illustrations

If it would embarrass a physics textbook, it is wrong.

