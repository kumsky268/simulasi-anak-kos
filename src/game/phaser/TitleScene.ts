import Phaser from 'phaser';

export interface TitleSceneCallbacks {
  onContinue: () => void;
  onStartNew: () => void;
  onAudioToggle?: (muted: boolean) => void;
  onOpenCredits?: () => void;
}

/**
 * TitleScene renders the cozy animated Gang Kos backdrop and floating game logo
 * behind the crisp HiDPI React TitleMenuOverlay.
 */
export class TitleScene extends Phaser.Scene {
  private callbacks: TitleSceneCallbacks;

  constructor(callbacks: TitleSceneCallbacks) {
    super({ key: 'TitleScene' });
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: TitleSceneCallbacks) {
    this.callbacks = callbacks;
  }

  preload() {
    const onFileLoadError = (file: Phaser.Loader.File) => {
      console.error(`[TitleScene] Gagal memuat aset (${file.key}): ${file.url}`);
    };
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileLoadError);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileLoadError);
    });

    if (!this.textures.exists('ui_logo_sak')) {
      this.load.image('ui_logo_sak', '/assets/ui/logo-sak.png');
    }
    if (!this.textures.exists('title_bg_gang_kos')) {
      this.load.image('title_bg_gang_kos', '/assets/maps/gang_kos_v3.jpg?v=2');
    }
  }

  create() {
    // Keep reference to callbacks for API compatibility
    void this.callbacks;

    const w = this.scale.width;
    const h = this.scale.height;

    let bgImg: Phaser.GameObjects.Image | null = null;
    let fallbackGfx: Phaser.GameObjects.Graphics | null = null;
    if (this.textures.exists('title_bg_gang_kos')) {
      bgImg = this.add.image(w / 2, h / 2, 'title_bg_gang_kos').setOrigin(0.5);
      const scaleCover = Math.max(w / bgImg.width, h / bgImg.height);
      bgImg.setScale(scaleCover);
    } else {
      fallbackGfx = this.add.graphics();
      fallbackGfx.fillGradientStyle(0x3a281d, 0x3a281d, 0x1e1510, 0x1e1510, 1);
      fallbackGfx.fillRect(0, 0, w, h);
    }

    // Soft dark warm overlay for crisp logo & button readability
    const darkOverlay = this.add.rectangle(w / 2, h / 2, w, h, 0x1b120d, 0.5).setOrigin(0.5);
    // Subtle vignette strip along bottom (portrait only so it never cuts across landscape logo)
    const bottomVignette = this.add
      .rectangle(w / 2, h - 75, w, 150, 0x160e0a, 0.34)
      .setOrigin(0.5);

    const getLogoLayout = (vw: number, vh: number) => {
      const land = vw > vh;
      return {
        x: land ? vw * 0.28 : vw / 2,
        y: land ? vh * 0.48 : vh * 0.255,
        maxW: land ? Math.min(vw * 0.38, 300, vh * 0.72) : Math.min(vw * 0.8, 330),
        land,
      };
    };

    const initLayout = getLogoLayout(w, h);
    bottomVignette.setVisible(!initLayout.land);

    // 2. Animated Logo: Pop-in (Back.easeOut 600ms) -> Idle float (Sine.easeInOut yoyo)
    let logoImg: Phaser.GameObjects.Image | null = null;
    let logoFloatTween: Phaser.Tweens.Tween | null = null;

    const startLogoFloat = (target: Phaser.GameObjects.Image, baseY: number) => {
      if (logoFloatTween) {
        logoFloatTween.stop();
        logoFloatTween = null;
      }
      if (!target.active || !this.sys?.isActive()) return;
      target.y = baseY;
      logoFloatTween = this.tweens.add({
        targets: target,
        y: baseY - 7,
        duration: 1850,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
    };

    if (this.textures.exists('ui_logo_sak')) {
      logoImg = this.add.image(initLayout.x, initLayout.y, 'ui_logo_sak').setOrigin(0.5);
      const targetScale = initLayout.maxW / logoImg.width;
      logoImg.setScale(0);

      this.tweens.add({
        targets: logoImg,
        scale: targetScale,
        duration: 600,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (logoImg) {
            const cur = getLogoLayout(this.scale.width, this.scale.height);
            startLogoFloat(logoImg, cur.y);
          }
        },
      });
    }

    const onResize = (gameSize: Phaser.Structs.Size) => {
      if (!this.sys?.isActive()) return;
      const nw = gameSize.width;
      const nh = gameSize.height;
      this.cameras?.main?.setViewport(0, 0, nw, nh);
      const lay = getLogoLayout(nw, nh);
      if (bgImg?.active) {
        bgImg.setPosition(nw / 2, nh / 2);
        bgImg.setScale(Math.max(nw / bgImg.width, nh / bgImg.height));
      }
      if (fallbackGfx?.active) {
        fallbackGfx.clear();
        fallbackGfx.fillGradientStyle(0x3a281d, 0x3a281d, 0x1e1510, 0x1e1510, 1);
        fallbackGfx.fillRect(0, 0, nw, nh);
      }
      darkOverlay.setPosition(nw / 2, nh / 2).setSize(nw, nh);
      bottomVignette.setPosition(nw / 2, nh - 75).setSize(nw, 150).setVisible(!lay.land);
      if (logoImg?.active) {
        logoImg.setPosition(lay.x, lay.y);
        logoImg.setScale(lay.maxW / logoImg.width);
        startLogoFloat(logoImg, lay.y);
      }
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.tweens.killAll();
      this.time.removeAllEvents();
    });
  }
}
