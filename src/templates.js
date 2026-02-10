// fbdraw - Template Physics Descriptions

export const TEMPLATES = {
  incline: `# Block on Inclined Plane
object: block
mass: 2 kg
surface: incline
angle: 30 deg
friction: kinetic
mu_k: 0.20`,

  'rigid-body': `# Rotating Rigid Body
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
  - normal`,

  lorentz: `# Charged Particle in Magnetic Field
charge: +3e
velocity: <2, 0, 0> m/s
magnetic_field: <0, 0, 1> T`,

  spring: `# Damped Spring-Mass System
object: block
mass: 0.5 kg
spring_constant: 50 N/m
displacement: -0.1 m
surface: horizontal
friction: kinetic
mu_k: 0.10`,

  projectile: `# Projectile in Free Flight
object: ball
shape: sphere
mass: 0.15 kg
radius: 0.05 m
velocity: <10, 15, 0> m/s
forces:
  - gravity`,

  'multi-force': `# Static Equilibrium
object: crate
mass: 10 kg
surface: horizontal
friction: static
mu_s: 0.40
forces:
  - gravity
  - normal
  - friction`,

  'heavy-block': `# Heavy Block on Rough Surface
object: heavy_block
mass: 25 kg
surface: horizontal
friction: kinetic
mu_k: 0.35
forces:
  - gravity
  - normal
  - friction`,

  'steep-incline': `# Steep Incline Problem
object: box
mass: 5 kg
surface: incline
angle: 45 deg
friction: static
mu_s: 0.6
forces:
  - gravity
  - normal
  - friction`,

  'em-field': `# Charge in Crossed Fields
charge: -2e
velocity: <0, 5, 0> m/s
magnetic_field: <0, 0, 2> T
electric_field: <100, 0, 0> N/C`,

  'pendulum': `# Simple Pendulum Bob
object: bob
shape: sphere
mass: 0.3 kg
radius: 0.04 m
forces:
  - gravity`,

  'atwood': `# Atwood Machine (Single Mass View)
object: weight
shape: block
mass: 4 kg
forces:
  - gravity`
};
