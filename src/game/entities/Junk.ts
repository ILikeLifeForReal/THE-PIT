import Phaser from 'phaser';
import type { DropDefinition } from '../types';

export class Junk extends Phaser.Physics.Arcade.Sprite {
  public readonly definition: DropDefinition;
  public settled = false;
  public lifespan = 0;
  public settleFrames = 0;
  public wobbleCooldown = 0;
  public isBeingPulled = false;

  constructor(scene: Phaser.Scene, x: number, y: number, definition: DropDefinition) {
    super(scene, x, y, definition.textureKey);
    this.definition = definition;

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 0.5);
    this.setDisplaySize(definition.width, definition.height);
    this.setDepth(4);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(definition.width, definition.height);
    body.setBounce(definition.bounce);
    body.setDrag(definition.drag, 0);
    body.setMaxVelocity(300, 900);
    body.setFriction(0.9, 0);
    body.setCollideWorldBounds(true);

    if (definition.heavy) {
      body.setMass(3);
    }
  }

  public update(deltaSeconds: number): void {
    this.lifespan += deltaSeconds;
    this.wobbleCooldown = Math.max(0, this.wobbleCooldown - deltaSeconds);
    if (this.settled) {
      return;
    }

    const body = this.body as Phaser.Physics.Arcade.Body;
    const mostlyStill = Math.abs(body.velocity.x) < 10 && Math.abs(body.velocity.y) < 16 && body.blocked.down;
    if (mostlyStill) {
      this.settleFrames += 1;
      if (this.settleFrames > 30) {
        this.settle();
      }
    } else {
      this.settleFrames = 0;
    }
  }

  public nudgeForPlayer(weight = 1): void {
    if (!this.definition.unstable || this.settled || this.wobbleCooldown > 0) {
      return;
    }

    this.wobbleCooldown = 0.35;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.velocity.x += Phaser.Math.Between(-20, 20) * weight;
    this.scene.tweens.add({
      targets: this,
      angle: Phaser.Math.Between(-3, 3),
      y: this.y + 2,
      yoyo: true,
      duration: 80,
      onComplete: () => {
        this.angle = 0;
      },
    });
  }

  public settle(): void {
    if (this.settled) {
      return;
    }

    this.settled = true;
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setVelocity(0, 0);
    body.setAllowGravity(false);
    body.setImmovable(true);
    body.moves = false;

    if (this.definition.unstable) {
      this.setTint(0xd8c18e);
    }
  }

  public setPulled(active: boolean): void {
    this.isBeingPulled = active;
    const body = this.body as Phaser.Physics.Arcade.Body;

    if (active) {
      this.setTint(0xf2d78d);
      body.moves = false;
      body.setImmovable(true);
      body.setAllowGravity(false);
      body.setVelocity(0, 0);
      return;
    }

    if (this.definition.unstable) {
      this.setTint(0xd8c18e);
    } else {
      this.clearTint();
    }
  }

  public pullHorizontally(deltaX: number): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    this.x += deltaX;
    body.updateFromGameObject();
  }
}
