export type CameraFacingMode = 'user' | 'environment';

export interface CameraStartOptions {
  facingMode: CameraFacingMode;
  width?: number;
  height?: number;
  deviceId?: string;
}

export interface CameraErrorInfo {
  code: 'PERMISSION_DENIED' | 'NOT_FOUND' | 'INSECURE_CONTEXT' | 'OVERCONSTRAINED' | 'UNSUPPORTED' | 'UNKNOWN';
  message: string;
}

export class CameraService {
  private stream: MediaStream | null = null;

  public getStream(): MediaStream | null {
    return this.stream;
  }

  public async start(
    videoElement: HTMLVideoElement,
    options: CameraStartOptions
  ): Promise<{ width: number; height: number }> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const isSecure =
        window.isSecureContext ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1';

      throw {
        code: isSecure ? 'UNSUPPORTED' : 'INSECURE_CONTEXT',
        message: isSecure
          ? 'Camera API (getUserMedia) is not supported in this browser.'
          : 'Camera access requires HTTPS (or localhost). Please open the app over HTTPS.',
      } satisfies CameraErrorInfo;
    }

    this.stop();

    const idealWidth = options.width ?? 1280;
    const idealHeight = options.height ?? 720;

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: options.deviceId
        ? {
            deviceId: { exact: options.deviceId },
            width: { ideal: idealWidth },
            height: { ideal: idealHeight },
            frameRate: { ideal: 30, max: 60 },
          }
        : {
            facingMode: { ideal: options.facingMode },
            width: { ideal: idealWidth },
            height: { ideal: idealHeight },
            frameRate: { ideal: 30, max: 60 },
          },
    };

    try {
      this.stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      // Fallback to basic video constraints if ideal constraints fail on older devices
      if (
        err instanceof DOMException &&
        (err.name === 'OverconstrainedError' || err.name === 'ConstraintNotSatisfiedError')
      ) {
        try {
          this.stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: options.facingMode },
          });
        } catch (fallbackErr) {
          throw this.mapError(fallbackErr);
        }
      } else {
        throw this.mapError(err);
      }
    }

    videoElement.srcObject = this.stream;
    videoElement.playsInline = true;
    videoElement.muted = true;
    videoElement.setAttribute('playsinline', 'true');
    videoElement.setAttribute('webkit-playsinline', 'true');

    await new Promise<void>((resolve, reject) => {
      const onLoaded = () => {
        cleanup();
        resolve();
      };
      const onError = () => {
        cleanup();
        reject({
          code: 'UNKNOWN',
          message: 'Failed to initialize video stream playback.',
        } satisfies CameraErrorInfo);
      };
      const cleanup = () => {
        videoElement.removeEventListener('loadedmetadata', onLoaded);
        videoElement.removeEventListener('error', onError);
      };
      videoElement.addEventListener('loadedmetadata', onLoaded);
      videoElement.addEventListener('error', onError);
    });

    await videoElement.play();

    return {
      width: videoElement.videoWidth || idealWidth,
      height: videoElement.videoHeight || idealHeight,
    };
  }

  public stop(): void {
    if (this.stream) {
      for (const track of this.stream.getTracks()) {
        track.stop();
      }
      this.stream = null;
    }
  }

  public async listVideoDevices(): Promise<MediaDeviceInfo[]> {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput');
  }

  private mapError(err: unknown): CameraErrorInfo {
    if (err instanceof DOMException) {
      switch (err.name) {
        case 'NotAllowedError':
        case 'PermissionDeniedError':
          return {
            code: 'PERMISSION_DENIED',
            message:
              'Camera permission was denied. Please allow camera access in your browser settings or use Demo Mode.',
          };
        case 'NotFoundError':
        case 'DevicesNotFoundError':
          return {
            code: 'NOT_FOUND',
            message:
              'No camera device was detected. You can still test all lightsaber effects in Interactive Demo Mode.',
          };
        case 'NotReadableError':
        case 'TrackStartError':
          return {
            code: 'UNKNOWN',
            message:
              'Camera is currently in use by another application. Close other apps using the camera and retry.',
          };
        case 'OverconstrainedError':
          return {
            code: 'OVERCONSTRAINED',
            message: 'Selected camera does not support the requested resolution.',
          };
        case 'SecurityError':
          return {
            code: 'INSECURE_CONTEXT',
            message: 'Camera access is blocked on insecure origins. Use HTTPS.',
          };
      }
    }

    return {
      code: 'UNKNOWN',
      message:
        err instanceof Error
          ? err.message
          : 'Unable to access camera. Demo Mode is available.',
    };
  }
}
