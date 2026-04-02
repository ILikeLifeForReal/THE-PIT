import Phaser from 'phaser';

type AudioTone = {
  frequency: number;
  duration: number;
  type?: OscillatorType;
  gain?: number;
  slideTo?: number;
};

export class SfxController {
  private readonly scene: Phaser.Scene;
  private readonly context?: AudioContext;
  private musicTimer?: Phaser.Time.TimerEvent;
  private enabled = true;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const manager = this.scene.sound;
    const rawContext = 'context' in manager ? manager.context : undefined;
    if (rawContext instanceof AudioContext) {
      this.context = rawContext;
    }
  }

  public unlock(): void {
    if (this.context && this.context.state === 'suspended') {
      void this.context.resume();
    }
  }

  public playJump(): void {
    this.playTone({ frequency: 420, duration: 0.09, type: 'square', gain: 0.03, slideTo: 580 });
  }

  public playLand(hard = false): void {
    this.playTone({ frequency: hard ? 120 : 180, duration: hard ? 0.12 : 0.06, type: 'triangle', gain: 0.04 });
  }

  public playDrop(): void {
    this.playTone({ frequency: 140, duration: 0.14, type: 'sawtooth', gain: 0.04, slideTo: 70 });
  }

  public playPickup(): void {
    this.playTone({ frequency: 520, duration: 0.08, type: 'square', gain: 0.03, slideTo: 780 });
    this.scene.time.delayedCall(50, () => {
      this.playTone({ frequency: 760, duration: 0.07, type: 'square', gain: 0.025, slideTo: 940 });
    });
  }

  public playCling(): void {
    this.playTone({ frequency: 280, duration: 0.1, type: 'square', gain: 0.025, slideTo: 240 });
  }

  public playSlip(): void {
    this.playTone({ frequency: 300, duration: 0.14, type: 'sawtooth', gain: 0.03, slideTo: 140 });
  }

  public playGrapple(): void {
    this.playTone({ frequency: 660, duration: 0.12, type: 'triangle', gain: 0.03, slideTo: 300 });
  }

  public playSiren(): void {
    this.playTone({ frequency: 240, duration: 0.26, type: 'square', gain: 0.025, slideTo: 310 });
  }

  public playAlarmLoop(danger: () => number): void {
    this.stopMusic();
    this.musicTimer = this.scene.time.addEvent({
      delay: 1900,
      loop: true,
      callback: () => {
        const level = danger();
        if (level < 0.25) {
          return;
        }
        this.playTone({ frequency: 110 + level * 100, duration: 0.15, type: 'triangle', gain: 0.012 + level * 0.012 });
        this.scene.time.delayedCall(250, () => {
          this.playTone({ frequency: 160 + level * 160, duration: 0.09, type: 'square', gain: 0.01 + level * 0.01 });
        });
      },
    });
  }

  public stopMusic(): void {
    this.musicTimer?.remove(false);
    this.musicTimer = undefined;
  }

  private playTone(tone: AudioTone): void {
    if (!this.enabled || !this.context) {
      return;
    }

    const start = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gainNode = this.context.createGain();

    oscillator.type = tone.type ?? 'square';
    oscillator.frequency.setValueAtTime(tone.frequency, start);
    if (tone.slideTo) {
      oscillator.frequency.linearRampToValueAtTime(tone.slideTo, start + tone.duration);
    }

    gainNode.gain.setValueAtTime(tone.gain ?? 0.03, start);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + tone.duration);

    oscillator.connect(gainNode);
    gainNode.connect(this.context.destination);

    oscillator.start(start);
    oscillator.stop(start + tone.duration);
  }
}
