import Phaser from 'phaser';
import {
  BASE_DROP_INTERVAL_MS,
  DROP_WARNING_MS,
  EXIT_Y,
  FLOOR_Y,
  GAME_HEIGHT,
  GAME_WIDTH,
  LATE_DROP_INTERVAL_MS,
  MAX_SETTLED_JUNK,
  PIT_LEFT,
  PIT_RIGHT,
  PIXELS_PER_METER,
  PLAYER_START_X,
  PLAYER_START_Y,
  RARE_DROP_INTERVAL_MS,
  START_TIME_SECONDS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../config';
import { SfxController } from '../audio/SfxController';
import { COMMON_DROPS, RARE_DROPS } from '../data/dropTable';
import { Junk } from '../entities/Junk';
import { Player, type PlayerInput } from '../entities/Player';
import type { DropDefinition, RunSummary } from '../types';
import { saveRun } from '../utils/storage';

type GameKeys = {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  jump: Phaser.Input.Keyboard.Key;
  cling: Phaser.Input.Keyboard.Key;
  tool: Phaser.Input.Keyboard.Key;
  pull: Phaser.Input.Keyboard.Key;
};

type TouchState = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  cling: boolean;
  toolTap: boolean;
  pull: boolean;
};

function weightedPick(table: DropDefinition[]): DropDefinition {
  const total = table.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = Math.random() * total;
  for (const entry of table) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry;
    }
  }
  return table[table.length - 1];
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function toolLabel(toolId: Player['activeTool']): string {
  if (toolId === 'grappling_device') {
    return 'Grapple';
  }
  if (toolId === 'extendable_ladder') {
    return 'Ext Ladder';
  }
  return 'None';
}

export class GameScene extends Phaser.Scene {
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys?: GameKeys;
  private player!: Player;
  private junkGroup!: Phaser.Physics.Arcade.Group;
  private boundaryGroup!: Phaser.Physics.Arcade.StaticGroup;
  private ledgeGroup!: Phaser.Physics.Arcade.StaticGroup;
  private ladderAreas: Phaser.GameObjects.Zone[] = [];
  private timerSeconds = START_TIME_SECONDS;
  private nextDropAtMs = BASE_DROP_INTERVAL_MS;
  private nextRareDropAtMs = RARE_DROP_INTERVAL_MS;
  private elapsedMs = 0;
  private completed = false;
  private smokeEmitter?: Phaser.GameObjects.Particles.ParticleEmitter;
  private heatOverlay!: Phaser.GameObjects.Rectangle;
  private sirenOverlay!: Phaser.GameObjects.Rectangle;
  private exitZone!: Phaser.GameObjects.Zone;
  private exitBeacon!: Phaser.GameObjects.Image;
  private sfx!: SfxController;
  private timerText!: Phaser.GameObjects.Text;
  private heightText!: Phaser.GameObjects.Text;
  private toolText!: Phaser.GameObjects.Text;
  private warningText!: Phaser.GameObjects.Text;
  private messageText!: Phaser.GameObjects.Text;
  private lastHeightAnnounce = 0;
  private tutorialShown = false;
  private gripCached = 0.6;
  private runSeed = 0;
  private pulledJunk?: Junk;
  private readonly touchState: TouchState = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    cling: false,
    toolTap: false,
    pull: false,
  };

  constructor() {
    super('game');
  }

  public create(): void {
    this.completed = false;
    this.timerSeconds = START_TIME_SECONDS;
    this.elapsedMs = 0;
    this.nextDropAtMs = 24000;
    this.nextRareDropAtMs = 50000;
    this.lastHeightAnnounce = 0;
    this.tutorialShown = false;
    this.runSeed = Date.now() % 1000000;
    this.pulledJunk = undefined;
    this.resetTouchState();

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.physics.world.gravity.y = 470;
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.cameras.main.setBackgroundColor('#0e0c0b');
    this.cameras.main.roundPixels = true;

    this.buildBackground();
    this.buildPitCollision();
    this.spawnAnchors();

    this.player = new Player(this, PLAYER_START_X, PLAYER_START_Y);
    this.player.setName('player');

    this.junkGroup = this.physics.add.group({ classType: Junk, runChildUpdate: true });
    this.physics.add.collider(this.player, this.boundaryGroup);
    this.physics.add.collider(this.player, this.ledgeGroup);
    this.physics.add.collider(this.player, this.junkGroup, this.handlePlayerOnJunk as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback, undefined, this);
    this.physics.add.collider(this.junkGroup, this.boundaryGroup);
    this.physics.add.collider(this.junkGroup, this.junkGroup);
    this.physics.add.overlap(this.player, this.junkGroup, this.handlePickupOverlap as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback, undefined, this);

    this.createExit();
    this.seedOpeningDrops();
    this.createAtmosphere();
    this.createUi();

    this.sfx = new SfxController(this);
    this.sfx.playAlarmLoop(() => this.getDangerLevel());

    this.createInput();
    this.cameras.main.startFollow(this.player, true, 0.09, 0.12, 0, 80);
    this.cameras.main.setDeadzone(120, 140);

    this.events.on('player-jump', () => this.sfx.playJump());
    this.events.on('player-hard-land', () => this.sfx.playLand(true));
    this.events.on('player-cling', () => this.sfx.playCling());
    this.events.on('player-slip', () => {
      this.sfx.playSlip();
      this.flashMessage('The old picks scrape loose.', 1000, '#ffbd7d');
    });

    this.createTouchControls();
    this.flashMessage('Find a route up. More junk is coming.', 1800, '#ffe2a7');
  }

  public update(_: number, delta: number): void {
    if (this.completed || !this.cursors || !this.keys) {
      return;
    }

    const deltaSeconds = delta / 1000;
    this.elapsedMs += delta;
    this.timerSeconds = Math.max(0, this.timerSeconds - deltaSeconds);

    const input: PlayerInput = {
      left: this.cursors.left.isDown || this.keys.left.isDown || this.touchState.left,
      right: this.cursors.right.isDown || this.keys.right.isDown || this.touchState.right,
      up: this.cursors.up.isDown || this.keys.up.isDown || this.touchState.up,
      down: this.cursors.down.isDown || this.keys.down.isDown || this.touchState.down,
      jumpPressed:
        Phaser.Input.Keyboard.JustDown(this.cursors.space) ||
        Phaser.Input.Keyboard.JustDown(this.keys.jump) ||
        Phaser.Input.Keyboard.JustDown(this.keys.up) ||
        Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
        this.consumeTouchJumpPress(),
      jumpHeld:
        this.cursors.space.isDown ||
        this.keys.jump.isDown ||
        this.cursors.up.isDown ||
        this.keys.up.isDown ||
        this.touchState.jump,
      clingHeld: this.keys.cling.isDown || this.touchState.cling,
    };

    this.gripCached = this.getWallGrip(this.player.y);
    this.player.update(input, deltaSeconds, this.gripCached);

    this.updateLadderTouches();
    this.updatePulling(input, deltaSeconds);
    this.updateDrops();
    this.updateJunk(deltaSeconds);
    this.updateUi();
    this.updateAtmosphere();
    this.checkWinLose();

    if (!this.tutorialShown && this.player.hasIcePicks) {
      this.tutorialShown = true;
      this.flashMessage('Hold SHIFT against a wall to cling with the ice picks.', 2600, '#ffe2a7');
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.tool) || this.consumeTouchToolTap()) {
      this.useActiveTool();
    }
  }

  private buildBackground(): void {
    this.add.tileSprite(GAME_WIDTH / 2, WORLD_HEIGHT / 2, WORLD_WIDTH, WORLD_HEIGHT, 'wall-pattern').setDepth(-10);
    this.add.tileSprite(PIT_LEFT / 2, WORLD_HEIGHT / 2, PIT_LEFT, WORLD_HEIGHT, 'steel-pattern').setDepth(-8).setTint(0x454c52);
    this.add
      .tileSprite(PIT_RIGHT + (WORLD_WIDTH - PIT_RIGHT) / 2, WORLD_HEIGHT / 2, WORLD_WIDTH - PIT_RIGHT, WORLD_HEIGHT, 'steel-pattern')
      .setDepth(-8)
      .setTint(0x454c52);

    for (let y = 260; y < WORLD_HEIGHT - 200; y += 280) {
      const pipeX = y % 560 === 0 ? PIT_LEFT + 24 : PIT_RIGHT - 24;
      this.add.rectangle(pipeX, y, 20, 100, 0x43484e).setDepth(-6).setAlpha(0.7);
      this.add.rectangle(WORLD_WIDTH / 2, y + 12, PIT_RIGHT - PIT_LEFT - 22, 6, 0x1d1916).setDepth(-7).setAlpha(0.45);
      this.add.image(pipeX, y - 38, 'warning-light').setDepth(-5).setAlpha(0.55);
    }

    for (let y = 200; y < WORLD_HEIGHT - 120; y += 320) {
      const chainX = Phaser.Math.Between(PIT_LEFT + 24, PIT_RIGHT - 24);
      this.add.rectangle(chainX, y, 2, 82, 0x7f7366).setDepth(-4).setAlpha(0.45);
    }
  }

  private buildPitCollision(): void {
    this.boundaryGroup = this.physics.add.staticGroup();
    this.ledgeGroup = this.physics.add.staticGroup();

    const leftWall = this.add.rectangle(PIT_LEFT / 2, WORLD_HEIGHT / 2, PIT_LEFT, WORLD_HEIGHT, 0x000000, 0);
    const rightWall = this.add.rectangle(PIT_RIGHT + (WORLD_WIDTH - PIT_RIGHT) / 2, WORLD_HEIGHT / 2, WORLD_WIDTH - PIT_RIGHT, WORLD_HEIGHT, 0x000000, 0);
    const floor = this.add.rectangle(WORLD_WIDTH / 2, FLOOR_Y + 28, PIT_RIGHT - PIT_LEFT + 6, 56, 0x000000, 0);
    const ceilingLip = this.add.rectangle(WORLD_WIDTH / 2, 10, PIT_RIGHT - PIT_LEFT + 16, 20, 0x000000, 0);

    this.boundaryGroup.add(leftWall);
    this.boundaryGroup.add(rightWall);
    this.boundaryGroup.add(floor);
    this.boundaryGroup.add(ceilingLip);
    this.boundaryGroup.refresh();
  }

  private spawnAnchors(): void {
    const rng = this.createRunRng();
    let currentY = WORLD_HEIGHT - 280;
    let currentLane = 1;
    let step = 0;

    while (currentY > 320) {
      const verticalGap = Phaser.Math.Between(120, 165);
      currentY -= verticalGap;

      const laneShift = rng() > 0.62 ? Phaser.Math.RND.pick([-1, 1]) : 0;
      currentLane = Phaser.Math.Clamp(currentLane + laneShift, 0, 2);
      const x = this.getLaneX(currentLane) + Phaser.Math.Between(-16, 16);
      const width = Phaser.Math.Between(74, 108);
      const ledge = this.add.rectangle(x, currentY, width, 12, 0x615949).setDepth(1);
      const lip = this.add.rectangle(x, currentY - 4, width - 8, 4, 0x8f7e65).setDepth(2);
      this.ledgeGroup.add(ledge);
      this.ledgeGroup.add(lip);

      if (step % 3 === 1 || rng() > 0.78) {
        const ladderHeight = Phaser.Math.Between(72, 102);
        const ladderX = Phaser.Math.Clamp(
          x + Phaser.Math.Between(-Math.floor(width / 3), Math.floor(width / 3)),
          PIT_LEFT + 22,
          PIT_RIGHT - 22,
        );
        this.add.image(ladderX, currentY - ladderHeight / 2 + 10, 'junk-ladder').setDepth(2);
        this.addLadderArea(ladderX, currentY - ladderHeight / 2 + 10, 18, ladderHeight);
      }

      if (step % 4 === 2) {
        const helperWidth = Phaser.Math.Between(42, 58);
        const helperX = Phaser.Math.Clamp(
          (x + this.getLaneX(1)) / 2 + Phaser.Math.Between(-10, 10),
          PIT_LEFT + helperWidth / 2 + 8,
          PIT_RIGHT - helperWidth / 2 - 8,
        );
        const helperY = currentY + Phaser.Math.Between(48, 70);
        const helper = this.add.rectangle(helperX, helperY, helperWidth, 10, 0x50483d).setDepth(1).setAlpha(0.9);
        this.ledgeGroup.add(helper);
      }

      step += 1;
    }

    this.ledgeGroup.refresh();
  }

  private createExit(): void {
    this.add.rectangle(WORLD_WIDTH / 2, EXIT_Y - 10, 136, 18, 0x151713).setDepth(2);
    this.add.rectangle(WORLD_WIDTH / 2, EXIT_Y + 30, 86, 50, 0x0f120d).setDepth(2);
    this.add.rectangle(WORLD_WIDTH / 2, EXIT_Y + 20, 78, 40, 0x8da35e).setDepth(2).setAlpha(0.7);
    this.exitBeacon = this.add.image(WORLD_WIDTH / 2, EXIT_Y - 20, 'exit-beacon').setDepth(3);
    this.tweens.add({
      targets: this.exitBeacon,
      alpha: 0.45,
      yoyo: true,
      repeat: -1,
      duration: 600,
    });

    this.exitZone = this.add.zone(WORLD_WIDTH / 2, EXIT_Y + 18, 70, 46);
    this.physics.add.existing(this.exitZone, true);
    this.physics.add.overlap(this.player, this.exitZone, () => this.finishRun(true));
  }

  private seedOpeningDrops(): void {
    const seedPositions = [
      { x: PLAYER_START_X - 76, y: PLAYER_START_Y + 10, id: 'mattress' },
      { x: PLAYER_START_X + 72, y: PLAYER_START_Y - 18, id: 'boxes' },
      { x: PLAYER_START_X - 10, y: PLAYER_START_Y - 92, id: 'pallet' },
      { x: PLAYER_START_X + 56, y: PLAYER_START_Y - 150, id: 'shopping_cart' },
      { x: PIT_LEFT + 50, y: WORLD_HEIGHT - 620, id: 'ladder' },
      { x: WORLD_WIDTH / 2 + 28, y: WORLD_HEIGHT - 1080, id: 'old_ice_picks' },
      { x: PIT_RIGHT - 58, y: WORLD_HEIGHT - 1440, id: 'pipe' },
      { x: WORLD_WIDTH / 2 - 12, y: WORLD_HEIGHT - 2140, id: 'barrel' },
    ];

    const allDrops = [...COMMON_DROPS, ...RARE_DROPS];
    seedPositions.forEach((entry) => {
      const definition = allDrops.find((item) => item.id === entry.id);
      if (!definition) {
        return;
      }
      const junk = this.spawnJunk(entry.x, entry.y, definition, true);
      if (definition.climbable && !definition.pickup) {
        this.addLadderArea(junk.x, junk.y, definition.width, definition.height);
      }
    });
  }

  private createAtmosphere(): void {
    const particles = this.add.particles(0, 0, 'smoke', {
      x: { min: PIT_LEFT + 20, max: PIT_RIGHT - 20 },
      y: FLOOR_Y + 8,
      lifespan: 5000,
      quantity: 1,
      scale: { start: 0.7, end: 2.3 },
      alpha: { start: 0.16, end: 0 },
      speedY: { min: -12, max: -48 },
      speedX: { min: -8, max: 8 },
      frequency: 280,
    });
    particles.setDepth(12);
    this.smokeEmitter = particles;

    this.heatOverlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xff5d2f, 0).setScrollFactor(0).setDepth(30);
    this.sirenOverlay = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0xff3d2e, 0).setScrollFactor(0).setDepth(29);
  }

  private createUi(): void {
    this.add.rectangle(160, 62, 280, 118, 0x0f0d0c, 0.72).setScrollFactor(0).setDepth(40);
    this.add.rectangle(160, 62, 278, 116, 0x6b5841, 0.1).setScrollFactor(0).setDepth(41).setStrokeStyle(2, 0x8d704d, 0.7);

    this.add.image(38, 28, 'ui-clock').setScrollFactor(0).setDepth(42).setOrigin(0, 0.5);
    this.add.image(38, 56, 'ui-height').setScrollFactor(0).setDepth(42).setOrigin(0, 0.5);

    this.timerText = this.add.text(54, 20, '', { fontFamily: 'Courier New', fontSize: '18px', color: '#f8eab0' }).setScrollFactor(0).setDepth(42);
    this.heightText = this.add.text(54, 48, '', { fontFamily: 'Courier New', fontSize: '18px', color: '#bce7ff' }).setScrollFactor(0).setDepth(42);
    this.toolText = this.add.text(28, 78, '', { fontFamily: 'Courier New', fontSize: '16px', color: '#f8d7b1' }).setScrollFactor(0).setDepth(42);
    this.warningText = this.add.text(240, 22, '', { fontFamily: 'Courier New', fontSize: '15px', color: '#ff935b', align: 'right' }).setOrigin(1, 0).setScrollFactor(0).setDepth(42);
    this.messageText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 32, '', { fontFamily: 'Courier New', fontSize: '16px', color: '#ffe6b8', backgroundColor: '#1a120d' }).setOrigin(0.5).setScrollFactor(0).setDepth(42).setPadding(8, 4, 8, 4).setAlpha(0);
  }

  private createInput(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input is unavailable.');
    }

    keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
      Phaser.Input.Keyboard.KeyCodes.A,
      Phaser.Input.Keyboard.KeyCodes.D,
      Phaser.Input.Keyboard.KeyCodes.W,
      Phaser.Input.Keyboard.KeyCodes.S,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.SHIFT,
      Phaser.Input.Keyboard.KeyCodes.Q,
      Phaser.Input.Keyboard.KeyCodes.E,
    ]);

    this.cursors = keyboard.createCursorKeys();
    this.keys = keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      up: Phaser.Input.Keyboard.KeyCodes.W,
      down: Phaser.Input.Keyboard.KeyCodes.S,
      jump: Phaser.Input.Keyboard.KeyCodes.SPACE,
      cling: Phaser.Input.Keyboard.KeyCodes.SHIFT,
      tool: Phaser.Input.Keyboard.KeyCodes.Q,
      pull: Phaser.Input.Keyboard.KeyCodes.E,
    }) as GameKeys;

    this.input.on('pointerdown', () => this.sfx.unlock());
    keyboard.on('keydown', () => this.sfx.unlock());
  }

  private createTouchControls(): void {
    const shouldShow = this.isLikelyTouchDevice();
    if (!shouldShow) {
      return;
    }

    this.createTouchButton(68, GAME_HEIGHT - 86, 56, 'L', {
      onDown: () => {
        this.touchState.left = true;
      },
      onUp: () => {
        this.touchState.left = false;
      },
    });

    this.createTouchButton(138, GAME_HEIGHT - 86, 56, 'R', {
      onDown: () => {
        this.touchState.right = true;
      },
      onUp: () => {
        this.touchState.right = false;
      },
    });

    this.createTouchButton(GAME_WIDTH - 78, GAME_HEIGHT - 124, 62, 'JUMP', {
      onDown: () => {
        this.touchState.jump = true;
      },
      onUp: () => {
        this.touchState.jump = false;
      },
      tap: true,
    });

    this.createTouchButton(GAME_WIDTH - 158, GAME_HEIGHT - 86, 54, 'CLMB', {
      onDown: () => {
        this.touchState.up = true;
        this.touchState.cling = true;
      },
      onUp: () => {
        this.touchState.up = false;
        this.touchState.cling = false;
      },
    });

    this.createTouchButton(GAME_WIDTH - 222, GAME_HEIGHT - 154, 48, 'TOOL', {
      onDown: () => {
        this.touchState.toolTap = true;
      },
      onUp: () => undefined,
      tap: true,
    });

    this.createTouchButton(GAME_WIDTH - 226, GAME_HEIGHT - 82, 48, 'PULL', {
      onDown: () => {
        this.touchState.pull = true;
      },
      onUp: () => {
        this.touchState.pull = false;
      },
    });
  }

  private createTouchButton(
    x: number,
    y: number,
    size: number,
    label: string,
    options: {
      onDown: () => void;
      onUp: () => void;
      tap?: boolean;
    },
  ): void {
    const background = this.add.circle(x, y, size / 2, 0x1b140f, 0.66).setScrollFactor(0).setDepth(60);
    background.setStrokeStyle(2, 0x8d704d, 0.85);

    const text = this.add
      .text(x, y, label, {
        fontFamily: 'Courier New',
        fontSize: label.length > 3 ? '14px' : '18px',
        color: '#f4e3bf',
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(61);

    background.setInteractive({ useHandCursor: false });
    background.on('pointerdown', () => {
      this.sfx.unlock();
      options.onDown();
      background.setFillStyle(0x3f2a19, 0.88);
      if (options.tap) {
        this.time.delayedCall(120, () => {
          options.onUp();
          background.setFillStyle(0x1b140f, 0.66);
        });
      }
    });

    if (!options.tap) {
      const release = () => {
        options.onUp();
        background.setFillStyle(0x1b140f, 0.66);
      };
      background.on('pointerup', release);
      background.on('pointerout', release);
      background.on('pointerupoutside', release);
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      background.destroy();
      text.destroy();
    });
  }

  private updateDrops(): void {
    if (this.elapsedMs >= this.nextDropAtMs) {
      this.spawnDropWave(false);
      const danger = this.getDangerLevel();
      const nextGap = Phaser.Math.Linear(BASE_DROP_INTERVAL_MS, LATE_DROP_INTERVAL_MS, danger);
      this.nextDropAtMs += nextGap;
    }

    if (this.elapsedMs >= this.nextRareDropAtMs) {
      this.spawnDropWave(true);
      this.nextRareDropAtMs += RARE_DROP_INTERVAL_MS * Phaser.Math.Linear(1, 0.72, this.getDangerLevel());
    }
  }

  private spawnDropWave(forceRare: boolean): void {
    const count = forceRare ? 1 : Phaser.Math.Between(2, 3);
    const xPositions = Phaser.Utils.Array.Shuffle([PIT_LEFT + 40, WORLD_WIDTH / 2, PIT_RIGHT - 40]);
    const y = Math.max(40, this.cameras.main.worldView.y - 120);

    for (let index = 0; index < count; index += 1) {
      const definition = forceRare && index === 0 ? weightedPick(RARE_DROPS) : weightedPick(COMMON_DROPS);
      const x = Phaser.Math.Clamp(xPositions[index] + Phaser.Math.Between(-28, 28), PIT_LEFT + 20, PIT_RIGHT - 20);
      this.warnIncomingDrop(x);
      this.time.delayedCall(DROP_WARNING_MS, () => {
        if (this.completed) {
          return;
        }
        const junk = this.spawnJunk(x, y, definition);
        if (junk.definition.climbable && !junk.definition.pickup) {
          this.addLadderArea(junk.x, junk.y, junk.definition.width, junk.definition.height);
        }
        this.sfx.playDrop();
      });
    }
  }

  private warnIncomingDrop(x: number): void {
    const marker = this.add.rectangle(x, Math.max(50, this.cameras.main.worldView.y + 14), 24, 8, 0xff8149, 0.9).setDepth(20);
    const light = this.add.image(x, marker.y + 18, 'warning-light').setDepth(20);

    this.tweens.add({
      targets: [marker, light],
      alpha: 0.15,
      yoyo: true,
      repeat: 3,
      duration: 160,
      onComplete: () => {
        marker.destroy();
        light.destroy();
      },
    });

    if (this.getDangerLevel() > 0.48) {
      this.sfx.playSiren();
    }
  }

  private spawnJunk(x: number, y: number, definition: DropDefinition, settleImmediately = false): Junk {
    const junk = new Junk(this, x, y, definition);
    this.junkGroup.add(junk);
    junk.setDepth(definition.pickup ? 8 : 4);

    if (settleImmediately) {
      junk.settle();
    } else {
      const body = junk.body as Phaser.Physics.Arcade.Body;
      body.setVelocity(Phaser.Math.Between(-25, 25), Phaser.Math.Between(50, 120));
    }

    return junk;
  }

  private handlePlayerOnJunk(playerObj: Phaser.GameObjects.GameObject, junkObj: Phaser.GameObjects.GameObject): void {
    const player = playerObj as Player;
    const junk = junkObj as Junk;
    if (!junk.definition.pickup && (player.body as Phaser.Physics.Arcade.Body).touching.down) {
      junk.nudgeForPlayer(junk.definition.heavy ? 0.4 : 1);
    }
  }

  private handlePickupOverlap(playerObj: Phaser.GameObjects.GameObject, junkObj: Phaser.GameObjects.GameObject): void {
    const player = playerObj as Player;
    const junk = junkObj as Junk;
    if (!junk.active || !junk.definition.pickup) {
      return;
    }

    if (junk.definition.grantsIcePicks) {
      player.grantIcePicks();
      this.flashMessage('Picked up old ice picks. They bite into concrete and rusted steel.', 2200, '#ffe29c');
    }
    if (junk.definition.grantsMagneticBoots) {
      player.hasMagneticBoots = true;
      this.flashMessage('Magnetic boots engaged. Steel walls feel less hostile.', 2200, '#aee6ff');
    }
    if (junk.definition.grantsHeatShield) {
      player.hasHeatShield = true;
      this.flashMessage('Heat shield acquired. Late furnace flare is less blinding.', 2200, '#ffbc85');
    }
    if (junk.definition.toolId === 'grappling_device' || junk.definition.toolId === 'extendable_ladder') {
      player.grantTool(junk.definition.toolId);
      this.flashMessage(`Recovered ${junk.definition.label}. Press Q to use it.`, 2200, '#c4f3a3');
    }

    this.sfx.playPickup();
    junk.destroy();
  }

  private updateJunk(deltaSeconds: number): void {
    const children = this.junkGroup.getChildren() as Junk[];
    for (const junk of children) {
      if (!junk.active) {
        continue;
      }
      junk.update(deltaSeconds);
    }

    const activeSettled = children.filter((junk) => junk.active && junk.settled && !junk.definition.pickup);
    if (activeSettled.length > MAX_SETTLED_JUNK) {
      activeSettled
        .sort((a, b) => b.y - a.y)
        .slice(MAX_SETTLED_JUNK)
        .forEach((junk) => junk.destroy());
    }
  }

  private updatePulling(input: PlayerInput, deltaSeconds: number): void {
    if (!this.keys?.pull.isDown && !this.touchState.pull) {
      this.releasePulledJunk();
      return;
    }

    const junk = this.findPullCandidate();
    if (!junk) {
      this.releasePulledJunk();
      return;
    }

    if (this.pulledJunk !== junk) {
      this.releasePulledJunk();
      this.pulledJunk = junk;
      this.pulledJunk.setPulled(true);
    }

    const preferredDirection =
      input.left && !input.right
        ? -1
        : input.right && !input.left
          ? 1
          : this.player.x < junk.x
            ? -1
            : 1;

    const pullSpeed = junk.definition.heavy ? 34 : junk.definition.unstable ? 64 : 48;
    const deltaX = preferredDirection * pullSpeed * deltaSeconds;
    const halfWidth = junk.displayWidth / 2;
    const minX = PIT_LEFT + halfWidth + 6;
    const maxX = PIT_RIGHT - halfWidth - 6;
    const targetX = Phaser.Math.Clamp(junk.x + deltaX, minX, maxX);

    if (!this.wouldOverlapLedge(junk, targetX)) {
      junk.pullHorizontally(targetX - junk.x);
    }
  }

  private releasePulledJunk(): void {
    if (!this.pulledJunk) {
      return;
    }

    this.pulledJunk.setPulled(false);
    this.pulledJunk = undefined;
  }

  private findPullCandidate(): Junk | undefined {
    const candidates = (this.junkGroup.getChildren() as Junk[])
      .filter((junk) => {
        if (!junk.active || junk.definition.pickup || !junk.settled) {
          return false;
        }

        const distance = Phaser.Math.Distance.Between(this.player.x, this.player.y, junk.x, junk.y);
        const verticalDelta = Math.abs(this.player.y - junk.y);
        return distance <= 72 && verticalDelta <= 34;
      })
      .sort((a, b) => {
        const distA = Phaser.Math.Distance.Between(this.player.x, this.player.y, a.x, a.y);
        const distB = Phaser.Math.Distance.Between(this.player.x, this.player.y, b.x, b.y);
        return distA - distB;
      });

    return candidates[0];
  }

  private wouldOverlapLedge(junk: Junk, targetX: number): boolean {
    const futureBounds = new Phaser.Geom.Rectangle(
      targetX - junk.displayWidth / 2,
      junk.y - junk.displayHeight / 2,
      junk.displayWidth,
      junk.displayHeight,
    );

    return this.ledgeGroup.getChildren().some((ledge) => {
      const gameObject = ledge as Phaser.GameObjects.Rectangle;
      return Phaser.Geom.Intersects.RectangleToRectangle(futureBounds, gameObject.getBounds());
    });
  }

  private updateLadderTouches(): void {
    const playerBounds = this.player.getBounds();
    this.ladderAreas.forEach((zone) => {
      if (!zone.active) {
        return;
      }
      if (Phaser.Geom.Intersects.RectangleToRectangle(playerBounds, zone.getBounds())) {
        this.player.setTouchingLadder();
      }
    });
  }

  private useActiveTool(): void {
    if (!this.player.canUseActiveTool()) {
      return;
    }

    if (this.player.activeTool === 'grappling_device') {
      const anchor = this.findGrappleAnchor();
      if (!anchor || this.player.grappleCooldown > 0) {
        this.flashMessage('No good grapple angle.', 850, '#ffcf9a');
        return;
      }

      const body = this.player.body as Phaser.Physics.Arcade.Body;
      const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, anchor.x, anchor.y);
      const speed = 310;
      body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
      this.player.grappleCooldown = 1.7;
      this.player.consumeActiveToolCharge();
      this.sfx.playGrapple();

      const line = this.add.line(0, 0, this.player.x, this.player.y, anchor.x, anchor.y, 0xe7d39b).setOrigin(0).setDepth(9);
      this.time.delayedCall(110, () => line.destroy());
      return;
    }

    if (this.player.activeTool === 'extendable_ladder') {
      const x = Phaser.Math.Clamp(this.player.x, PIT_LEFT + 24, PIT_RIGHT - 24);
      const y = this.player.y - 74;
      this.add.image(x, y, 'junk-ladder').setDepth(5).setAlpha(0.95);
      const rung = this.add.rectangle(x, y, 18, 72, 0x000000, 0);
      this.ledgeGroup.add(rung);
      this.ledgeGroup.refresh();
      this.addLadderArea(x, y, 18, 74);
      this.player.consumeActiveToolCharge();
      this.flashMessage('Extendable ladder deployed.', 1200, '#d0f2a5');
    }
  }

  private findGrappleAnchor(): Phaser.Math.Vector2 | null {
    const candidates: Phaser.Math.Vector2[] = [
      new Phaser.Math.Vector2(PIT_LEFT + 14, this.player.y - 100),
      new Phaser.Math.Vector2(PIT_RIGHT - 14, this.player.y - 100),
      new Phaser.Math.Vector2(PIT_LEFT + 36, this.player.y - 180),
      new Phaser.Math.Vector2(PIT_RIGHT - 36, this.player.y - 180),
      new Phaser.Math.Vector2(WORLD_WIDTH / 2, this.player.y - 210),
    ].filter((point) => point.y > EXIT_Y - 24);

    let best: Phaser.Math.Vector2 | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;
    for (const candidate of candidates) {
      const distance = Phaser.Math.Distance.BetweenPoints(this.player, candidate);
      if (distance < bestDistance && distance <= 240) {
        best = candidate;
        bestDistance = distance;
      }
    }
    return best;
  }

  private updateUi(): void {
    const climbedMeters = this.getClimbedMeters();
    this.timerText.setText(` ${formatTime(this.timerSeconds)}`);
    this.heightText.setText(` ${Math.floor(climbedMeters)} m`);
    this.toolText.setText(
      [
        `Tool: ${toolLabel(this.player.activeTool)} ${this.player.activeToolCharges > 0 ? `x${this.player.activeToolCharges}` : ''}`,
        `Ice picks: ${Math.max(0, Math.floor(this.player.icePickDurability))}%`,
        `Grip: ${Math.round(this.gripCached * 100)}%`,
      ].join('\n'),
    );

    const warningLines: string[] = [];
    const danger = this.getDangerLevel();
    if (danger > 0.3) {
      warningLines.push('SIRENS LIVE');
    }
    if (danger > 0.6) {
      warningLines.push('SMOKE RISING');
    }
    if (danger > 0.82) {
      warningLines.push('INCINERATOR NEAR');
    }
    this.warningText.setText(warningLines.join('\n'));

    if (climbedMeters - this.lastHeightAnnounce >= 250) {
      this.lastHeightAnnounce = climbedMeters;
      this.flashMessage(`${Math.floor(climbedMeters)} m climbed. Keep moving.`, 900, '#bdeeff');
    }
  }

  private updateAtmosphere(): void {
    const danger = this.getDangerLevel();
    this.heatOverlay.setAlpha(Phaser.Math.Linear(0.02, this.player.hasHeatShield ? 0.18 : 0.33, danger));
    this.sirenOverlay.setAlpha(danger > 0.5 ? Math.abs(Math.sin(this.time.now / 160)) * danger * 0.12 : 0);
    this.smokeEmitter?.setFrequency(Phaser.Math.Linear(260, 100, danger));
    this.smokeEmitter?.setQuantity(danger > 0.65 ? 2 : 1);
    this.exitBeacon.setScale(1 + Math.sin(this.time.now / 240) * 0.06);

    if (danger > 0.5 && Math.floor(this.time.now) % 1400 < 20) {
      this.sfx.playSiren();
    }
  }

  private checkWinLose(): void {
    if (!this.completed && this.timerSeconds <= 0) {
      this.finishRun(false);
    }
  }

  private finishRun(won: boolean): void {
    if (this.completed) {
      return;
    }

    this.completed = true;
    this.sfx.stopMusic();

    const heightMeters = Math.floor(this.getClimbedMeters());
    const save = saveRun(heightMeters, won ? this.timerSeconds : 0);
    const summary: RunSummary = {
      won,
      heightMeters,
      timeRemaining: Math.max(0, this.timerSeconds),
      bestHeightMeters: save.bestHeightMeters,
      bestTimeRemaining: save.bestTimeRemaining,
    };

    this.time.delayedCall(won ? 300 : 1000, () => {
      this.scene.start('end', summary);
    });
  }

  private getClimbedMeters(): number {
    return Math.max(0, (PLAYER_START_Y - this.player.y) / PIXELS_PER_METER);
  }

  private getDangerLevel(): number {
    return 1 - this.timerSeconds / START_TIME_SECONDS;
  }

  private getWallGrip(playerY: number): number {
    const progress = 1 - Phaser.Math.Clamp(playerY / WORLD_HEIGHT, 0, 1);
    if (progress < 0.3) {
      return 0.4;
    }
    if (progress < 0.62) {
      return 0.68;
    }
    if (progress < 0.84) {
      return 0.54;
    }
    return 0.78;
  }

  private isLikelyTouchDevice(): boolean {
    const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    return hasTouch || this.scale.width <= 768;
  }

  private consumeTouchJumpPress(): boolean {
    if (!this.touchState.jump) {
      return false;
    }
    this.touchState.jump = false;
    return true;
  }

  private consumeTouchToolTap(): boolean {
    if (!this.touchState.toolTap) {
      return false;
    }
    this.touchState.toolTap = false;
    return true;
  }

  private resetTouchState(): void {
    this.touchState.left = false;
    this.touchState.right = false;
    this.touchState.up = false;
    this.touchState.down = false;
    this.touchState.jump = false;
    this.touchState.cling = false;
    this.touchState.toolTap = false;
    this.touchState.pull = false;
  }

  private getLaneX(lane: number): number {
    const lanes = [PIT_LEFT + 62, WORLD_WIDTH / 2, PIT_RIGHT - 62];
    return lanes[Phaser.Math.Clamp(lane, 0, lanes.length - 1)];
  }

  private createRunRng(): () => number {
    const generator = new Phaser.Math.RandomDataGenerator([`${this.runSeed}`]);
    return () => generator.frac();
  }

  private addLadderArea(x: number, y: number, width: number, height: number): void {
    const zone = this.add.zone(x, y, width + 10, height + 8);
    this.ladderAreas.push(zone);
  }

  private flashMessage(message: string, durationMs: number, color: string): void {
    this.messageText.setText(message);
    this.messageText.setColor(color);
    this.tweens.killTweensOf(this.messageText);
    this.messageText.setAlpha(1);
    this.time.delayedCall(durationMs, () => {
      this.tweens.add({
        targets: this.messageText,
        alpha: 0,
        duration: 320,
      });
    });
  }
}
