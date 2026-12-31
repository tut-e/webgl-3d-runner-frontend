# AeroDrop 3D — WebGL Product Runner & Interactive 3D Showroom

A 3D interactive web game and real-time product configurator built with **Three.js**, **React Three Fiber**, and **TypeScript**. Designed for e-commerce brands, digital agencies, and promotional campaigns to boost user engagement and showcase customizable 3D products directly in mobile and desktop browsers.

**[Live Demo](https://vercel.app)** _(update)_

---

## Business Use Cases & Key Features

- **Interactive 3D Product Configurator:** Real-time PBR material and color switching (`metalness`, `roughness`, `emissive`) applied dynamically to the 3D model during gameplay and inspection.
- **Seamless Transition to 3D Showroom:** Switch at any moment (or upon run completion) to an interactive `OrbitControls` inspection mode with studio lighting (`Environment`) and `ContactShadows`.
- **Mobile-First 60 FPS Optimization:** Adaptive DPR scaling (`dpr={[1, 2]}`), procedural geometry / Draco-ready GLB pipeline, and low draw-call footprint for smooth performance on smartphones.
- **Responsive Controls:** Touch-friendly on-screen lane controls for mobile devices and keyboard navigation (`A/D`, `ArrowLeft/ArrowRight`) for desktop.

---

## Architecture

```text
src/
├── config/
│   └── droneSkins.ts          # PBR material presets & product colorways
├── scene/
│   └── components/
│       ├── DeliveryDrone.tsx  # 3D drone model, rotor physics, roll/pitch banking
│       └── NeonTrack.tsx      # Infinite scrolling 3D track, neon rails & depth fog
└── App.tsx                    # WebGL Canvas setup, studio lighting, OrbitControls & HUD
```

---

## Tech Stack

- **3D & WebGL:** Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`)
- **Frontend:** React 19, TypeScript, Vite

---

## Quick Start

```bash
npm install
npm run dev
```
