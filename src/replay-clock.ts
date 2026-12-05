/** A wall-clock-independent replay clock; callers supply animation timestamps. */
export class ReplayClock {
  private timeSeconds: number;
  private anchorTimeSeconds: number;
  private anchorWallMilliseconds = 0;
  private playing = false;

  constructor(
    initialTimeSeconds: number,
    private readonly startTimeSeconds: number,
    private readonly endTimeSeconds: number,
  ) {
    this.timeSeconds = this.clamp(initialTimeSeconds);
    this.anchorTimeSeconds = this.timeSeconds;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  currentTime(wallMilliseconds: number): number {
    if (!this.playing) return this.timeSeconds;
    const time = this.anchorTimeSeconds + (wallMilliseconds - this.anchorWallMilliseconds) / 1000;
    if (time >= this.endTimeSeconds) {
      this.timeSeconds = this.endTimeSeconds;
      this.anchorTimeSeconds = this.timeSeconds;
      this.playing = false;
      return this.timeSeconds;
    }
    return Math.max(this.startTimeSeconds, time);
  }

  play(wallMilliseconds: number): void {
    if (this.playing) return;
    if (this.timeSeconds >= this.endTimeSeconds) this.timeSeconds = this.startTimeSeconds;
    this.anchorTimeSeconds = this.timeSeconds;
    this.anchorWallMilliseconds = wallMilliseconds;
    this.playing = true;
  }

  pause(wallMilliseconds: number): void {
    if (!this.playing) return;
    this.timeSeconds = this.currentTime(wallMilliseconds);
    this.anchorTimeSeconds = this.timeSeconds;
    this.playing = false;
  }

  seek(timeSeconds: number, wallMilliseconds: number): void {
    this.timeSeconds = this.clamp(timeSeconds);
    this.anchorTimeSeconds = this.timeSeconds;
    this.anchorWallMilliseconds = wallMilliseconds;
  }

  private clamp(timeSeconds: number): number {
    return Math.max(this.startTimeSeconds, Math.min(this.endTimeSeconds, timeSeconds));
  }
}
