# AeroDrop 3D — WebGL Product Runner, 3D Showroom & Telegram Mini App

A commercial-grade **3D interactive promotional game**, **real-time product configurator**, and **Telegram Mini App (TMA)** built with **Three.js**, **React Three Fiber**, and **TypeScript**. Designed for e-commerce brands and digital campaigns to gamify product discovery, showcase customizable 3D items, and convert players into buyers via personalized promo codes.

**[Live Web Demo](https://webgl-3d-product-runner.vercel.app/)** | **[Backend Bot Repo](https://github.com/tut-e/webgl-3d-runner-backend)**

---

## Business Use Cases & Key Features

- **Interactive 3D Product Configurator:** Real-time PBR material and colorway switching (`metalness`, `roughness`, `emissive`) applied dynamically to the 3D model during gameplay and inspection.
- **Seamless Transition to 3D Showroom:** Switch at any moment—or upon run completion/crash—to an interactive `OrbitControls` inspection mode with studio lighting and smooth recoil physics.
- **Telegram Mini App (TMA) Ready:** Features native Taptic/Haptic feedback, fullscreen viewport expansion, swipe-down close protection, personalized user greetings, and one-tap deep-link promo code delivery to the Telegram bot.
- **Zero-Asset Procedural Web Audio Engine:** Built-in synthwave background music (with a low-pass filter effect in showroom mode), spatial flight SFX, and automatic tab-visibility suspension—requiring zero external audio files.
- **Custom GLSL Shaders & 60 FPS Optimization:** Includes a custom height-based volumetric fog shader (`onBeforeCompile`), adaptive portrait-screen camera FOV/tracking, dynamic DPR clamping (`dpr={[1, 1.5]}`), and conditional Telegram SDK lazy-loading for instant browser startup.

---

## Architecture

```text
src/
├── config/
│   └── droneSkins.ts              # PBR material presets & product colorways
├── scene/
│   ├── components/
│   │   ├── CameraRig.tsx          # Portrait-responsive FOV, horizontal tracking & camera shake
│   │   ├── CyberEnvironment.tsx   # Parallax city skyline with custom GLSL height-fog shader
│   │   ├── DeliveryDrone.tsx      # 3D drone model, rotor physics, banking, smoke trails & local shadow
│   │   ├── ExternalGlbModel.tsx   # Draco-ready .glb model loader for custom client products
│   │   ├── NeonTrack.tsx          # 3-lane highway, dashed dividers & solid elevated underside
│   │   └── TrackObstacles.tsx     # Object-pooled holographic barriers, energy capsules & finish gate
│   └── core/
│       └── SoundFx.ts             # Procedural Web Audio synthesizer (BGM, low-pass filter & SFX)
├── ui/
│   └── FinishOfferOverlay.tsx     # Post-run discount card, promo code generator & bot export
├── utils/
│   └── telegram.ts                # Conditional Telegram WebApp SDK loader, haptics & deep-links
└── App.tsx                        # WebGL Canvas setup, swipe/keyboard controls & game state machine
```

---

## Tech Stack

- **3D & Shaders:** Three.js, React Three Fiber (`@react-three/fiber`), Drei (`@react-three/drei`), Custom GLSL (`onBeforeCompile`)
- **Platform & Audio:** Telegram Mini Apps SDK, Web Audio API
- **Frontend:** React 19, TypeScript, Vite

---

## Quick Start

```bash
npm install
npm run dev
```
