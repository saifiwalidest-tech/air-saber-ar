import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision';
import { DEFAULT_APP_CONFIG, type GestureType } from '../config/appConfig';
import { GestureRecognizer, type NormalizedLandmark } from './GestureRecognizer';
import { OneEuroFilter3D } from './OneEuroFilter';

export interface TrackedHandFrame {
  detected: boolean;
  handedness: 'Left' | 'Right' | 'Unknown';
  gesture: GestureType;
  confidence: number;
  /** Normalized [0..1] screen coordinates (mirrored if front camera) */
  indexTip: { x: number; y: number; z: number };
  /** Index MCP base for saber hilt orientation */
  indexBase: { x: number; y: number; z: number };
  /** Wrist position */
  wrist: { x: number; y: number; z: number };
  landmarks: NormalizedLandmark[];
  timestampMs: number;
}

export class HandTracker {
  private landmarker: HandLandmarker | null = null;
  private isInitializing = false;
  private recognizer = new GestureRecognizer();
  private tipFilter: OneEuroFilter3D;
  private baseFilter: OneEuroFilter3D;
  private lastVideoTime = -1;
  private lastResult: HandLandmarkerResult | null = null;

  constructor(
    minCutoff = DEFAULT_APP_CONFIG.smoothing.minCutoff,
    beta = DEFAULT_APP_CONFIG.smoothing.beta
  ) {
    this.tipFilter = new OneEuroFilter3D(minCutoff, beta);
    this.baseFilter = new OneEuroFilter3D(minCutoff, beta);
  }

  public isReady(): boolean {
    return this.landmarker !== null;
  }

  public updateSmoothing(minCutoff: number, beta: number): void {
    this.tipFilter.updateParams(minCutoff, beta);
    this.baseFilter.updateParams(minCutoff, beta);
  }

  public async initialize(): Promise<'GPU' | 'CPU'> {
    if (this.landmarker) return 'GPU';
    if (this.isInitializing) {
      while (this.isInitializing) {
        await new Promise((r) => setTimeout(r, 50));
      }
      return 'GPU';
    }

    this.isInitializing = true;
    try {
      const vision = await FilesetResolver.forVisionTasks(
        DEFAULT_APP_CONFIG.mediapipe.wasmBaseUrl
      );

      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: DEFAULT_APP_CONFIG.mediapipe.modelAssetPath,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: DEFAULT_APP_CONFIG.mediapipe.numHands,
          minHandDetectionConfidence:
            DEFAULT_APP_CONFIG.mediapipe.minDetectionConfidence,
          minHandPresenceConfidence:
            DEFAULT_APP_CONFIG.mediapipe.minPresenceConfidence,
          minTrackingConfidence:
            DEFAULT_APP_CONFIG.mediapipe.minTrackingConfidence,
        });
        return 'GPU';
      } catch {
        // Fallback to CPU delegate if WebGL GPU delegate is unavailable
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: DEFAULT_APP_CONFIG.mediapipe.modelAssetPath,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: DEFAULT_APP_CONFIG.mediapipe.numHands,
          minHandDetectionConfidence:
            DEFAULT_APP_CONFIG.mediapipe.minDetectionConfidence,
          minHandPresenceConfidence:
            DEFAULT_APP_CONFIG.mediapipe.minPresenceConfidence,
          minTrackingConfidence:
            DEFAULT_APP_CONFIG.mediapipe.minTrackingConfidence,
        });
        return 'CPU';
      }
    } finally {
      this.isInitializing = false;
    }
  }

  public processVideoFrame(
    video: HTMLVideoElement,
    timestampMs: number,
    mirrored: boolean
  ): TrackedHandFrame {
    if (
      !this.landmarker ||
      video.readyState < 2 ||
      video.videoWidth === 0 ||
      video.videoHeight === 0
    ) {
      return this.emptyFrame(timestampMs);
    }

    if (video.currentTime !== this.lastVideoTime) {
      this.lastVideoTime = video.currentTime;
      this.lastResult = this.landmarker.detectForVideo(video, timestampMs);
    }

    const result = this.lastResult;
    if (!result || !result.landmarks || result.landmarks.length === 0) {
      this.recognizer.reset();
      this.tipFilter.reset();
      this.baseFilter.reset();
      return this.emptyFrame(timestampMs);
    }

    // Use primary detected hand (index 0)
    const rawLandmarks = result.landmarks[0];
    const landmarks: NormalizedLandmark[] = rawLandmarks.map((lm) => ({
      x: mirrored ? 1 - lm.x : lm.x,
      y: lm.y,
      z: lm.z,
    }));

    const gestureRes = this.recognizer.classify(landmarks);

    const rawTip = landmarks[8]; // Index fingertip
    const rawBase = landmarks[5]; // Index MCP
    const rawWrist = landmarks[0];

    const smoothTip = this.tipFilter.filter(
      rawTip.x,
      rawTip.y,
      rawTip.z,
      timestampMs
    );
    const smoothBase = this.baseFilter.filter(
      rawBase.x,
      rawBase.y,
      rawBase.z,
      timestampMs
    );

    const rawHandedness =
      result.handednesses?.[0]?.[0]?.categoryName ?? 'Unknown';
    const handedness: 'Left' | 'Right' | 'Unknown' =
      rawHandedness === 'Left' || rawHandedness === 'Right'
        ? rawHandedness
        : 'Unknown';

    return {
      detected: true,
      handedness,
      gesture: gestureRes.gesture,
      confidence: gestureRes.confidence,
      indexTip: smoothTip,
      indexBase: smoothBase,
      wrist: rawWrist,
      landmarks,
      timestampMs,
    };
  }

  private emptyFrame(timestampMs: number): TrackedHandFrame {
    return {
      detected: false,
      handedness: 'Unknown',
      gesture: 'none',
      confidence: 0,
      indexTip: { x: 0.5, y: 0.5, z: 0 },
      indexBase: { x: 0.5, y: 0.6, z: 0 },
      wrist: { x: 0.5, y: 0.7, z: 0 },
      landmarks: [],
      timestampMs,
    };
  }

  public dispose(): void {
    this.landmarker?.close();
    this.landmarker = null;
    this.recognizer.reset();
    this.tipFilter.reset();
    this.baseFilter.reset();
  }
}
