# fbdraw

**Physics-grade diagram compiler** for creating exact, visually precise, publication-quality force and interaction diagrams across all levels of physics.

fbdraw is a deterministic diagram engine that translates formal physical descriptions into high-fidelity 3D diagrams with mathematically exact force, field, and interaction representations.

## Features

- **True 3D Rendering** with perspective camera and depth perception
- **Physics Validation** enforces physical correctness (no invented forces, proper vector origins, magnitude definitions)
- **Multiple Export Formats**: PNG, SVG, PDF, and WebGL scenes
- **Interactive Visualization** with camera controls, force toggles, and parameter visualization
- **Real-time Editor** with YAML syntax highlighting and live preview
- **Mathematical Equations** generated automatically with LaTeX rendering via KaTeX
- **Comprehensive Physics Support**:
  - Classical Mechanics (particle dynamics, rigid bodies, rotation, constraints)
  - Electromagnetism (electric/magnetic fields, Lorentz force)
  - Oscillations & Waves
  - Gravitation
  - Fluids (pressure, buoyancy, drag)
  - Advanced topics (potential energy surfaces, force fields)

## Installation

### Prerequisites

- Node.js 18+ and npm
- For macOS app packaging: macOS with Xcode command line tools

### Quick Start

```bash
# Clone the repository
git clone https://github.com/desenyon/fbdraw.git
cd fbdraw

# Install dependencies
npm install

# Start development server
npm run dev
```

The application will open at `http://localhost:5173`

### Building for Production

```bash
# Build web version
npm run build

# Preview production build
npm run preview

# Package as Electron app for macOS
npm run package
```

## Usage

### Basic Workflow

1. **Write a Physics Description** in the left editor panel using YAML syntax
2. **Press Cmd+Enter** or click the "Render" button
3. **View the 3D Diagram** in the center viewport
4. **Inspect Forces, Equations, and Analysis** in the right panel
5. **Export** to PNG, SVG, or PDF as needed

### Example: Block on Incline

```yaml
object: block
mass: 2 kg
surface: incline
angle: 30 deg
friction: kinetic
mu_k: 0.20
```

### Example: Charge in Magnetic Field

```yaml
charge: +3e
velocity: <2, 0, 0> m/s
magnetic_field: <0, 0, 1> T
```

### Example: Rigid Body Rotation

```yaml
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

## Templates

fbdraw includes several built-in templates accessible from the Templates dropdown:

- Block on Incline
- Rigid Body (Rotating)
- Charge in B-Field
- Spring-Mass System
- Projectile Motion
- Static Equilibrium
- Heavy Block
- Steep Incline
- Crossed EM Fields
- Pendulum Bob
- Atwood Machine

## Keyboard Shortcuts

### Rendering
- **Cmd+Enter**: Render diagram
- **Cmd+E**: Export PNG

### Toggle Views
- **G**: Grid
- **L**: Labels
- **A**: Axes
- **N**: Net force
- **D**: Force decomposition

### Camera Views
- **1**: Front view
- **2**: Top view
- **3**: Side view
- **4**: Isometric 3D view
- **R**: Reset camera view

### General
- **?**: Show shortcuts panel
- **Esc**: Close modals

## Development

### Project Structure

```
fbdraw/
├── src/
│   ├── main.js              # Application entry point
│   ├── index.html           # Main HTML template
│   ├── templates.js         # Physics description templates
│   ├── engine/              # Physics engine
│   │   ├── parser.js        # YAML input parser
│   │   ├── validator.js     # Physics validation
│   │   ├── state-builder.js # System state builder
│   │   ├── spec-generator.js# JSON specification generator
│   │   └── equations.js     # Equation generation
│   ├── renderer/            # 3D rendering
│   │   ├── scene.js         # Three.js scene manager
│   │   ├── objects.js       # Object rendering
│   │   ├── forces.js        # Force vector rendering
│   │   ├── fields.js        # Field visualization
│   │   ├── coordinates.js   # Coordinate system rendering
│   │   └── labels.js        # Label rendering
│   ├── export/              # Export functionality
│   │   ├── png.js           # PNG export
│   │   ├── svg.js           # SVG export
│   │   └── pdf.js           # PDF export
│   ├── utils/               # Utilities
│   │   ├── math.js          # Math helpers
│   │   ├── colors.js        # Color schemes
│   │   └── units.js         # Unit conversion
│   └── styles/              # CSS styles
├── electron/                # Electron app wrapper
│   ├── main.js              # Electron main process
│   └── preload.js           # Electron preload script
├── package.json
├── vite.config.js           # Vite configuration
└── README.md
```

### Available Scripts

- `npm run dev` - Start Vite development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run electron` - Run Electron app (requires built files)
- `npm start` - Run Vite dev server + Electron concurrently
- `npm run package` - Package as macOS app (.dmg + .zip)
- `npm test` - Run tests with Vitest

### Technology Stack

**Frontend Framework:**
- Vanilla JavaScript (ES modules)
- Vite for bundling and development

**3D Graphics:**
- Three.js for WebGL rendering
- Perspective camera with orbital controls

**Editor:**
- CodeMirror 6 with YAML syntax highlighting
- One Dark theme

**Math & Physics:**
- mathjs for symbolic computation
- KaTeX for LaTeX equation rendering

**File Export:**
- jsPDF for PDF generation
- Canvas API for PNG
- SVG generation from Three.js scene

**Desktop App:**
- Electron for cross-platform packaging
- electron-builder for distribution

## Output Specification

Every diagram generates a formal physics specification in JSON format:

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

The specification includes:
- **Newton's equations** in vector and component form
- **Force analysis** with magnitude and direction
- **Energy calculations** (kinetic and potential)
- **Acceleration vectors** for each object
- **Assumptions** made by the physics engine

## Export Formats

- **PNG**: High-resolution raster image for presentations
- **SVG**: Vector graphics for scalable diagrams
- **PDF**: Publication-ready format with embedded equations
- **JSON**: Machine-readable physics specification

## Physics Validation

fbdraw enforces strict physics correctness:

- Every vector must have an origin, direction, and magnitude
- No force without a physical source
- No duplicate forces
- Coordinate systems must be explicit or documented
- Constraints generate appropriate reaction forces
- Fields act locally
- Pseudo-forces only in non-inertial frames

Violations trigger hard errors, not warnings.

## Design Principles

1. **Correctness First, Beauty Second** - Physics accuracy is paramount
2. **No Approximations** - Unless explicitly flagged
3. **Deterministic Output** - Same input always produces same diagram
4. **Publication Quality** - Acceptable for textbooks, research papers, exams
5. **No Teaching Mode** - Pure rendering tool, not a tutorial system

## License

ISC

## Author

Created by [Naitik Gupta](https://naitikg.me)

Connect: [LinkedIn](https://www.linkedin.com/in/naitikpgupta/)

---

**If it would embarrass a physics textbook, it is wrong.**
