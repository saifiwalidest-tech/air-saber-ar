export interface DeviceCapabilities {
  isMobile: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  supportsWebGL: boolean;
  supportsWebXR: boolean;
  supportsMediaRecorder: boolean;
  supportsWebShare: boolean;
  isSecureContext: boolean;
  devicePixelRatio: number;
}

export async function detectDeviceCapabilities(): Promise<DeviceCapabilities> {
  const ua = navigator.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid || window.innerWidth < 768;

  let supportsWebGL = false;
  try {
    const canvas = document.createElement('canvas');
    supportsWebGL = !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    supportsWebGL = false;
  }

  let supportsWebXR = false;
  try {
    if ('xr' in navigator && navigator.xr) {
      supportsWebXR = await navigator.xr.isSessionSupported('immersive-ar');
    }
  } catch {
    supportsWebXR = false;
  }

  const supportsMediaRecorder = typeof window.MediaRecorder !== 'undefined';
  const supportsWebShare = typeof navigator.share === 'function';
  const isSecureContext =
    window.isSecureContext ||
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';

  return {
    isMobile,
    isIOS,
    isAndroid,
    supportsWebGL,
    supportsWebXR,
    supportsMediaRecorder,
    supportsWebShare,
    isSecureContext,
    devicePixelRatio: Math.min(window.devicePixelRatio || 1, isMobile ? 1.75 : 2),
  };
}
