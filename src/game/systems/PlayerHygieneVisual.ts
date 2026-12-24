import Phaser from 'phaser';

const PUFF_TEX_KEY = 'hygiene_odor_puff';
const FLY_TEX_KEY = 'hygiene_pixel_fly';

interface OdorPuff {
  sprite: Phaser.GameObjects.Image;
  phase: number;
  offsetX: number;
  speed: number;
}

interface OrbitFly {
  sprite: Phaser.GameObjects.Image;
  angle: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  verticalPhase: number;
}

/**
 * Lightweight odor puff & orbiting pixel-fly visual above the player.
 * Uses 2 tiny procedural canvas textures (created once with textures.exists guard)
 * and a tiny fixed sprite pool (zero per-frame allocations).
 */
export class PlayerHygieneVisual {
  private scene: Phaser.Scene;
  private puffs: OdorPuff[] = [];
  private flies: OrbitFly[] = [];
  private destroyed = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.ensureTextures();
    this.initPool();
  }

  private ensureTextures() {
    if (!this.scene.textures.exists(PUFF_TEX_KEY)) {
      const tex = this.scene.textures.createCanvas(PUFF_TEX_KEY, 24, 24);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(12, 12, 2, 12, 12, 11);
        grad.addColorStop(0, 'rgba(134, 152, 92, 0.85)');
        grad.addColorStop(0.55, 'rgba(122, 136, 94, 0.45)');
        grad.addColorStop(1, 'rgba(122, 136, 94, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 24, 24);
        tex.refresh();
      }
    }

    if (!this.scene.textures.exists(FLY_TEX_KEY)) {
      const tex = this.scene.textures.createCanvas(FLY_TEX_KEY, 6, 6);
      if (tex) {
        const ctx = tex.getContext();
        // Tiny pixel wing highlight + dark body
        ctx.fillStyle = 'rgba(235, 242, 230, 0.85)';
        ctx.fillRect(1, 1, 4, 2);
        ctx.fillStyle = '#241B14';
        ctx.fillRect(2, 2, 2, 2);
        tex.refresh();
      }
    }
  }

  private initPool() {
    const puffOffsets = [-11, 2, 11];
    const puffPhases = [0, 0.34, 0.68];
    for (let i = 0; i < 3; i++) {
      const sprite = this.scene.add
        .image(0, 0, PUFF_TEX_KEY)
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(500);
      this.puffs.push({
        sprite,
        phase: puffPhases[i],
        offsetX: puffOffsets[i],
        speed: 0.42 + i * 0.08,
      });
    }

    for (let i = 0; i < 2; i++) {
      const sprite = this.scene.add
        .image(0, 0, FLY_TEX_KEY)
        .setOrigin(0.5)
        .setVisible(false)
        .setDepth(505);
      this.flies.push({
        sprite,
        angle: i * Math.PI,
        radiusX: 14 + i * 4,
        radiusY: 6 + i * 2,
        speed: 2.3 + i * 0.6,
        verticalPhase: i * 1.7,
      });
    }
  }

  public update(playerX: number, playerY: number, hygiene: number, deltaMs: number) {
    if (this.destroyed) return;
    const h = typeof hygiene === 'number' ? hygiene : 100;

    if (h >= 40) {
      for (const p of this.puffs) {
        if (p.sprite.visible) p.sprite.setVisible(false);
      }
      for (const f of this.flies) {
        if (f.sprite.visible) f.sprite.setVisible(false);
      }
      return;
    }

    const dt = Math.min(deltaMs, 80) / 1000;
    const isBau = h < 15;
    const activePuffCount = isBau ? 3 : 2;
    const maxAlpha = isBau ? 0.56 : 0.3;
    const baseDepth = playerY + 18;

    for (let i = 0; i < this.puffs.length; i++) {
      const p = this.puffs[i];
      if (i >= activePuffCount) {
        if (p.sprite.visible) p.sprite.setVisible(false);
        continue;
      }
      p.phase = (p.phase + dt * p.speed) % 1;
      const sway = Math.sin(p.phase * Math.PI * 2 + i) * 4;
      const rise = p.phase * 28;
      const fade = Math.sin(p.phase * Math.PI);
      p.sprite
        .setPosition(playerX + p.offsetX + sway, playerY - 26 - rise)
        .setScale(0.6 + p.phase * (isBau ? 0.65 : 0.45))
        .setAlpha(fade * maxAlpha)
        .setDepth(baseDepth)
        .setVisible(true);
    }

    for (let i = 0; i < this.flies.length; i++) {
      const f = this.flies[i];
      if (!isBau) {
        if (f.sprite.visible) f.sprite.setVisible(false);
        continue;
      }
      f.angle += dt * f.speed;
      f.verticalPhase += dt * 4.5;
      const fx = playerX + Math.cos(f.angle) * f.radiusX;
      const fy = playerY - 56 + Math.sin(f.angle) * f.radiusY + Math.sin(f.verticalPhase) * 2.5;
      f.sprite.setPosition(fx, fy).setDepth(baseDepth + 4).setVisible(true);
    }
  }

  public destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const p of this.puffs) {
      if (p.sprite && p.sprite.scene) p.sprite.destroy();
    }
    for (const f of this.flies) {
      if (f.sprite && f.sprite.scene) f.sprite.destroy();
    }
    this.puffs = [];
    this.flies = [];
  }
}
