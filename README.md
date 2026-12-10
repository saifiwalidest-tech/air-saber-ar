# AIR SABER AR – Draw Light in the Air

An interactive Augmented Reality (AR) web application that turns your smartphone or desktop camera into a real-time 3D lightsaber light-painting studio using AI hand tracking, Three.js volumetric glow effects, and procedural Web Audio synthesis.

## Key Features

- **Real-Time AI Hand Tracking**: Powered by `@mediapipe/tasks-vision` (`HandLandmarker` with GPU delegate & CPU fallback) and a **1€ (One Euro) Filter** for ultra-smooth, low-latency fingertip tracking.
- **Customizable Hand Gestures**:
  - **Index Finger Up**: Ignite lightsaber & draw light trails
  - **Index + Thumb Pinch**: Pause / Resume drawing (customizable)
  - **Closed Fist**: Deactivate & hide lightsaber
  - **Open Palm**: Clear light canvas (customizable)
- **Cinematic 3D Lightsaber Engine**: Multi-layered Three.js additive ribbons (white-hot core, colored plasma sheath, outer bloom halo), velocity-triggered sparks, and floating energy particles overlaid transparently on your live camera feed.
- **8 Saber Colors & 6 Visual Styles**: Electric Blue, Fiery Red, Green, Purple, Gold, White, Cyan, Neon Pink; Classic Lightsaber, Plasma Saber, Neon Energy, Electric Lightning, Rainbow Trail, and Galaxy Energy.
- **Light Shape Studio & Smart Shape Auto-Refine**: Project geometric shapes (Circle, Square, Triangle, Star, Heart, Spiral, Letter A) or enable Smart Shape Mode to automatically refine hand-drawn circles, triangles, squares, and stars.
- **Procedural Web Audio API**: Dynamic ignition snap-hiss, deactivation sweep, velocity-modulated Doppler swing hum, spark crackles, and drawing energy shimmer.
- **Photo & Video Recording**: Composite capture (live camera + 3D light effects + saber audio) with instant preview, download, and Web Share support.
- **Interactive Demo Mode**: Automatic fallback when no camera is available—draw using mouse or touch.
- **Privacy First**: 100% local in-browser processing. Camera video is never sent to any external server.

## Project Structure

```text
src/
├── audio/           # Procedural Web Audio API synthesizer
├── camera/          # WebRTC camera service (front/back switch, error handling)
├── components/      # Sci-fi Glassmorphism UI & modals
├── config/          # Editable appConfig.ts (colors, styles, gestures, MediaPipe)
├── effects/         # Three.js SaberEngine & Smart ShapeRecognizer
├── hand-tracking/   # MediaPipe HandTracker, GestureRecognizer & 1€ Filter
├── hooks/           # React orchestration hook (useSaberApp)
├── services/        # Composite photo & video CaptureService
├── styles/          # Tailwind CSS & neon sci-fi styles
└── utils/           # Math & device capability helpers
```

## Local Development

### Prerequisites
- Node.js 18+ (LTS recommended)
- npm 9+

### Installation & Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome, Edge, or Safari. (Note: Mobile camera access over LAN requires HTTPS.)

### Production Build

```bash
npm run build
npm run preview
```

## Configuration

Edit `src/config/appConfig.ts` to customize:
- Default saber color, style, and trail persistence
- 1€ Filter smoothing parameters (`minCutoff`, `beta`)
- Default gesture-to-action mappings
- Performance limits (`maxTrailPoints`, `maxParticles`)

## Deploying to GitHub Pages

This repository includes a preconfigured GitHub Actions workflow at `.github/workflows/deploy.yml`.

1. Push this project to a GitHub repository (`main` branch).
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Every push to `main` will automatically build and deploy the app to `https://<username>.github.io/<repo-name>/` (with HTTPS enabled for mobile & desktop camera access).
