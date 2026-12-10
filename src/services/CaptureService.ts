export interface RecordedMedia {
  type: 'image' | 'video';
  url: string;
  blob: Blob;
  filename: string;
  mimeType: string;
}

export class CaptureService {
  private mediaRecorder: MediaRecorder | null = null;
  private recordedChunks: Blob[] = [];
  private isRecordingFlag = false;
  private compositeCanvas: HTMLCanvasElement | null = null;
  private rafId: number | null = null;

  public isRecording(): boolean {
    return this.isRecordingFlag;
  }

  /**
   * Draws video (matching object-cover + optional mirror) and WebGL overlay onto target canvas.
   */
  private drawCompositeFrame(
    ctx: CanvasRenderingContext2D,
    targetW: number,
    targetH: number,
    video: HTMLVideoElement | null,
    webglCanvas: HTMLCanvasElement,
    mirrored: boolean,
    demoMode: boolean
  ): void {
    ctx.clearRect(0, 0, targetW, targetH);

    if (demoMode || !video || video.readyState < 2 || video.videoWidth === 0) {
      // Cinematic dark cyber background in Demo Mode
      const grad = ctx.createRadialGradient(
        targetW * 0.5,
        targetH * 0.45,
        20,
        targetW * 0.5,
        targetH * 0.5,
        Math.max(targetW, targetH) * 0.75
      );
      grad.addColorStop(0, '#0b152b');
      grad.addColorStop(1, '#03050a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, targetW, targetH);
    } else {
      // Simulate CSS object-cover crop
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      const videoAspect = vw / vh;
      const targetAspect = targetW / targetH;

      let sx = 0;
      let sy = 0;
      let sw = vw;
      let sh = vh;

      if (videoAspect > targetAspect) {
        sw = vh * targetAspect;
        sx = (vw - sw) / 2;
      } else {
        sh = vw / targetAspect;
        sy = (vh - sh) / 2;
      }

      ctx.save();
      if (mirrored) {
        ctx.translate(targetW, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);
      ctx.restore();
    }

    // Draw Three.js lightsaber & light trails layer directly on top
    ctx.drawImage(webglCanvas, 0, 0, targetW, targetH);
  }

  public async capturePhoto(
    video: HTMLVideoElement | null,
    webglCanvas: HTMLCanvasElement,
    mirrored: boolean,
    demoMode: boolean
  ): Promise<RecordedMedia> {
    const w = webglCanvas.clientWidth || webglCanvas.width || 1280;
    const h = webglCanvas.clientHeight || webglCanvas.height || 720;

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    this.drawCompositeFrame(ctx, w, h, video, webglCanvas, mirrored, demoMode);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Photo capture failed'))),
        'image/png',
        0.95
      );
    });

    const url = URL.createObjectURL(blob);
    const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    return {
      type: 'image',
      url,
      blob,
      filename: `air-saber-ar-${ts}.png`,
      mimeType: 'image/png',
    };
  }

  public startRecording(
    video: HTMLVideoElement | null,
    webglCanvas: HTMLCanvasElement,
    mirrored: boolean,
    demoMode: boolean,
    audioStream: MediaStream | null
  ): void {
    if (this.isRecordingFlag) return;
    if (typeof MediaRecorder === 'undefined') {
      throw new Error('Video recording is not supported in this browser.');
    }

    const w = Math.min(webglCanvas.clientWidth || 1280, 1280);
    const h = Math.min(webglCanvas.clientHeight || 720, 720);

    this.compositeCanvas = document.createElement('canvas');
    this.compositeCanvas.width = w;
    this.compositeCanvas.height = h;
    const ctx = this.compositeCanvas.getContext('2d')!;

    this.isRecordingFlag = true;
    this.recordedChunks = [];

    const renderLoop = () => {
      if (!this.isRecordingFlag || !this.compositeCanvas) return;
      this.drawCompositeFrame(ctx, w, h, video, webglCanvas, mirrored, demoMode);
      this.rafId = requestAnimationFrame(renderLoop);
    };
    renderLoop();

    const canvasStream = this.compositeCanvas.captureStream(30);
    const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()];
    if (audioStream) {
      for (const audioTrack of audioStream.getAudioTracks()) {
        tracks.push(audioTrack);
      }
    }
    const combinedStream = new MediaStream(tracks);

    const mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm',
      'video/mp4',
    ];
    const mimeType =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

    this.mediaRecorder = mimeType
      ? new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 4_000_000 })
      : new MediaRecorder(combinedStream);

    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) {
        this.recordedChunks.push(e.data);
      }
    };

    this.mediaRecorder.start(250);
  }

  public stopRecording(): Promise<RecordedMedia> {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder || !this.isRecordingFlag) {
        reject(new Error('No active recording'));
        return;
      }

      const recorder = this.mediaRecorder;
      const usedMime = recorder.mimeType || 'video/webm';

      recorder.onstop = () => {
        this.isRecordingFlag = false;
        if (this.rafId !== null) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
        const blob = new Blob(this.recordedChunks, { type: usedMime });
        const url = URL.createObjectURL(blob);
        const ext = usedMime.includes('mp4') ? 'mp4' : 'webm';
        const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

        this.recordedChunks = [];
        this.mediaRecorder = null;
        this.compositeCanvas = null;

        resolve({
          type: 'video',
          url,
          blob,
          filename: `air-saber-ar-${ts}.${ext}`,
          mimeType: usedMime,
        });
      };

      recorder.stop();
    });
  }

  public downloadMedia(media: RecordedMedia): void {
    const a = document.createElement('a');
    a.href = media.url;
    a.download = media.filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  public async shareMedia(media: RecordedMedia): Promise<boolean> {
    if (!navigator.share) return false;
    const file = new File([media.blob], media.filename, { type: media.mimeType });
    if (navigator.canShare && !navigator.canShare({ files: [file] })) {
      return false;
    }
    await navigator.share({
      title: 'AIR SABER AR – Light Painting',
      text: 'Created in the air with AIR SABER AR!',
      files: [file],
    });
    return true;
  }
}
