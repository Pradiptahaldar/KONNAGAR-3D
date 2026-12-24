# Konnagar 3D — browser prototype

A first playable 3D browser prototype for a future, geographically grounded recreation of Konnagar.

## Requirements
- Node.js 20.19+ or 22.12+
- npm
- VS Code (recommended)

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite (usually http://localhost:5173).

## Controls
- **WASD / Arrow keys:** move
- **Shift:** run
- **Drag with mouse:** rotate camera
- **Touch:** left joystick to move; drag the right side to look

## Important
The current environment is a **schematic prototype**, not an accurate map of Konnagar. The road, buildings and trees are placeholders to prove the browser rendering and movement loop. We will replace them with verified public geographic data and custom 3D assets in the mapping phase.

## Planned milestones
1. Playable browser scene and controls (current)
2. Import verified Konnagar road/building geometry from OpenStreetMap
3. Model recognisable landmarks and local details
4. Add character animation, interactions, NPCs and gameplay
5. Optimise, deploy and add optional multiplayer

## Stack
- Three.js for browser-based 3D rendering
- Vite for development and production builds
- Custom movement/camera/collision prototype; a dedicated physics library can be introduced when we build the full character controller.
