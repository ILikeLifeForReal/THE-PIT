import Phaser from 'phaser';
import { GAME_WIDTH } from '../config';

function paintTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  painter: (gfx: Phaser.GameObjects.Graphics) => void,
): void {
  const gfx = scene.make.graphics({});
  painter(gfx);
  gfx.generateTexture(key, width, height);
  gfx.destroy();
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#0d0b09');
    this.generateTextures();
    this.scene.start('title');
  }

  private generateTextures(): void {
    paintTexture(this, 'player', 22, 30, (gfx) => {
      gfx.fillStyle(0x121212);
      gfx.fillRect(8, 1, 6, 4);
      gfx.fillStyle(0x2fc5c9);
      gfx.fillRect(6, 5, 10, 11);
      gfx.fillStyle(0xf5d66d);
      gfx.fillRect(5, 16, 12, 6);
      gfx.fillStyle(0x2fc5c9);
      gfx.fillRect(4, 22, 5, 6);
      gfx.fillRect(13, 22, 5, 6);
      gfx.fillStyle(0xffffff);
      gfx.fillRect(8, 8, 2, 2);
      gfx.fillRect(12, 8, 2, 2);
    });

    paintTexture(this, 'wall-pattern', 32, 32, (gfx) => {
      gfx.fillStyle(0x2e2d30);
      gfx.fillRect(0, 0, 32, 32);
      gfx.fillStyle(0x252327);
      gfx.fillRect(0, 0, 14, 32);
      gfx.fillStyle(0x464147);
      gfx.fillRect(15, 0, 2, 32);
      gfx.fillRect(0, 15, 32, 2);
      gfx.fillStyle(0x1a191c);
      gfx.fillRect(2, 2, 4, 4);
      gfx.fillRect(24, 11, 3, 3);
      gfx.fillRect(8, 22, 6, 3);
    });

    paintTexture(this, 'steel-pattern', 32, 32, (gfx) => {
      gfx.fillStyle(0x3f4b51);
      gfx.fillRect(0, 0, 32, 32);
      gfx.fillStyle(0x59676e);
      gfx.fillRect(0, 6, 32, 2);
      gfx.fillRect(0, 22, 32, 2);
      gfx.fillStyle(0x2a3438);
      gfx.fillRect(10, 0, 2, 32);
      gfx.fillRect(24, 0, 2, 32);
      gfx.fillStyle(0x7b8a91);
      gfx.fillRect(10, 6, 2, 2);
      gfx.fillRect(24, 22, 2, 2);
    });

    paintTexture(this, 'warning-light', 12, 12, (gfx) => {
      gfx.fillStyle(0x672a14);
      gfx.fillRect(1, 1, 10, 10);
      gfx.fillStyle(0xff5c33);
      gfx.fillRect(3, 3, 6, 6);
    });

    paintTexture(this, 'ui-clock', 10, 10, (gfx) => {
      gfx.fillStyle(0xd9c992);
      gfx.fillRect(1, 1, 8, 8);
      gfx.fillStyle(0x3b2f1f);
      gfx.fillRect(4, 2, 1, 4);
      gfx.fillRect(4, 4, 3, 1);
    });

    paintTexture(this, 'ui-height', 10, 10, (gfx) => {
      gfx.fillStyle(0xa7d6ff);
      gfx.fillRect(4, 1, 2, 8);
      gfx.fillRect(2, 3, 2, 2);
      gfx.fillRect(6, 3, 2, 2);
      gfx.fillRect(4, 1, 2, 2);
    });

    paintTexture(this, 'smoke', 8, 8, (gfx) => {
      gfx.fillStyle(0xa7a1a8);
      gfx.fillRect(2, 1, 4, 6);
      gfx.fillRect(1, 2, 6, 4);
    });

    paintTexture(this, 'exit-beacon', 24, 24, (gfx) => {
      gfx.fillStyle(0x2d3b21);
      gfx.fillRect(2, 2, 20, 20);
      gfx.fillStyle(0x98e56b);
      gfx.fillRect(5, 5, 14, 14);
      gfx.fillStyle(0xf1f5c3);
      gfx.fillRect(9, 9, 6, 6);
    });

    const textureMap: Record<string, { width: number; height: number; draw: (gfx: Phaser.GameObjects.Graphics) => void }> = {
      'junk-mattress': {
        width: 64,
        height: 18,
        draw: (gfx) => {
          gfx.fillStyle(0x8a6b54);
          gfx.fillRect(0, 0, 64, 18);
          gfx.fillStyle(0xc29d6b);
          gfx.fillRect(2, 2, 60, 14);
          gfx.fillStyle(0x6f4d3b);
          gfx.fillRect(6, 6, 52, 2);
          gfx.fillRect(6, 11, 52, 2);
        },
      },
      'junk-ladder': {
        width: 18,
        height: 72,
        draw: (gfx) => {
          gfx.fillStyle(0x8c6333);
          gfx.fillRect(0, 0, 4, 72);
          gfx.fillRect(14, 0, 4, 72);
          for (let y = 8; y < 72; y += 12) {
            gfx.fillRect(3, y, 12, 3);
          }
        },
      },
      'junk-pallet': {
        width: 52,
        height: 16,
        draw: (gfx) => {
          gfx.fillStyle(0x6f4a2d);
          gfx.fillRect(0, 0, 52, 16);
          gfx.fillStyle(0x9d6a3f);
          gfx.fillRect(2, 2, 48, 4);
          gfx.fillRect(2, 7, 48, 3);
          gfx.fillRect(2, 11, 48, 3);
        },
      },
      'junk-pipe': {
        width: 84,
        height: 14,
        draw: (gfx) => {
          gfx.fillStyle(0x576770);
          gfx.fillRect(0, 3, 84, 8);
          gfx.fillStyle(0x8ca1a8);
          gfx.fillRect(2, 4, 80, 2);
          gfx.fillRect(2, 9, 80, 1);
        },
      },
      'junk-cart': {
        width: 40,
        height: 28,
        draw: (gfx) => {
          gfx.fillStyle(0x70828b);
          gfx.fillRect(6, 6, 26, 14);
          gfx.fillStyle(0xa6bbc5);
          gfx.fillRect(8, 8, 22, 2);
          gfx.fillRect(8, 12, 22, 2);
          gfx.fillRect(4, 18, 3, 8);
          gfx.fillRect(31, 18, 3, 8);
          gfx.fillStyle(0xe2ac4c);
          gfx.fillRect(2, 24, 6, 3);
          gfx.fillRect(32, 24, 6, 3);
        },
      },
      'junk-boxes': {
        width: 34,
        height: 34,
        draw: (gfx) => {
          gfx.fillStyle(0x8a5a35);
          gfx.fillRect(0, 10, 18, 22);
          gfx.fillRect(14, 0, 20, 24);
          gfx.fillStyle(0xb88455);
          gfx.fillRect(2, 12, 14, 18);
          gfx.fillRect(16, 2, 16, 20);
        },
      },
      'junk-scaffold': {
        width: 80,
        height: 20,
        draw: (gfx) => {
          gfx.fillStyle(0x6c767d);
          gfx.fillRect(0, 0, 80, 20);
          gfx.fillStyle(0xa7b7bf);
          gfx.fillRect(2, 2, 76, 3);
          gfx.fillRect(6, 14, 68, 2);
          gfx.fillRect(12, 6, 3, 14);
          gfx.fillRect(64, 6, 3, 14);
        },
      },
      'junk-fridge': {
        width: 32,
        height: 52,
        draw: (gfx) => {
          gfx.fillStyle(0x97b0b5);
          gfx.fillRect(0, 0, 32, 52);
          gfx.fillStyle(0xdbe7ea);
          gfx.fillRect(2, 2, 28, 48);
          gfx.fillStyle(0x5b6d72);
          gfx.fillRect(24, 10, 3, 14);
          gfx.fillRect(24, 30, 3, 14);
        },
      },
      'junk-chair': {
        width: 24,
        height: 24,
        draw: (gfx) => {
          gfx.fillStyle(0x765a43);
          gfx.fillRect(4, 2, 16, 6);
          gfx.fillRect(6, 8, 12, 5);
          gfx.fillRect(4, 12, 3, 10);
          gfx.fillRect(17, 12, 3, 10);
        },
      },
      'junk-rope': {
        width: 22,
        height: 58,
        draw: (gfx) => {
          gfx.fillStyle(0x9e8257);
          gfx.fillRect(9, 0, 4, 58);
          for (let y = 4; y < 58; y += 8) {
            gfx.fillRect(7, y, 8, 2);
          }
        },
      },
      'junk-barrel': {
        width: 24,
        height: 32,
        draw: (gfx) => {
          gfx.fillStyle(0x7a4b2a);
          gfx.fillRect(2, 0, 20, 32);
          gfx.fillStyle(0xb6743d);
          gfx.fillRect(4, 2, 16, 28);
          gfx.fillStyle(0x4f5962);
          gfx.fillRect(2, 6, 20, 2);
          gfx.fillRect(2, 22, 20, 2);
        },
      },
      'rare-grapple': {
        width: 22,
        height: 18,
        draw: (gfx) => {
          gfx.fillStyle(0x20272b);
          gfx.fillRect(6, 4, 10, 10);
          gfx.fillStyle(0xf0c15a);
          gfx.fillRect(2, 7, 4, 2);
          gfx.fillRect(16, 7, 4, 2);
          gfx.fillRect(9, 1, 4, 16);
        },
      },
      'rare-shield': {
        width: 24,
        height: 24,
        draw: (gfx) => {
          gfx.fillStyle(0x624a2f);
          gfx.fillRect(4, 2, 16, 20);
          gfx.fillStyle(0xffb066);
          gfx.fillRect(6, 4, 12, 14);
          gfx.fillStyle(0xffd28c);
          gfx.fillRect(9, 7, 6, 8);
        },
      },
      'rare-boots': {
        width: 20,
        height: 18,
        draw: (gfx) => {
          gfx.fillStyle(0x324657);
          gfx.fillRect(2, 8, 6, 8);
          gfx.fillRect(12, 8, 6, 8);
          gfx.fillStyle(0x79c4ff);
          gfx.fillRect(1, 6, 8, 2);
          gfx.fillRect(11, 6, 8, 2);
        },
      },
      'rare-extend-ladder': {
        width: 18,
        height: 28,
        draw: (gfx) => {
          gfx.fillStyle(0xd9a649);
          gfx.fillRect(0, 0, 4, 28);
          gfx.fillRect(14, 0, 4, 28);
          for (let y = 4; y < 28; y += 5) {
            gfx.fillRect(3, y, 12, 2);
          }
        },
      },
      'rare-ice-picks': {
        width: 20,
        height: 14,
        draw: (gfx) => {
          gfx.fillStyle(0x4b3d33);
          gfx.fillRect(0, 6, 8, 4);
          gfx.fillRect(12, 6, 8, 4);
          gfx.fillStyle(0xc5d7e1);
          gfx.fillRect(7, 2, 4, 2);
          gfx.fillRect(9, 8, 2, 4);
        },
      },
    };

    Object.entries(textureMap).forEach(([key, value]) => {
      paintTexture(this, key, value.width, value.height, value.draw);
    });

    paintTexture(this, 'title-logo', GAME_WIDTH, 140, (gfx) => {
      gfx.fillStyle(0x000000, 0.35);
      gfx.fillRect(40, 18, GAME_WIDTH - 80, 92);
      gfx.fillStyle(0x1b1511);
      gfx.fillRect(32, 10, GAME_WIDTH - 64, 92);
      gfx.fillStyle(0xff7d35);
      gfx.fillRect(48, 24, GAME_WIDTH - 96, 12);
      gfx.fillStyle(0x64513f);
      gfx.fillRect(48, 80, GAME_WIDTH - 96, 10);
    });
  }
}
