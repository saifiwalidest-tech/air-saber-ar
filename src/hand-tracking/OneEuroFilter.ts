/**
 * 1€ (One Euro) Filter for real-time noisy signal smoothing with minimal latency.
 * Ideal for fast hand/finger tracking: heavy smoothing when still, zero lag when swinging fast.
 */
class LowPassFilter {
  private y: number | null = null;
  private s: number | null = null;

  public filterWithAlpha(value: number, alpha: number): number {
    if (this.y === null || this.s === null) {
      this.y = value;
      this.s = value;
      return value;
    }
    this.y = value;
    this.s = alpha * value + (1 - alpha) * this.s;
    return this.s;
  }

  public hasLastRawValue(): boolean {
    return this.y !== null;
  }

  public lastRawValue(): number {
    return this.y ?? 0;
  }

  public reset(): void {
    this.y = null;
    this.s = null;
  }
}

export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  private xFilter = new LowPassFilter();
  private dxFilter = new LowPassFilter();
  private lastTime: number | null = null;

  constructor(minCutoff = 1.6, beta = 0.035, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  public updateParams(minCutoff: number, beta: number, dCutoff = 1.0): void {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  public reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.lastTime = null;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dt);
  }

  public filter(value: number, timestampMs: number): number {
    if (this.lastTime === null) {
      this.lastTime = timestampMs;
      return this.xFilter.filterWithAlpha(value, 1.0);
    }

    const dt = Math.max((timestampMs - this.lastTime) / 1000, 1 / 240);
    this.lastTime = timestampMs;

    const dValue = this.xFilter.hasLastRawValue()
      ? (value - this.xFilter.lastRawValue()) / dt
      : 0;

    const edValue = this.dxFilter.filterWithAlpha(
      dValue,
      this.alpha(this.dCutoff, dt)
    );
    const cutoff = this.minCutoff + this.beta * Math.abs(edValue);
    return this.xFilter.filterWithAlpha(value, this.alpha(cutoff, dt));
  }
}

export class OneEuroFilter3D {
  private fx: OneEuroFilter;
  private fy: OneEuroFilter;
  private fz: OneEuroFilter;

  constructor(minCutoff = 1.6, beta = 0.035, dCutoff = 1.0) {
    this.fx = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.fy = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.fz = new OneEuroFilter(minCutoff, beta, dCutoff);
  }

  public updateParams(minCutoff: number, beta: number, dCutoff = 1.0): void {
    this.fx.updateParams(minCutoff, beta, dCutoff);
    this.fy.updateParams(minCutoff, beta, dCutoff);
    this.fz.updateParams(minCutoff, beta, dCutoff);
  }

  public filter(
    x: number,
    y: number,
    z: number,
    timestampMs: number
  ): { x: number; y: number; z: number } {
    return {
      x: this.fx.filter(x, timestampMs),
      y: this.fy.filter(y, timestampMs),
      z: this.fz.filter(z, timestampMs),
    };
  }

  public reset(): void {
    this.fx.reset();
    this.fy.reset();
    this.fz.reset();
  }
}
