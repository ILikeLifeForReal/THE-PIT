import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('title');
  }

  public create(): void {
    this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x120f0d).setAlpha(0.85);
    this.add.image(GAME_WIDTH / 2, 152, 'title-logo').setAlpha(0.95);

    this.add
      .text(GAME_WIDTH / 2, 118, 'THE PIT', {
        fontFamily: 'Courier New',
        fontSize: '42px',
        color: '#f4c75d',
        stroke: '#301d0c',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 166, '30 Minutes to Burn', {
        fontFamily: 'Courier New',
        fontSize: '20px',
        color: '#ff8e47',
      })
      .setOrigin(0.5);

    this.add
      .text(
        GAME_WIDTH / 2,
        300,
        [
          'Climb a giant incinerator pit before the burners reignite.',
          '',
          'Move: A/D or Left/Right or touch buttons',
          'Jump: Space / W / Up or touch Jump',
          'Cling with old ice picks: Hold Shift against walls',
          'Climb ladders and ropes: W/S or touch Climb',
          'Pull nearby junk: Hold E or touch Pull',
          'Use active tool: Q or touch Tool',
          '',
          'Every minute or two, more junk crashes in from above.',
        ].join('\n'),
        {
          fontFamily: 'Courier New',
          fontSize: '18px',
          color: '#e6dcc6',
          align: 'center',
          lineSpacing: 8,
        },
      )
      .setOrigin(0.5, 0);

    const prompt = this.add
      .text(GAME_WIDTH / 2, 692, 'Press SPACE, TAP, or CLICK to descend', {
        fontFamily: 'Courier New',
        fontSize: '18px',
        color: '#ffe8a3',
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: prompt,
      alpha: 0.28,
      duration: 760,
      yoyo: true,
      repeat: -1,
    });

    this.input.once('pointerdown', () => this.startRun());
    this.input.keyboard?.once('keydown-SPACE', () => this.startRun());
  }

  private startRun(): void {
    this.scene.start('game');
  }
}
