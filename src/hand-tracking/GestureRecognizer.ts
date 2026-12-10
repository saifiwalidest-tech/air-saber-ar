import type { GestureType } from '../config/appConfig';
import { dist2D } from '../utils/math';

export interface NormalizedLandmark {
  x: number;
  y: number;
  z: number;
}

export interface GestureResult {
  gesture: GestureType;
  confidence: number;
  pinchDistance: number;
  extendedFingers: number;
}

/**
 * Classifies 21 MediaPipe hand landmarks into intuitive Air Saber control gestures.
 * Uses palm-size-normalized distances so it works accurately at any distance from camera.
 */
export class GestureRecognizer {
  private stableGesture: GestureType = 'none';
  private candidateGesture: GestureType = 'none';
  private candidateFrames = 0;

  public classify(landmarks: NormalizedLandmark[]): GestureResult {
    if (landmarks.length < 21) {
      return {
        gesture: 'none',
        confidence: 0,
        pinchDistance: 1,
        extendedFingers: 0,
      };
    }

    const wrist = landmarks[0];
    const thumbCmc = landmarks[1];
    const thumbMcp = landmarks[2];
    const thumbIp = landmarks[3];
    const thumbTip = landmarks[4];

    const indexMcp = landmarks[5];
    const indexPip = landmarks[6];
    const indexTip = landmarks[8];

    const middleMcp = landmarks[9];
    const middlePip = landmarks[10];
    const middleTip = landmarks[12];

    const ringMcp = landmarks[13];
    const ringPip = landmarks[14];
    const ringTip = landmarks[16];

    const pinkyMcp = landmarks[17];
    const pinkyPip = landmarks[18];
    const pinkyTip = landmarks[20];

    // Palm reference scale (wrist to middle MCP)
    const palmScale = Math.max(dist2D(wrist, middleMcp), 0.05);

    const isFingerExtended = (
      tip: NormalizedLandmark,
      pip: NormalizedLandmark,
      mcp: NormalizedLandmark
    ): boolean => {
      const tipToWrist = dist2D(tip, wrist);
      const pipToWrist = dist2D(pip, wrist);
      const tipToMcp = dist2D(tip, mcp);
      return tipToWrist > pipToWrist * 1.08 && tipToMcp > palmScale * 0.42;
    };

    const indexExtended = isFingerExtended(indexTip, indexPip, indexMcp);
    const middleExtended = isFingerExtended(middleTip, middlePip, middleMcp);
    const ringExtended = isFingerExtended(ringTip, ringPip, ringMcp);
    const pinkyExtended = isFingerExtended(pinkyTip, pinkyPip, pinkyMcp);

    // Thumb extension measured against pinky MCP & index MCP
    const thumbOut =
      dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.05 &&
      dist2D(thumbTip, thumbCmc) > dist2D(thumbMcp, thumbCmc) * 1.1;

    const pinchDist = dist2D(thumbTip, indexTip) / palmScale;
    const extendedCount =
      (thumbOut ? 1 : 0) +
      (indexExtended ? 1 : 0) +
      (middleExtended ? 1 : 0) +
      (ringExtended ? 1 : 0) +
      (pinkyExtended ? 1 : 0);

    let rawGesture: GestureType = 'none';
    let confidence = 0.7;

    if (pinchDist < 0.34) {
      rawGesture = 'pinch';
      confidence = 0.92;
    } else if (
      !indexExtended &&
      !middleExtended &&
      !ringExtended &&
      !pinkyExtended
    ) {
      rawGesture = 'fist';
      confidence = 0.9;
    } else if (
      indexExtended &&
      middleExtended &&
      ringExtended &&
      pinkyExtended
    ) {
      rawGesture = 'open_palm';
      confidence = 0.93;
    } else if (
      indexExtended &&
      !middleExtended &&
      !ringExtended &&
      !pinkyExtended
    ) {
      rawGesture = 'index_up';
      confidence = 0.95;
    } else if (
      indexExtended &&
      middleExtended &&
      !ringExtended &&
      !pinkyExtended
    ) {
      rawGesture = 'victory';
      confidence = 0.85;
    } else if (indexExtended) {
      // Fallback: if index is clearly up while other fingers are partially curled
      rawGesture = 'index_up';
      confidence = 0.72;
    }

    // Temporal debounce: require 3 frames for open_palm/fist, 2 frames for index/pinch
    const requiredFrames =
      rawGesture === 'open_palm' || rawGesture === 'fist' ? 4 : 2;

    if (rawGesture === this.candidateGesture) {
      this.candidateFrames++;
    } else {
      this.candidateGesture = rawGesture;
      this.candidateFrames = 1;
    }

    if (this.candidateFrames >= requiredFrames) {
      this.stableGesture = rawGesture;
    }

    return {
      gesture: this.stableGesture,
      confidence,
      pinchDistance: pinchDist,
      extendedFingers: extendedCount,
    };
  }

  public reset(): void {
    this.stableGesture = 'none';
    this.candidateGesture = 'none';
    this.candidateFrames = 0;
  }
}
