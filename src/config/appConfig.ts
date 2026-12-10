export type SaberColorId =
  | 'electric-blue'
  | 'fiery-red'
  | 'emerald-green'
  | 'violet-purple'
  | 'imperial-gold'
  | 'pure-white'
  | 'cyber-cyan'
  | 'neon-pink';

export type SaberStyleId =
  | 'classic'
  | 'plasma'
  | 'neon'
  | 'lightning'
  | 'rainbow'
  | 'galaxy';

export type GestureType =
  | 'index_up'
  | 'pinch'
  | 'fist'
  | 'open_palm'
  | 'victory'
  | 'none';

export type GestureAction =
  | 'draw'
  | 'toggle_pause'
  | 'pause_draw'
  | 'hide_saber'
  | 'clear_canvas'
  | 'cycle_color'
  | 'none';

export type ShapePresetId =
  | 'freehand'
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'heart'
  | 'spiral'
  | 'letter_a';

export interface SaberColorPreset {
  id: SaberColorId;
  name: string;
  nameAr: string;
  primary: string;
  secondary: string;
  core: string;
  glow: string;
}

export interface SaberStylePreset {
  id: SaberStyleId;
  name: string;
  description: string;
  coreWidth: number;
  haloWidth: number;
  turbulence: number;
  sparkRate: number;
  fadeSeconds: number;
}

export interface GestureMapping {
  index_up: GestureAction;
  pinch: GestureAction;
  fist: GestureAction;
  open_palm: GestureAction;
}

export interface AppConfig {
  appName: string;
  tagline: string;
  mediapipe: {
    wasmBaseUrl: string;
    modelAssetPath: string;
    numHands: number;
    minDetectionConfidence: number;
    minPresenceConfidence: number;
    minTrackingConfidence: number;
  };
  smoothing: {
    minCutoff: number;
    beta: number;
    dCutoff: number;
  };
  performance: {
    maxTrailPoints: number;
    maxParticles: number;
    targetFpsDesktop: number;
    targetFpsMobile: number;
    adaptiveQuality: boolean;
  };
  defaultColor: SaberColorId;
  defaultStyle: SaberStyleId;
  defaultTrailPersist: boolean;
  defaultSmartShape: boolean;
  defaultGestures: GestureMapping;
}

export const SABER_COLORS: SaberColorPreset[] = [
  {
    id: 'electric-blue',
    name: 'Electric Blue',
    nameAr: 'الأزرق الكهربائي',
    primary: '#00d4ff',
    secondary: '#0066ff',
    core: '#ffffff',
    glow: 'rgba(0, 212, 255, 0.85)',
  },
  {
    id: 'fiery-red',
    name: 'Fiery Red',
    nameAr: 'الأحمر الناري',
    primary: '#ff2a3c',
    secondary: '#ff6b00',
    core: '#fff5f5',
    glow: 'rgba(255, 42, 60, 0.85)',
  },
  {
    id: 'emerald-green',
    name: 'Green',
    nameAr: 'الأخضر',
    primary: '#10ff70',
    secondary: '#00b84d',
    core: '#f2fff7',
    glow: 'rgba(16, 255, 112, 0.85)',
  },
  {
    id: 'violet-purple',
    name: 'Purple',
    nameAr: 'البنفسجي',
    primary: '#b94dff',
    secondary: '#6b21a8',
    core: '#fbf5ff',
    glow: 'rgba(185, 77, 255, 0.85)',
  },
  {
    id: 'imperial-gold',
    name: 'Gold',
    nameAr: 'الذهبي',
    primary: '#ffd000',
    secondary: '#ff8800',
    core: '#fffdf0',
    glow: 'rgba(255, 208, 0, 0.85)',
  },
  {
    id: 'pure-white',
    name: 'White',
    nameAr: 'الأبيض',
    primary: '#e2f1ff',
    secondary: '#93c5fd',
    core: '#ffffff',
    glow: 'rgba(226, 241, 255, 0.9)',
  },
  {
    id: 'cyber-cyan',
    name: 'Cyan',
    nameAr: 'السماوي',
    primary: '#00fff2',
    secondary: '#06b6d4',
    core: '#f0ffff',
    glow: 'rgba(0, 255, 242, 0.85)',
  },
  {
    id: 'neon-pink',
    name: 'Neon Pink',
    nameAr: 'الوردي النيون',
    primary: '#ff2a9d',
    secondary: '#d946ef',
    core: '#fff0f8',
    glow: 'rgba(255, 42, 157, 0.85)',
  },
];

export const SABER_STYLES: SaberStylePreset[] = [
  {
    id: 'classic',
    name: 'Classic Lightsaber',
    description: 'Pure white plasma core with smooth iconic halo',
    coreWidth: 0.014,
    haloWidth: 0.055,
    turbulence: 0.15,
    sparkRate: 1.0,
    fadeSeconds: 8,
  },
  {
    id: 'plasma',
    name: 'Plasma Saber',
    description: 'High-energy crackling unstable plasma sheath',
    coreWidth: 0.016,
    haloWidth: 0.072,
    turbulence: 0.65,
    sparkRate: 1.8,
    fadeSeconds: 7,
  },
  {
    id: 'neon',
    name: 'Neon Energy',
    description: 'Crisp cyber-neon ribbon with persistent laser bloom',
    coreWidth: 0.012,
    haloWidth: 0.048,
    turbulence: 0.05,
    sparkRate: 0.7,
    fadeSeconds: 12,
  },
  {
    id: 'lightning',
    name: 'Electric Lightning',
    description: 'Jagged high-voltage arcs & rapid spark bursts',
    coreWidth: 0.011,
    haloWidth: 0.068,
    turbulence: 1.2,
    sparkRate: 2.6,
    fadeSeconds: 5,
  },
  {
    id: 'rainbow',
    name: 'Rainbow Trail',
    description: 'Full-spectrum chromatic light ribbon',
    coreWidth: 0.014,
    haloWidth: 0.06,
    turbulence: 0.25,
    sparkRate: 1.4,
    fadeSeconds: 10,
  },
  {
    id: 'galaxy',
    name: 'Galaxy Energy',
    description: 'Deep cosmic nebula glow with stardust particles',
    coreWidth: 0.015,
    haloWidth: 0.082,
    turbulence: 0.4,
    sparkRate: 2.2,
    fadeSeconds: 11,
  },
];

export const SHAPE_PRESETS: { id: ShapePresetId; name: string; label: string }[] = [
  { id: 'freehand', name: 'Freehand', label: 'Freehand' },
  { id: 'circle', name: 'Circle', label: 'Circle' },
  { id: 'square', name: 'Square', label: 'Square' },
  { id: 'triangle', name: 'Triangle', label: 'Triangle' },
  { id: 'star', name: 'Star', label: 'Star' },
  { id: 'heart', name: 'Heart', label: 'Heart' },
  { id: 'spiral', name: 'Spiral', label: 'Spiral' },
  { id: 'letter_a', name: 'Letter A', label: 'Letter / Glyph' },
];

export const DEFAULT_APP_CONFIG: AppConfig = {
  appName: 'AIR SABER AR',
  tagline: 'Draw Light in the Air',
  mediapipe: {
    wasmBaseUrl:
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm',
    modelAssetPath:
      'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
    numHands: 2,
    minDetectionConfidence: 0.55,
    minPresenceConfidence: 0.55,
    minTrackingConfidence: 0.55,
  },
  smoothing: {
    minCutoff: 1.6,
    beta: 0.035,
    dCutoff: 1.0,
  },
  performance: {
    maxTrailPoints: 1800,
    maxParticles: 450,
    targetFpsDesktop: 60,
    targetFpsMobile: 30,
    adaptiveQuality: true,
  },
  defaultColor: 'electric-blue',
  defaultStyle: 'classic',
  defaultTrailPersist: true,
  defaultSmartShape: false,
  defaultGestures: {
    index_up: 'draw',
    pinch: 'toggle_pause',
    fist: 'hide_saber',
    open_palm: 'clear_canvas',
  },
};
