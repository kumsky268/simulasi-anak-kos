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
      console.warn(`Gagal memuat aset menu (${file.key}): ${file.url}`);
    };
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileLoadError);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.load.off(Phaser.Loader.Events.FILE_LOAD_ERROR, onFileLoadError);
    });

    if (!this.textures.exists('ui_logo_sak')) {
      this.load.image('ui_logo_sak', '/assets/ui/logo-sak.png');
    }
    if (!this.textures.exists('title_bg_gang_kos')) {
      this.load.image('title_bg_gang_kos', '/assets/maps/gang_kos_v3.jpg');
    }
  }

  create() {
    // Keep reference to callbacks for API compatibility
    void this.callbacks;

    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Cozy background (Gang Kos Bu Retno) with subtle dark warm overlay
    if (this.textures.exists('title_bg_gang_kos')) {
      const bg = this.add.image(w / 2, h / 2, 'title_bg_gang_kos');
      const scaleCover = Math.max(w / bg.width, h / bg.height);
      bg.setScale(scaleCover).setOrigin(0.5);
    } else {
      const fallback = this.add.graphics();
      fallback.fillGradientStyle(0x3a281d, 0x3a281d, 0x1e1510, 0x1e1510, 1);
      fallback.fillRect(0, 0, w, h);
    }

    // Soft dark warm overlay for crisp logo & button readability
    this.add.rectangle(w / 2, h / 2, w, h, 0x1b120d, 0.5).setOrigin(0.5);
    // Subtle vignette strip along bottom
    this.add.rectangle(w / 2, h - 75, w, 150, 0x160e0a, 0.34).setOrigin(0.5);

    // 2. Animated Logo in upper-center: Pop-in (Back.easeOut 600ms) -> Idle float (Sine.easeInOut yoyo)
    const logoY = h * 0.255;
    if (this.textures.exists('ui_logo_sak')) {
      const logo = this.add.image(w / 2, logoY, 'ui_logo_sak').setOrigin(0.5);
      const maxLogoW = Math.min(w * 0.8, 330);
      const targetScale = maxLogoW / logo.width;
      logo.setScale(0);

      this.tweens.add({
        targets: logo,
        scale: targetScale,
        duration: 600,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!logo.active || !this.sys?.isActive()) return;
          this.tweens.add({
            targets: logo,
            y: logoY - 10,
            duration: 1850,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
          });
        },
      });
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tweens.killAll();
      this.time.removeAllEvents();
    });
  }
}
