import Phaser from 'phaser';
import { FLOOR_Y, GAME_HEIGHT, PIT_LEFT, PIT_RIGHT } from '../config';

const RUN_SPEED = 165;
const AIR_SPEED = 150;
const JUMP_VELOCITY = -320;
const CLIMB_SPEED = 115;
const COYOTE_MS = 110;
const JUMP_BUFFER_MS = 140;

export interface PlayerInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  clingHeld: boolean;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private touchingLadder = false;
  private wallCling = false;
  private wallClingSide: -1 | 0 | 1 = 0;
  private lastSafeY = FLOOR_Y - 64;
  private lastLandVelocity = 0;

  public hasIcePicks = false;
  public icePickDurability = 0;
  public hasMagneticBoots = false;
  public hasHeatShield = false;
  public activeTool: 'none' | 'grappling_device' | 'extendable_ladder' = 'none';
  public activeToolCharges = 0;
  public grappleCooldown = 0;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'player');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setDepth(10);
    this.setDisplaySize(22, 30);
    this.setCollideWorldBounds(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(14, 26);
    body.setOffset(4, 4);
    body.setMaxVelocity(240, 650);
    body.setDragX(0);
    body.setGravityY(650);
  }

  public update(input: PlayerInput, deltaSeconds: number, gripQuality: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (onGround) {
      this.coyoteTimer = COYOTE_MS;
      this.lastSafeY = Math.min(this.lastSafeY, this.y);
      if (this.lastLandVelocity > 220) {
        this.scene.events.emit('player-hard-land');
      }
      this.lastLandVelocity = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - deltaSeconds * 1000);
      this.lastLandVelocity = Math.max(this.lastLandVelocity, body.velocity.y);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = JUMP_BUFFER_MS;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - deltaSeconds * 1000);
    }

    this.grappleCooldown = Math.max(0, this.grappleCooldown - deltaSeconds);

    if (this.touchingLadder && (input.up || input.down)) {
      this.wallCling = false;
      body.setAllowGravity(false);
      const climbDirection = (input.up ? -1 : 0) + (input.down ? 1 : 0);
      body.setVelocityY(climbDirection * CLIMB_SPEED);
      body.setVelocityX(0);
      this.setTint(0xd3f3ff);
      this.touchingLadder = false;
      return;
    }

    this.touchingLadder = false;
    body.setAllowGravity(true);
    this.clearTint();

    const speed = onGround ? RUN_SPEED : AIR_SPEED;
    if (input.left && !input.right) {
      body.setVelocityX(-speed);
      this.setFlipX(true);
    } else if (input.right && !input.left) {
      body.setVelocityX(speed);
      this.setFlipX(false);
    } else if (onGround) {
      body.setVelocityX(0);
    } else {
      body.setVelocityX(body.velocity.x * 0.94);
    }

    if (this.canCling(input, gripQuality)) {
      this.applyWallCling(input, gripQuality);
    } else {
      this.wallCling = false;
      this.wallClingSide = 0;
    }

    if (this.jumpBufferTimer > 0 && (onGround || this.coyoteTimer > 0 || this.wallCling)) {
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      if (this.wallCling && this.wallClingSide !== 0) {
        body.setVelocityX(-this.wallClingSide * 180);
      }
      body.setVelocityY(JUMP_VELOCITY);
      this.wallCling = false;
      this.wallClingSide = 0;
      this.scene.events.emit('player-jump');
    }

    if (!input.jumpHeld && body.velocity.y < -150) {
      body.setVelocityY(body.velocity.y * 0.92);
    }

    if (body.y > GAME_HEIGHT + FLOOR_Y) {
      this.rescueToSafePoint();
    }
  }

  public setTouchingLadder(): void {
    this.touchingLadder = true;
  }

  public canUseActiveTool(): boolean {
    return this.activeTool !== 'none' && this.activeToolCharges > 0;
  }

  public consumeActiveToolCharge(): void {
    this.activeToolCharges = Math.max(0, this.activeToolCharges - 1);
    if (this.activeToolCharges === 0) {
      this.activeTool = 'none';
    }
  }

  public grantIcePicks(): void {
    this.hasIcePicks = true;
    this.icePickDurability = Math.min(100, this.icePickDurability + 100);
  }

  public grantTool(toolId: 'grappling_device' | 'extendable_ladder'): void {
    this.activeTool = toolId;
    this.activeToolCharges = toolId === 'grappling_device' ? 4 : 2;
  }

  public rescueToSafePoint(): void {
    this.setPosition(Phaser.Math.Clamp(this.x, PIT_LEFT + 20, PIT_RIGHT - 20), this.lastSafeY - 30);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
  }

  private canCling(input: PlayerInput, gripQuality: number): boolean {
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (body.blocked.down || !input.clingHeld || body.velocity.y < -40) {
      return false;
    }

    const nearLeftWall = this.x <= PIT_LEFT + 14;
    const nearRightWall = this.x >= PIT_RIGHT - 14;
    const hasGripTool = this.hasIcePicks || (this.hasMagneticBoots && gripQuality >= 0.45);
    const hasStamina = this.icePickDurability > 0 || this.hasMagneticBoots;
    return (nearLeftWall || nearRightWall) && hasGripTool && hasStamina;
  }

  private applyWallCling(input: PlayerInput, gripQuality: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const nearLeftWall = this.x <= PIT_LEFT + 14;
    const side: -1 | 1 = nearLeftWall ? -1 : 1;
    this.wallCling = true;
    this.wallClingSide = side;

    if (this.hasIcePicks) {
      this.icePickDurability = Math.max(0, this.icePickDurability - (0.8 - gripQuality) * 24 * this.scene.game.loop.delta / 1000);
    }

    const slipChance = Phaser.Math.Clamp(0.003 + (0.7 - gripQuality) * 0.006, 0.002, 0.01);
    if (Math.random() < slipChance) {
      this.wallCling = false;
      body.setVelocityY(120);
      this.scene.events.emit('player-slip');
      return;
    }

    const climbDirection = (input.up ? -1 : 0) + (input.down ? 1 : 0);
    body.setVelocityX(0);
    body.setVelocityY(climbDirection * CLIMB_SPEED * Phaser.Math.Clamp(gripQuality + 0.3, 0.45, 1));
    this.setTint(0xffe29c);
    this.scene.events.emit('player-cling');
  }
}
