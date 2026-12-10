import * as THREE from 'three';
import {
  DEFAULT_APP_CONFIG,
  SABER_COLORS,
  SABER_STYLES,
  type SaberColorId,
  type SaberColorPreset,
  type SaberStyleId,
  type SaberStylePreset,
} from '../config/appConfig';
import { clamp, hslToHex, type Point2D } from '../utils/math';
import { recognizeAndRefineShape } from './ShapeRecognizer';

interface TrailNode {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  createdAt: number;
  colorHex: string;
  secondaryHex: string;
  widthScale: number;
}

interface Stroke {
  nodes: TrailNode[];
  styleId: SaberStyleId;
  colorId: SaberColorId;
  persistent: boolean;
  coreMesh: THREE.Mesh | null;
  midMesh: THREE.Mesh | null;
  haloMesh: THREE.Mesh | null;
  dirty: boolean;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: THREE.Color;
  size: number;
}

export class SaberEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private width = 1280;
  private height = 720;
  private halfW = 1;
  private halfH = 1;

  private colorPreset: SaberColorPreset = SABER_COLORS[0];
  private stylePreset: SaberStylePreset = SABER_STYLES[0];
  private persistTrails = DEFAULT_APP_CONFIG.defaultTrailPersist;
  private smartShapeEnabled = DEFAULT_APP_CONFIG.defaultSmartShape;

  // Active 3D lightsaber meshes
  private saberGroup: THREE.Group;
  private bladeCore: THREE.Mesh;
  private bladeMid: THREE.Mesh;
  private bladeHalo: THREE.Mesh;
  private hiltMesh: THREE.Mesh;
  private emitterRing: THREE.Mesh;
  private tipFlare: THREE.Sprite;
  private saberVisible = false;
  private saberScale = 0;

  // Strokes
  private strokes: Stroke[] = [];
  private activeStroke: Stroke | null = null;
  private strokesGroup: THREE.Group;

  // Particles & Sparks
  private particles: Particle[] = [];
  private maxParticles = DEFAULT_APP_CONFIG.performance.maxParticles;
  private particleGeom: THREE.BufferGeometry;
  private particlePoints: THREE.Points;
  private particlePositions: Float32Array;
  private particleColors: Float32Array;

  // Motion tracking
  private lastTipWorld = new THREE.Vector3(0, 0, 0);
  private hasLastTip = false;
  private currentSpeed = 0;
  private rainbowHue = 0;

  // Callback when smart shape snaps
  public onShapeRecognized?: (label: string) => void;

  constructor(container: HTMLElement, dpr = 1.5) {
    this.container = container;
    this.width = container.clientWidth || window.innerWidth;
    this.height = container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true, // Needed for clean photo/video composite capture
    });
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      50,
      this.width / Math.max(this.height, 1),
      0.1,
      50
    );
    this.camera.position.set(0, 0, 2.4);
    this.updateViewBounds();

    this.strokesGroup = new THREE.Group();
    this.scene.add(this.strokesGroup);

    // Build 3D Lightsaber Assembly
    this.saberGroup = new THREE.Group();
    this.saberGroup.visible = false;

    const hiltGeom = new THREE.CylinderGeometry(0.014, 0.016, 0.14, 16);
    const hiltMat = new THREE.MeshBasicMaterial({ color: 0x2a3142 });
    this.hiltMesh = new THREE.Mesh(hiltGeom, hiltMat);
    this.hiltMesh.position.y = -0.07;

    const emitterGeom = new THREE.CylinderGeometry(0.018, 0.018, 0.018, 16);
    const emitterMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
    this.emitterRing = new THREE.Mesh(emitterGeom, emitterMat);
    this.emitterRing.position.y = 0.005;

    const bladeLength = 0.42;
    const coreGeom = new THREE.CylinderGeometry(0.004, 0.008, bladeLength, 12);
    coreGeom.translate(0, bladeLength / 2, 0);
    this.bladeCore = new THREE.Mesh(
      coreGeom,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.98,
      })
    );

    const midGeom = new THREE.CylinderGeometry(0.01, 0.018, bladeLength * 1.02, 16);
    midGeom.translate(0, bladeLength / 2, 0);
    this.bladeMid = new THREE.Mesh(
      midGeom,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.colorPreset.primary),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    const haloGeom = new THREE.CylinderGeometry(0.025, 0.044, bladeLength * 1.06, 16);
    haloGeom.translate(0, bladeLength / 2, 0);
    this.bladeHalo = new THREE.Mesh(
      haloGeom,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(this.colorPreset.secondary),
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    const glowTex = this.createRadialGlowTexture();
    const flareMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(this.colorPreset.primary),
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.tipFlare = new THREE.Sprite(flareMat);
    this.tipFlare.scale.set(0.22, 0.22, 1);

    this.saberGroup.add(
      this.hiltMesh,
      this.emitterRing,
      this.bladeHalo,
      this.bladeMid,
      this.bladeCore,
      this.tipFlare
    );
    this.scene.add(this.saberGroup);

    // Particle System
    this.particlePositions = new Float32Array(this.maxParticles * 3);
    this.particleColors = new Float32Array(this.maxParticles * 3);
    this.particleGeom = new THREE.BufferGeometry();
    this.particleGeom.setAttribute(
      'position',
      new THREE.BufferAttribute(this.particlePositions, 3)
    );
    this.particleGeom.setAttribute(
      'color',
      new THREE.BufferAttribute(this.particleColors, 3)
    );

    const particleMat = new THREE.PointsMaterial({
      size: 0.055,
      map: glowTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.particlePoints = new THREE.Points(this.particleGeom, particleMat);
    this.particlePoints.frustumCulled = false;
    this.scene.add(this.particlePoints);
  }

  private createRadialGlowTexture(): THREE.CanvasTexture {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.2, 'rgba(255,255,255,0.85)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  private updateViewBounds(): void {
    const vFovRad = (this.camera.fov * Math.PI) / 180;
    this.halfH = Math.tan(vFovRad / 2) * this.camera.position.z;
    this.halfW = this.halfH * this.camera.aspect;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(width, 1);
    this.height = Math.max(height, 1);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.updateViewBounds();
  }

  public getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public setColor(colorId: SaberColorId): void {
    const found = SABER_COLORS.find((c) => c.id === colorId);
    if (!found) return;
    this.colorPreset = found;
    (this.bladeMid.material as THREE.MeshBasicMaterial).color.set(found.primary);
    (this.bladeHalo.material as THREE.MeshBasicMaterial).color.set(
      found.secondary
    );
    (this.tipFlare.material as THREE.SpriteMaterial).color.set(found.primary);
  }

  public setStyle(styleId: SaberStyleId): void {
    const found = SABER_STYLES.find((s) => s.id === styleId);
    if (found) {
      this.stylePreset = found;
    }
  }

  public setPersistTrails(persist: boolean): void {
    this.persistTrails = persist;
  }

  public setSmartShape(enabled: boolean): void {
    this.smartShapeEnabled = enabled;
  }

  private normalizedToWorld(nx: number, ny: number, nz = 0): THREE.Vector3 {
    const x = (nx - 0.5) * 2 * this.halfW;
    const y = (0.5 - ny) * 2 * this.halfH;
    const z = clamp(-nz * 0.8, -0.45, 0.45);
    return new THREE.Vector3(x, y, z);
  }

  public updatePointer(
    active: boolean,
    isDrawing: boolean,
    tipNorm: { x: number; y: number; z: number },
    baseNorm: { x: number; y: number; z: number },
    dtSeconds: number
  ): { speed: number } {
    this.saberVisible = active;
    const now = performance.now();
    const worldTip = this.normalizedToWorld(tipNorm.x, tipNorm.y, tipNorm.z);
    const worldBase = this.normalizedToWorld(baseNorm.x, baseNorm.y, baseNorm.z);

    if (active) {
      this.saberScale = Math.min(1, this.saberScale + dtSeconds * 9);
      this.saberGroup.visible = true;
      this.saberGroup.position.copy(worldTip);

      // Orient lightsaber along the finger direction (base -> tip)
      const dir = new THREE.Vector3().subVectors(worldTip, worldBase);
      if (dir.lengthSq() > 0.0001) {
        dir.normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir
        );
        this.saberGroup.quaternion.slerp(quat, 0.35);
      }

      // Compute speed
      if (this.hasLastTip && dtSeconds > 0) {
        const dist = worldTip.distanceTo(this.lastTipWorld);
        this.currentSpeed = dist / dtSeconds;
      } else {
        this.currentSpeed = 0;
      }
      this.lastTipWorld.copy(worldTip);
      this.hasLastTip = true;

      // Dynamic rainbow/galaxy color cycling
      this.rainbowHue = (this.rainbowHue + dtSeconds * 140) % 360;
      if (this.stylePreset.id === 'rainbow') {
        const c = hslToHex(this.rainbowHue, 100, 60);
        (this.bladeMid.material as THREE.MeshBasicMaterial).color.set(c);
        (this.tipFlare.material as THREE.SpriteMaterial).color.set(c);
      } else if (this.stylePreset.id === 'galaxy') {
        const c = hslToHex(260 + Math.sin(now * 0.002) * 50, 90, 65);
        (this.bladeMid.material as THREE.MeshBasicMaterial).color.set(c);
      }

      // Subtle plasma flicker
      const flicker = 0.92 + Math.sin(now * 0.045) * 0.08;
      this.saberGroup.scale.set(
        flicker,
        this.saberScale,
        flicker
      );

      // Emit ambient energy particles & velocity sparks
      const speedFactor = clamp(this.currentSpeed / 1.5, 0, 3);
      if (isDrawing || speedFactor > 0.6) {
        const count = Math.floor(
          (1 + speedFactor * 3) * this.stylePreset.sparkRate
        );
        this.spawnParticles(worldTip, count, speedFactor > 1.1);
      }

      // Drawing trail
      if (isDrawing) {
        this.addTrailPoint(worldTip, tipNorm.x, tipNorm.y, now);
      } else {
        this.endActiveStroke();
      }
    } else {
      this.saberScale = Math.max(0, this.saberScale - dtSeconds * 10);
      if (this.saberScale <= 0.01) {
        this.saberGroup.visible = false;
      } else {
        this.saberGroup.scale.set(1, this.saberScale, 1);
      }
      this.hasLastTip = false;
      this.currentSpeed = 0;
      this.endActiveStroke();
    }

    return { speed: this.currentSpeed };
  }

  private addTrailPoint(
    worldPos: THREE.Vector3,
    nx: number,
    ny: number,
    now: number
  ): void {
    if (!this.activeStroke) {
      this.activeStroke = {
        nodes: [],
        styleId: this.stylePreset.id,
        colorId: this.colorPreset.id,
        persistent: this.persistTrails,
        coreMesh: null,
        midMesh: null,
        haloMesh: null,
        dirty: true,
      };
      this.strokes.push(this.activeStroke);
    }

    const nodes = this.activeStroke.nodes;
    const last = nodes[nodes.length - 1];
    if (last) {
      const dist = Math.hypot(worldPos.x - last.x, worldPos.y - last.y);
      if (dist < 0.012) return; // Skip redundant micro-points
    }

    let colorHex = this.colorPreset.primary;
    let secondaryHex = this.colorPreset.secondary;

    if (this.stylePreset.id === 'rainbow') {
      colorHex = hslToHex(this.rainbowHue, 100, 58);
      secondaryHex = hslToHex(this.rainbowHue + 40, 100, 50);
    } else if (this.stylePreset.id === 'galaxy') {
      const hue = 250 + Math.sin(now * 0.003) * 55;
      colorHex = hslToHex(hue, 95, 62);
      secondaryHex = hslToHex(hue + 50, 90, 48);
    }

    // Apply electric lightning jitter if selected
    let px = worldPos.x;
    let py = worldPos.y;
    if (this.stylePreset.id === 'lightning') {
      px += (Math.random() - 0.5) * 0.032;
      py += (Math.random() - 0.5) * 0.032;
    }

    nodes.push({
      x: px,
      y: py,
      z: worldPos.z,
      nx,
      ny,
      createdAt: now,
      colorHex,
      secondaryHex,
      widthScale: clamp(1 + this.currentSpeed * 0.08, 0.9, 1.5),
    });

    this.activeStroke.dirty = true;

    // Cap total points for mobile/desktop performance
    if (nodes.length > DEFAULT_APP_CONFIG.performance.maxTrailPoints) {
      nodes.shift();
    }
  }

  public endActiveStroke(): void {
    if (!this.activeStroke) return;
    const finished = this.activeStroke;
    this.activeStroke = null;

    if (this.smartShapeEnabled && finished.nodes.length >= 16) {
      const pts2D: Point2D[] = finished.nodes.map((n) => ({
        x: n.nx,
        y: n.ny,
      }));
      const recognized = recognizeAndRefineShape(pts2D);
      if (recognized) {
        const now = performance.now();
        finished.nodes = recognized.points.map((p, idx) => {
          const w = this.normalizedToWorld(p.x, p.y, 0);
          return {
            x: w.x,
            y: w.y,
            z: w.z,
            nx: p.x,
            ny: p.y,
            createdAt: now,
            colorHex:
              finished.styleId === 'rainbow'
                ? hslToHex((idx / recognized.points.length) * 360, 100, 58)
                : this.colorPreset.primary,
            secondaryHex: this.colorPreset.secondary,
            widthScale: 1.15,
          };
        });
        finished.dirty = true;
        this.onShapeRecognized?.(recognized.label);
      }
    }
  }

  public stampShape(points: Point2D[]): void {
    if (points.length < 2) return;
    const now = performance.now();
    const stroke: Stroke = {
      nodes: points.map((p, idx) => {
        const w = this.normalizedToWorld(p.x, p.y, 0);
        return {
          x: w.x,
          y: w.y,
          z: w.z,
          nx: p.x,
          ny: p.y,
          createdAt: now,
          colorHex:
            this.stylePreset.id === 'rainbow'
              ? hslToHex((idx / points.length) * 360, 100, 58)
              : this.colorPreset.primary,
          secondaryHex: this.colorPreset.secondary,
          widthScale: 1.15,
        };
      }),
      styleId: this.stylePreset.id,
      colorId: this.colorPreset.id,
      persistent: true,
      coreMesh: null,
      midMesh: null,
      haloMesh: null,
      dirty: true,
    };
    this.strokes.push(stroke);

    // Burst of celebratory sparks at center
    const center = this.normalizedToWorld(0.5, 0.5, 0);
    this.spawnParticles(center, 36, true);
  }

  public clearAll(): void {
    this.activeStroke = null;
    for (const s of this.strokes) {
      this.disposeStrokeMeshes(s);
    }
    this.strokes = [];
    this.particles = [];
  }

  private disposeStrokeMeshes(stroke: Stroke): void {
    const meshes = [stroke.coreMesh, stroke.midMesh, stroke.haloMesh];
    for (const m of meshes) {
      if (m) {
        this.strokesGroup.remove(m);
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    }
    stroke.coreMesh = null;
    stroke.midMesh = null;
    stroke.haloMesh = null;
  }

  private spawnParticles(
    origin: THREE.Vector3,
    count: number,
    isSpark: boolean
  ): void {
    const baseColor = new THREE.Color(
      this.stylePreset.id === 'rainbow'
        ? hslToHex(this.rainbowHue, 100, 65)
        : this.colorPreset.primary
    );

    for (let i = 0; i < count; i++) {
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      const speed = isSpark ? 0.8 + Math.random() * 1.9 : 0.15 + Math.random() * 0.45;
      const angle = Math.random() * Math.PI * 2;
      const zVel = (Math.random() - 0.5) * 0.5;
      this.particles.push({
        x: origin.x + (Math.random() - 0.5) * 0.02,
        y: origin.y + (Math.random() - 0.5) * 0.02,
        z: origin.z,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed + (isSpark ? 0.2 : 0.05),
        vz: zVel,
        life: 0,
        maxLife: isSpark ? 0.28 + Math.random() * 0.35 : 0.5 + Math.random() * 0.6,
        color: isSpark ? new THREE.Color(0xffffff).lerp(baseColor, 0.45) : baseColor.clone(),
        size: isSpark ? 0.06 : 0.04,
      });
    }
  }

  public render(dtSeconds: number): void {
    const now = performance.now();

    // Update & prune fading strokes
    for (let i = this.strokes.length - 1; i >= 0; i--) {
      const stroke = this.strokes[i];
      const style =
        SABER_STYLES.find((s) => s.id === stroke.styleId) ?? this.stylePreset;

      if (!stroke.persistent) {
        const maxAgeMs = style.fadeSeconds * 1000;
        const beforeLen = stroke.nodes.length;
        stroke.nodes = stroke.nodes.filter((n) => now - n.createdAt < maxAgeMs);
        if (stroke.nodes.length !== beforeLen) {
          stroke.dirty = true;
        }
      }

      if (stroke.nodes.length < 2 && stroke !== this.activeStroke) {
        this.disposeStrokeMeshes(stroke);
        this.strokes.splice(i, 1);
        continue;
      }

      if (stroke.dirty || !stroke.persistent) {
        this.rebuildStrokeMeshes(stroke, style, now);
        stroke.dirty = false;
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dtSeconds;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= 0.9 * dtSeconds; // subtle gravity
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.x += p.vx * dtSeconds;
      p.y += p.vy * dtSeconds;
      p.z += p.vz * dtSeconds;
    }

    for (let i = 0; i < this.maxParticles; i++) {
      const idx = i * 3;
      if (i < this.particles.length) {
        const p = this.particles[i];
        const alpha = 1 - p.life / p.maxLife;
        this.particlePositions[idx] = p.x;
        this.particlePositions[idx + 1] = p.y;
        this.particlePositions[idx + 2] = p.z;
        this.particleColors[idx] = p.color.r * alpha;
        this.particleColors[idx + 1] = p.color.g * alpha;
        this.particleColors[idx + 2] = p.color.b * alpha;
      } else {
        this.particlePositions[idx] = 9999;
        this.particlePositions[idx + 1] = 9999;
        this.particlePositions[idx + 2] = 9999;
        this.particleColors[idx] = 0;
        this.particleColors[idx + 1] = 0;
        this.particleColors[idx + 2] = 0;
      }
    }
    this.particleGeom.attributes.position.needsUpdate = true;
    this.particleGeom.attributes.color.needsUpdate = true;

    this.renderer.render(this.scene, this.camera);
  }

  private rebuildStrokeMeshes(
    stroke: Stroke,
    style: SaberStylePreset,
    now: number
  ): void {
    this.disposeStrokeMeshes(stroke);
    if (stroke.nodes.length < 2) return;

    const maxAgeMs = style.fadeSeconds * 1000;

    stroke.haloMesh = this.buildRibbonMesh(
      stroke.nodes,
      style.haloWidth * 1.45,
      0.26,
      true,
      stroke.persistent ? 0 : maxAgeMs,
      now
    );
    stroke.midMesh = this.buildRibbonMesh(
      stroke.nodes,
      style.haloWidth * 0.65,
      0.72,
      false,
      stroke.persistent ? 0 : maxAgeMs,
      now
    );
    stroke.coreMesh = this.buildRibbonMesh(
      stroke.nodes,
      style.coreWidth,
      0.98,
      false,
      stroke.persistent ? 0 : maxAgeMs,
      now,
      true
    );

    this.strokesGroup.add(stroke.haloMesh, stroke.midMesh, stroke.coreMesh);
  }

  private buildRibbonMesh(
    nodes: TrailNode[],
    baseHalfWidth: number,
    baseOpacity: number,
    useSecondary: boolean,
    maxAgeMs: number,
    now: number,
    isWhiteCore = false
  ): THREE.Mesh {
    const count = nodes.length;
    const positions = new Float32Array(count * 2 * 3);
    const colors = new Float32Array(count * 2 * 3);
    const indices: number[] = [];

    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const curr = nodes[i];
      const prev = nodes[Math.max(0, i - 1)];
      const next = nodes[Math.min(count - 1, i + 1)];

      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;

      // Perpendicular normal in XY plane
      const nx = -ty;
      const ny = tx;

      const ageFade =
        maxAgeMs > 0 ? clamp(1 - (now - curr.createdAt) / maxAgeMs, 0, 1) : 1;
      const taper =
        i < 4 ? i / 4 : i > count - 4 ? (count - 1 - i) / 4 : 1;
      const hw =
        baseHalfWidth * curr.widthScale * (0.35 + 0.65 * ageFade) * Math.max(taper, 0.25);

      const vIdx = i * 2 * 3;
      positions[vIdx] = curr.x + nx * hw;
      positions[vIdx + 1] = curr.y + ny * hw;
      positions[vIdx + 2] = curr.z;

      positions[vIdx + 3] = curr.x - nx * hw;
      positions[vIdx + 4] = curr.y - ny * hw;
      positions[vIdx + 5] = curr.z;

      if (isWhiteCore) {
        tmpColor.setRGB(1, 1, 1);
      } else {
        tmpColor.set(useSecondary ? curr.secondaryHex : curr.colorHex);
      }

      const intensity = baseOpacity * ageFade;
      colors[vIdx] = tmpColor.r * intensity;
      colors[vIdx + 1] = tmpColor.g * intensity;
      colors[vIdx + 2] = tmpColor.b * intensity;

      colors[vIdx + 3] = tmpColor.r * intensity;
      colors[vIdx + 4] = tmpColor.g * intensity;
      colors[vIdx + 5] = tmpColor.b * intensity;

      if (i < count - 1) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setIndex(indices);

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    return new THREE.Mesh(geom, mat);
  }

  public dispose(): void {
    this.clearAll();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
