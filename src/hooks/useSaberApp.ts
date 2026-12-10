import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from '../audio/AudioEngine';
import {
  CameraService,
  type CameraErrorInfo,
  type CameraFacingMode,
} from '../camera/CameraService';
import {
  DEFAULT_APP_CONFIG,
  type GestureAction,
  type GestureMapping,
  type GestureType,
  SABER_COLORS,
  type SaberColorId,
  type SaberStyleId,
  type ShapePresetId,
} from '../config/appConfig';
import { SaberEngine } from '../effects/SaberEngine';
import { generateShapePreset } from '../effects/ShapeRecognizer';
import { HandTracker } from '../hand-tracking/HandTracker';
import { CaptureService, type RecordedMedia } from '../services/CaptureService';
import { detectDeviceCapabilities } from '../utils/device';

export type ExperiencePhase = 'landing' | 'starting' | 'active';

export interface TrackingStatus {
  handDetected: boolean;
  handedness: 'Left' | 'Right' | 'Unknown';
  gesture: GestureType;
  modelReady: boolean;
  delegate: 'GPU' | 'CPU' | 'N/A';
  fps: number;
}

export function useSaberApp() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const cameraRef = useRef(new CameraService());
  const trackerRef = useRef(new HandTracker());
  const audioRef = useRef(new AudioEngine());
  const captureRef = useRef(new CaptureService());
  const engineRef = useRef<SaberEngine | null>(null);

  const [phase, setPhase] = useState<ExperiencePhase>('landing');
  const [cameraActive, setCameraActive] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user');
  const [cameraError, setCameraError] = useState<CameraErrorInfo | null>(null);
  const [supportsWebXR, setSupportsWebXR] = useState(false);

  const [selectedColor, setSelectedColor] = useState<SaberColorId>(
    DEFAULT_APP_CONFIG.defaultColor
  );
  const [selectedStyle, setSelectedStyle] = useState<SaberStyleId>(
    DEFAULT_APP_CONFIG.defaultStyle
  );
  const [isPaused, setIsPaused] = useState(false);
  const [persistTrails, setPersistTrails] = useState(
    DEFAULT_APP_CONFIG.defaultTrailPersist
  );
  const [smartShape, setSmartShape] = useState(
    DEFAULT_APP_CONFIG.defaultSmartShape
  );
  const [gestureMap, setGestureMap] = useState<GestureMapping>(
    DEFAULT_APP_CONFIG.defaultGestures
  );

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [volume, setVolume] = useState(0.7);
  const [smoothingCutoff, setSmoothingCutoff] = useState(
    DEFAULT_APP_CONFIG.smoothing.minCutoff
  );

  const [isRecording, setIsRecording] = useState(false);
  const [recordedMedia, setRecordedMedia] = useState<RecordedMedia | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [tracking, setTracking] = useState<TrackingStatus>({
    handDetected: false,
    handedness: 'Unknown',
    gesture: 'none',
    modelReady: false,
    delegate: 'N/A',
    fps: 0,
  });

  // Mutable refs for animation loop
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;
  const demoModeRef = useRef(demoMode);
  demoModeRef.current = demoMode;
  const cameraActiveRef = useRef(cameraActive);
  cameraActiveRef.current = cameraActive;
  const facingModeRef = useRef(facingMode);
  facingModeRef.current = facingMode;
  const gestureMapRef = useRef(gestureMap);
  gestureMapRef.current = gestureMap;

  const pointerDemoRef = useRef({
    down: false,
    x: 0.5,
    y: 0.5,
  });

  const lastGestureRef = useRef<GestureType>('none');
  const lastActionTimeRef = useRef<Record<string, number>>({});
  const saberWasActiveRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  // Initialize Three.js SaberEngine once host is mounted
  useEffect(() => {
    let mounted = true;
    let engine: SaberEngine | null = null;

    const setup = async () => {
      const caps = await detectDeviceCapabilities();
      if (!mounted) return;
      setSupportsWebXR(caps.supportsWebXR);

      if (canvasHostRef.current && !engineRef.current) {
        engine = new SaberEngine(canvasHostRef.current, caps.devicePixelRatio);
        engine.onShapeRecognized = (label) => {
          audioRef.current.playShapeSnap();
          showToast(`Smart Shape: ${label} Refined`);
        };
        engineRef.current = engine;
      }
    };

    setup();

    const onResize = () => {
      if (canvasHostRef.current && engineRef.current) {
        engineRef.current.resize(
          canvasHostRef.current.clientWidth,
          canvasHostRef.current.clientHeight
        );
      }
    };
    window.addEventListener('resize', onResize);

    return () => {
      mounted = false;
      window.removeEventListener('resize', onResize);
      engine?.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  // Sync engine settings
  useEffect(() => {
    engineRef.current?.setColor(selectedColor);
  }, [selectedColor]);

  useEffect(() => {
    engineRef.current?.setStyle(selectedStyle);
  }, [selectedStyle]);

  useEffect(() => {
    engineRef.current?.setPersistTrails(persistTrails);
  }, [persistTrails]);

  useEffect(() => {
    engineRef.current?.setSmartShape(smartShape);
  }, [smartShape]);

  useEffect(() => {
    audioRef.current.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    audioRef.current.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    trackerRef.current.updateSmoothing(
      smoothingCutoff,
      DEFAULT_APP_CONFIG.smoothing.beta
    );
  }, [smoothingCutoff]);

  const executeGestureAction = useCallback(
    (action: GestureAction) => {
      const now = performance.now();
      const cooldown = 900;
      if (now - (lastActionTimeRef.current[action] ?? 0) < cooldown) {
        return;
      }
      lastActionTimeRef.current[action] = now;

      switch (action) {
        case 'toggle_pause':
          setIsPaused((prev) => {
            const next = !prev;
            showToast(next ? 'Drawing Paused' : 'Drawing Resumed');
            return next;
          });
          break;
        case 'clear_canvas':
          engineRef.current?.clearAll();
          audioRef.current.playClear();
          showToast('Light Canvas Cleared');
          break;
        case 'cycle_color': {
          setSelectedColor((prev) => {
            const idx = SABER_COLORS.findIndex((c) => c.id === prev);
            const next = SABER_COLORS[(idx + 1) % SABER_COLORS.length];
            showToast(`Crystal: ${next.name}`);
            return next.id;
          });
          break;
        }
        default:
          break;
      }
    },
    [showToast]
  );

  // Main real-time AR render & tracking loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = lastTime;

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      frameCount++;

      const engine = engineRef.current;
      if (engine) {
        let saberActive = false;
        let isDrawing = false;
        let tip = { x: 0.5, y: 0.5, z: 0 };
        let base = { x: 0.5, y: 0.65, z: 0 };

        if (demoModeRef.current) {
          const p = pointerDemoRef.current;
          saberActive = true;
          isDrawing = p.down && !isPausedRef.current;
          tip = { x: p.x, y: p.y, z: 0 };
          base = { x: p.x - 0.04, y: p.y + 0.14, z: 0 };
        } else if (
          cameraActiveRef.current &&
          videoRef.current &&
          trackerRef.current.isReady()
        ) {
          const mirrored = facingModeRef.current === 'user';
          const hand = trackerRef.current.processVideoFrame(
            videoRef.current,
            now,
            mirrored
          );

          if (hand.detected) {
            tip = hand.indexTip;
            base = hand.indexBase;

            const gesture = hand.gesture;
            const mappedAction: GestureAction =
              gesture === 'index_up' ||
              gesture === 'pinch' ||
              gesture === 'fist' ||
              gesture === 'open_palm'
                ? gestureMapRef.current[gesture]
                : 'none';

            // Handle edge-triggered actions when gesture changes
            if (gesture !== lastGestureRef.current) {
              if (
                mappedAction === 'toggle_pause' ||
                mappedAction === 'clear_canvas' ||
                mappedAction === 'cycle_color'
              ) {
                executeGestureAction(mappedAction);
              }
              lastGestureRef.current = gesture;
            }

            if (mappedAction === 'hide_saber') {
              saberActive = false;
              isDrawing = false;
            } else if (mappedAction === 'pause_draw') {
              saberActive = true;
              isDrawing = false;
            } else if (mappedAction === 'draw') {
              saberActive = true;
              isDrawing = !isPausedRef.current;
            } else if (gesture === 'index_up' || gesture === 'victory') {
              saberActive = true;
              isDrawing = !isPausedRef.current;
            } else {
              // Saber stays visible on index tip when hand is open unless hidden
              saberActive = gesture !== 'fist';
              isDrawing = false;
            }

            if (now - fpsTimer > 200) {
              setTracking((prev) => ({
                ...prev,
                handDetected: true,
                handedness: hand.handedness,
                gesture: hand.gesture,
              }));
            }
          } else {
            lastGestureRef.current = 'none';
            if (now - fpsTimer > 200) {
              setTracking((prev) => ({
                ...prev,
                handDetected: false,
                handedness: 'Unknown',
                gesture: 'none',
              }));
            }
          }
        }

        // Audio ignition / deactivation transitions
        if (saberActive && !saberWasActiveRef.current) {
          audioRef.current.playIgnition();
        } else if (!saberActive && saberWasActiveRef.current) {
          audioRef.current.playDeactivate();
        }
        saberWasActiveRef.current = saberActive;

        const { speed } = engine.updatePointer(
          saberActive,
          isDrawing,
          tip,
          base,
          dt
        );
        audioRef.current.updateMotion(speed, isDrawing);
        engine.render(dt);
      }

      if (now - fpsTimer >= 1000) {
        const fps = Math.round((frameCount * 1000) / (now - fpsTimer));
        frameCount = 0;
        fpsTimer = now;
        setTracking((prev) => ({ ...prev, fps }));
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [executeGestureAction]);

  const startCamera = useCallback(
    async (mode: CameraFacingMode = facingMode) => {
      if (!videoRef.current) return;
      setCameraError(null);
      setPhase('starting');

      try {
        await audioRef.current.init();
        await cameraRef.current.start(videoRef.current, { facingMode: mode });
        setCameraActive(true);
        setDemoMode(false);
        setFacingMode(mode);

        // Initialize MediaPipe HandLandmarker
        const delegate = await trackerRef.current.initialize();
        setTracking((prev) => ({
          ...prev,
          modelReady: true,
          delegate,
        }));
        setPhase('active');
        showToast(
          `AR Camera & Hand Tracking Ready (${delegate})`
        );
      } catch (err) {
        const info = err as CameraErrorInfo;
        setCameraError({
          code: info.code || 'UNKNOWN',
          message:
            info.message ||
            'Unable to access camera. Switched to Interactive Demo Mode.',
        });
        setCameraActive(false);
        setDemoMode(true);
        setPhase('active');
      }
    },
    [facingMode, showToast]
  );

  const startDemoMode = useCallback(async () => {
    await audioRef.current.init();
    cameraRef.current.stop();
    setCameraActive(false);
    setCameraError(null);
    setDemoMode(true);
    setPhase('active');
    showToast('Interactive Demo Mode: Drag with mouse or touch');
  }, [showToast]);

  const switchCamera = useCallback(async () => {
    const next: CameraFacingMode = facingMode === 'user' ? 'environment' : 'user';
    await startCamera(next);
  }, [facingMode, startCamera]);

  const toggleCamera = useCallback(async () => {
    if (cameraActive) {
      cameraRef.current.stop();
      setCameraActive(false);
      setDemoMode(true);
      showToast('Camera Paused – Demo Mode Active');
    } else {
      await startCamera(facingMode);
    }
  }, [cameraActive, facingMode, startCamera, showToast]);

  const clearCanvas = useCallback(() => {
    engineRef.current?.clearAll();
    audioRef.current.playClear();
    showToast('Light Trails Cleared');
  }, [showToast]);

  const stampShape = useCallback(
    (preset: ShapePresetId) => {
      if (preset === 'freehand') return;
      const pts = generateShapePreset(preset);
      engineRef.current?.stampShape(pts);
      audioRef.current.playShapeSnap();
      showToast(`Projected ${preset.replace('_', ' ').toUpperCase()}`);
    },
    [showToast]
  );

  const capturePhoto = useCallback(async () => {
    if (!engineRef.current) return;
    try {
      const media = await captureRef.current.capturePhoto(
        videoRef.current,
        engineRef.current.getCanvas(),
        facingMode === 'user',
        demoMode
      );
      setRecordedMedia(media);
      showToast('Photo Captured!');
    } catch {
      showToast('Could not capture photo');
    }
  }, [demoMode, facingMode, showToast]);

  const toggleRecording = useCallback(async () => {
    if (!engineRef.current) return;
    if (isRecording) {
      try {
        const media = await captureRef.current.stopRecording();
        setIsRecording(false);
        setRecordedMedia(media);
        showToast('Video Recording Saved');
      } catch {
        setIsRecording(false);
      }
    } else {
      try {
        captureRef.current.startRecording(
          videoRef.current,
          engineRef.current.getCanvas(),
          facingMode === 'user',
          demoMode,
          audioRef.current.getAudioStream()
        );
        setIsRecording(true);
        showToast('Recording AR Experience...');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Recording not supported'
        );
      }
    }
  }, [demoMode, facingMode, isRecording, showToast]);

  const updateDemoPointer = useCallback(
    (xNorm: number, yNorm: number, down: boolean) => {
      pointerDemoRef.current.x = xNorm;
      pointerDemoRef.current.y = yNorm;
      pointerDemoRef.current.down = down;
    },
    []
  );

  const downloadRecordedMedia = useCallback(() => {
    if (recordedMedia) {
      captureRef.current.downloadMedia(recordedMedia);
    }
  }, [recordedMedia]);

  const shareRecordedMedia = useCallback(async () => {
    if (!recordedMedia) return;
    try {
      const shared = await captureRef.current.shareMedia(recordedMedia);
      if (!shared) {
        captureRef.current.downloadMedia(recordedMedia);
        showToast('Downloaded file (Web Share unavailable)');
      }
    } catch {
      // User cancelled share
    }
  }, [recordedMedia, showToast]);

  return {
    videoRef,
    canvasHostRef,
    phase,
    cameraActive,
    demoMode,
    facingMode,
    cameraError,
    supportsWebXR,
    selectedColor,
    setSelectedColor,
    selectedStyle,
    setSelectedStyle,
    isPaused,
    setIsPaused,
    persistTrails,
    setPersistTrails,
    smartShape,
    setSmartShape,
    gestureMap,
    setGestureMap,
    soundEnabled,
    setSoundEnabled,
    volume,
    setVolume,
    smoothingCutoff,
    setSmoothingCutoff,
    isRecording,
    recordedMedia,
    setRecordedMedia,
    toastMessage,
    tracking,
    startCamera,
    startDemoMode,
    switchCamera,
    toggleCamera,
    clearCanvas,
    stampShape,
    capturePhoto,
    toggleRecording,
    updateDemoPointer,
    downloadRecordedMedia,
    shareRecordedMedia,
  };
}
