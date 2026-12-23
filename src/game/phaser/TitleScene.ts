import Phaser from 'phaser';
import {
  isTrakteerSupportVisible,
  LOCAL_SAVE_NOTE_TEXT,
  openTrakteerSupport,
} from '../../config/support';

const TEXT_RES =
  typeof window !== 'undefined'
    ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3)
    : 2;
import { soundFX } from '../audio/SoundFX';
import { SaveManager } from '../../utils/SaveManager';

const BGM_PREF_KEY = 'simulasi_anak_kos_bgm_on';

export interface TitleSceneCallbacks {
  onContinue: () => void;
  onStartNew: () => void;
  onAudioToggle?: (muted: boolean) => void;
  onOpenCredits?: () => void;
}

export class TitleScene extends Phaser.Scene {
  private callbacks: TitleSceneCallbacks;
  private bgmEnabled = true;
  private modalContainer: Phaser.GameObjects.Container | null = null;

  constructor(callbacks: TitleSceneCallbacks) {
    super({ key: 'TitleScene' });
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: TitleSceneCallbacks) {
    this.callbacks = callbacks;
  }

  preload() {
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.warn(`Gagal memuat aset menu (${file.key}): ${file.url}`);
    });

    if (!this.textures.exists('ui_logo_sak')) {
      this.load.image('ui_logo_sak', '/assets/ui/logo-sak.png');
    }
    if (!this.textures.exists('title_bg_gang_kos')) {
      this.load.image('title_bg_gang_kos', '/assets/maps/gang_kos_v3.jpg');
    }
  }

  create() {
    this.modalContainer = null;
    this.bgmEnabled = soundFX.isBgmEnabled();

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
    this.add.rectangle(w / 2, h - 75, w, 150, 0x160e0a, 0.32).setOrigin(0.5);

    // 2. Animated Logo in upper-center: Pop-in (Back.easeOut 600ms) -> Idle float (Sine.easeInOut yoyo)
    const logoY = h * 0.27;
    if (this.textures.exists('ui_logo_sak')) {
      const logo = this.add.image(w / 2, logoY, 'ui_logo_sak').setOrigin(0.5);
      const maxLogoW = Math.min(w * 0.82, 340);
      const targetScale = maxLogoW / logo.width;
      logo.setScale(0);

      this.tweens.add({
        targets: logo,
        scale: targetScale,
        duration: 600,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!logo.active) return;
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
    } else {
      const titleText = this.add
        .text(Math.round(w / 2), Math.round(logoY), 'SIMULASI\nANAK KOS', {
          fontFamily: '"Fredoka", sans-serif',
          fontSize: `${Math.round(w * 0.105)}px`,
          fontStyle: 'bold',
          color: '#FFF6E5',
          stroke: '#4A2E1B',
          strokeThickness: 8,
          align: 'center',
          resolution: TEXT_RES,
        })
        .setOrigin(0.5)
        .setScale(0);

      this.tweens.add({
        targets: titleText,
        scale: 1,
        duration: 600,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!titleText.active) return;
          this.tweens.add({
            targets: titleText,
            y: logoY - 10,
            duration: 1850,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1,
          });
        },
      });
    }

    // Subtitle badge
    this.add
      .text(Math.round(w / 2), Math.round(h * 0.455), 'Hidup Mandiri di Kota Nawasena', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: `${Math.max(12, Math.round(w * 0.031))}px`,
        fontStyle: 'bold',
        color: '#FFE7BD',
        stroke: '#2E1C12',
        strokeThickness: 4,
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    // 3. Touch-friendly Main Menu Buttons
    const hasSave = SaveManager.hasSave();
    const btnW = Math.min(w * 0.72, 286);
    const btnH = Math.max(48, Math.round(h * 0.064));
    const startY = h * 0.54;
    const gapY = btnH + 12;

    // Lanjutkan
    this.createMenuButton(
      w / 2,
      startY,
      btnW,
      btnH,
      'Lanjutkan',
      hasSave ? 0x3f7a53 : 0x5c534c,
      hasSave ? 0x2c563a : 0x3f3934,
      hasSave ? '#FFFFFF' : '#B7ACA3',
      hasSave,
      () => {
        if (!hasSave) return;
        soundFX.tap();
        this.callbacks.onContinue();
      }
    );

    // Mulai Baru
    this.createMenuButton(
      w / 2,
      startY + gapY,
      btnW,
      btnH,
      'Mulai Baru',
      0xc96a2b,
      0x8f4616,
      '#FFFFFF',
      true,
      () => {
        soundFX.tap();
        if (SaveManager.hasSave()) {
          this.showOverwriteConfirm();
        } else {
          this.callbacks.onStartNew();
        }
      }
    );

    // Pengaturan
    this.createMenuButton(
      w / 2,
      startY + gapY * 2,
      btnW,
      btnH,
      'Pengaturan',
      0xf6ead5,
      0xb99d79,
      '#4A2E1B',
      true,
      () => {
        soundFX.tap();
        this.showSettingsModal();
      }
    );

    // Secondary compact pill row: ☕ Dukung Dev (Web only) + Credits
    const showTrakteer = isTrakteerSupportVisible();
    const pillY = startY + gapY * 2 + btnH / 2 + 28;
    const pillH = 34;
    if (showTrakteer) {
      const pillGap = 10;
      const pillW = Math.min((btnW - pillGap) / 2, 138);
      this.createCompactPill(
        w / 2 - pillW / 2 - pillGap / 2,
        pillY,
        pillW,
        pillH,
        '☕ Dukung Dev',
        0xfff2dc,
        0xc96a2b,
        '#7A3810',
        () => {
          soundFX.tap();
          openTrakteerSupport();
        }
      );
      this.createCompactPill(
        w / 2 + pillW / 2 + pillGap / 2,
        pillY,
        pillW,
        pillH,
        'Credits',
        0xf3e6d3,
        0xb99d79,
        '#4A2E1B',
        () => {
          soundFX.tap();
          this.callbacks.onOpenCredits?.();
        }
      );
    } else {
      this.createCompactPill(
        w / 2,
        pillY,
        132,
        pillH,
        'Credits',
        0xf3e6d3,
        0xb99d79,
        '#4A2E1B',
        () => {
          soundFX.tap();
          this.callbacks.onOpenCredits?.();
        }
      );
    }

    // 1-line local storage notice + footer version (anchored below buttons so ENVELOP never clips them)
    this.add
      .text(Math.round(w / 2), Math.round(pillY + 40), LOCAL_SAVE_NOTE_TEXT, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '10px',
        color: '#F2E2CC',
        align: 'center',
        wordWrap: { width: w * 0.86 },
        resolution: TEXT_RES,
      })
      .setOrigin(0.5)
      .setAlpha(0.9);

    this.add
      .text(Math.round(w / 2), Math.round(pillY + 66), 'v1.0 • Web Early Access • Nawasena Games', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '10.5px',
        color: '#E7D5BC',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5)
      .setAlpha(0.78);
  }

  private createCompactPill(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fillColor: number,
    borderColor: number,
    textColor: string,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const radius = Math.min(h / 2, w / 2);
    const bg = this.add.graphics();
    bg.fillStyle(fillColor, 0.96);
    bg.lineStyle(2, borderColor, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, radius);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, radius);

    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: textColor,
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    container.add([bg, txt]);
    container.setSize(w, h);
    container.setInteractive({ useHandCursor: true });

    let isPressed = false;
    container.on('pointerdown', () => {
      if (this.modalContainer) return;
      isPressed = true;
      container.setScale(0.95);
    });
    container.on('pointerup', () => {
      if (!isPressed) return;
      isPressed = false;
      container.setScale(1);
      if (this.modalContainer) return;
      onClick();
    });
    container.on('pointerout', () => {
      isPressed = false;
      container.setScale(1);
    });
    return container;
  }

  private createMenuButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fillColor: number,
    borderColor: number,
    textColor: string,
    enabled: boolean,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);

    const shadow = this.add.graphics();
    shadow.fillStyle(0x160e0a, enabled ? 0.35 : 0.18);
    shadow.fillRoundedRect(-w / 2, -h / 2 + 4, w, h, 16);

    const bg = this.add.graphics();
    bg.fillStyle(fillColor, enabled ? 1 : 0.72);
    bg.lineStyle(3, borderColor, enabled ? 1 : 0.65);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);

    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: `${Math.max(17, Math.round(h * 0.34))}px`,
        fontStyle: 'bold',
        color: textColor,
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    container.add([shadow, bg, txt]);
    container.setSize(w, h);

    if (enabled) {
      let isPressed = false;
      container.setInteractive({ useHandCursor: true });
      container.on('pointerover', () => {
        if (this.modalContainer) return;
        this.tweens.add({ targets: container, scale: 1.03, duration: 100 });
      });
      container.on('pointerout', () => {
        isPressed = false;
        this.tweens.add({ targets: container, scale: 1, duration: 100 });
      });
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.modalContainer) return;
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        isPressed = true;
        this.tweens.add({ targets: container, scale: 0.96, duration: 70 });
      });
      container.on('pointerup', (pointer: Phaser.Input.Pointer) => {
        if (!isPressed || this.modalContainer) {
          isPressed = false;
          return;
        }
        isPressed = false;
        if (pointer.event && pointer.event.target !== this.game.canvas) return;
        this.tweens.add({ targets: container, scale: 1, duration: 90 });
        onClick();
      });
    }

    return container;
  }

  private closeSubModal() {
    if (this.modalContainer) {
      this.modalContainer.destroy();
      this.modalContainer = null;
    }
  }

  private showOverwriteConfirm() {
    this.closeSubModal();
    const w = this.scale.width;
    const h = this.scale.height;
    const boxW = Math.min(w * 0.84, 326);
    const boxH = 210;

    const root = this.add.container(0, 0).setDepth(20);
    const dimmer = this.add
      .rectangle(w / 2, h / 2, w, h, 0x0e0906, 0.62)
      .setInteractive();

    const card = this.add.graphics();
    card.fillStyle(0xfbf4e7, 1);
    card.lineStyle(3, 0x6d4832, 1);
    card.fillRoundedRect(w / 2 - boxW / 2, h / 2 - boxH / 2, boxW, boxH, 22);
    card.strokeRoundedRect(w / 2 - boxW / 2, h / 2 - boxH / 2, boxW, boxH, 22);

    const heading = this.add
      .text(Math.round(w / 2), Math.round(h / 2 - 58), 'Mulai Game Baru?', {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#4A2E1B',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    const body = this.add
      .text(
        Math.round(w / 2),
        Math.round(h / 2 - 12),
        'Data simpanan lama akan tertimpa\njika kamu memulai permainan baru.',
        {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '13px',
          color: '#6D4832',
          align: 'center',
          lineSpacing: 5,
          resolution: TEXT_RES,
        }
      )
      .setOrigin(0.5);

    const btnW = (boxW - 44) / 2;
    const btnY = h / 2 + 54;

    const cancelBtn = this.createModalBtn(
      w / 2 - btnW / 2 - 6,
      btnY,
      btnW,
      44,
      'Batal',
      0xefe3d2,
      0xc4ae92,
      '#4A2E1B',
      () => {
        soundFX.tap();
        this.closeSubModal();
      }
    );

    const confirmBtn = this.createModalBtn(
      w / 2 + btnW / 2 + 6,
      btnY,
      btnW,
      44,
      'Ya, Mulai',
      0xc96a2b,
      0x8f4616,
      '#FFFFFF',
      () => {
        soundFX.tap();
        this.closeSubModal();
        this.callbacks.onStartNew();
      }
    );

    root.add([dimmer, card, heading, body, cancelBtn, confirmBtn]);
    this.modalContainer = root;
  }

  private showSettingsModal() {
    this.closeSubModal();
    const w = this.scale.width;
    const h = this.scale.height;
    const boxW = Math.min(w * 0.86, 336);
    const boxH = 312;
    const controlMode = SaveManager.getControlMode();

    const root = this.add.container(0, 0).setDepth(20);
    const dimmer = this.add
      .rectangle(w / 2, h / 2, w, h, 0x0e0906, 0.62)
      .setInteractive();

    const card = this.add.graphics();
    card.fillStyle(0xfbf4e7, 1);
    card.lineStyle(3, 0x6d4832, 1);
    card.fillRoundedRect(w / 2 - boxW / 2, h / 2 - boxH / 2, boxW, boxH, 22);
    card.strokeRoundedRect(w / 2 - boxW / 2, h / 2 - boxH / 2, boxW, boxH, 22);

    const heading = this.add
      .text(Math.round(w / 2), Math.round(h / 2 - 118), 'Pengaturan', {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#4A2E1B',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    const sfxBtn = this.createModalBtn(
      w / 2,
      h / 2 - 64,
      boxW - 40,
      44,
      `Efek Suara (SFX): ${soundFX.muted ? 'OFF' : 'ON'}`,
      soundFX.muted ? 0xd9cfc3 : 0x3f7a53,
      soundFX.muted ? 0x9b8f82 : 0x2c563a,
      soundFX.muted ? '#5D4F43' : '#FFFFFF',
      () => {
        soundFX.muted = !soundFX.muted;
        this.callbacks.onAudioToggle?.(soundFX.muted);
        if (!soundFX.muted) soundFX.tap();
        this.showSettingsModal();
      }
    );

    const bgmBtn = this.createModalBtn(
      w / 2,
      h / 2 - 10,
      boxW - 40,
      44,
      `Musik BGM: ${this.bgmEnabled ? 'ON' : 'OFF'}`,
      this.bgmEnabled ? 0x3f7a53 : 0xd9cfc3,
      this.bgmEnabled ? 0x2c563a : 0x9b8f82,
      this.bgmEnabled ? '#FFFFFF' : '#5D4F43',
      () => {
        this.bgmEnabled = !this.bgmEnabled;
        soundFX.setBgmEnabled(this.bgmEnabled);
        soundFX.tap();
        this.showSettingsModal();
      }
    );

    const ctrlBtn = this.createModalBtn(
      w / 2,
      h / 2 + 44,
      boxW - 40,
      44,
      controlMode === 'tap'
        ? 'Kontrol: Tap-to-Move'
        : 'Kontrol: Joystick Mengambang',
      0x365775,
      0x253e54,
      '#FFFFFF',
      () => {
        soundFX.tap();
        SaveManager.setControlMode(controlMode === 'tap' ? 'floating' : 'tap');
        this.showSettingsModal();
      }
    );

    const closeBtn = this.createModalBtn(
      w / 2,
      h / 2 + 108,
      boxW - 96,
      42,
      'Tutup',
      0xc96a2b,
      0x8f4616,
      '#FFFFFF',
      () => {
        soundFX.tap();
        this.closeSubModal();
      }
    );

    root.add([dimmer, card, heading, sfxBtn, bgmBtn, ctrlBtn, closeBtn]);
    this.modalContainer = root;
  }

  private createModalBtn(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fillColor: number,
    borderColor: number,
    textColor: string,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const bg = this.add.graphics();
    bg.fillStyle(fillColor, 1);
    bg.lineStyle(2.5, borderColor, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 12);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 12);

    const t = this.add
      .text(0, 0, label, {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: textColor,
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    c.add([bg, t]);
    c.setSize(w, h);
    let isPressed = false;
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.event && pointer.event.target !== this.game.canvas) return;
      isPressed = true;
      c.setScale(0.96);
    });
    c.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!isPressed) return;
      isPressed = false;
      c.setScale(1);
      if (pointer.event && pointer.event.target !== this.game.canvas) return;
      onClick();
    });
    c.on('pointerout', () => {
      isPressed = false;
      c.setScale(1);
    });
    return c;
  }
}
