import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { RunSummary } from '../types';

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

export class EndScene extends Phaser.Scene {
  constructor() {
    super('end');
  }

  public create(data: RunSummary): void {
    const title = data.won ? 'ESCAPED THE PIT' : 'BURNED IN THE PIT';
    const accent = data.won ? '#a7ef83' : '#ff8458';

    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x0d0b09, 0.95);

    this.add
      .text(GAME_WIDTH / 2, 130, title, {
        fontFamily: 'Courier New',
        fontSize: '34px',
        color: accent,
        stroke: '#26150b',
        strokeThickness: 7,
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        250,
        [
          `Height climbed: ${Math.floor(data.heightMeters)} m`,
          `Time remaining: ${formatTime(data.timeRemaining)}`,
          `Best height: ${Math.floor(data.bestHeightMeters)} m`,
          `Best remaining time: ${formatTime(data.bestTimeRemaining)}`,
        ].join('\n'),
        {
          fontFamily: 'Courier New',
          fontSize: '20px',
          color: '#f1e2bf',
          align: 'center',
          lineSpacing: 12,
        },
      )
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        468,
        data.won
          ? 'You rode trash, steel, and bad decisions all the way out.'
          : 'The sirens were not bluffing. Next run, keep climbing.',
        {
          fontFamily: 'Courier New',
          fontSize: '18px',
          color: '#d7ccb3',
          align: 'center',
          wordWrap: { width: 360 },
        },
      )
      .setOrigin(0.5);

    const prompt = this.add
      .text(GAME_WIDTH / 2, 680, 'Press SPACE or CLICK to try again', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#ffe8a3',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: prompt,
      alpha: 0.25,
      yoyo: true,
      repeat: -1,
      duration: 700,
    });

    this.input.once('pointerdown', () => this.scene.start('title'));
    this.input.keyboard?.once('keydown-SPACE', () => this.scene.start('title'));
  }
}
