import Phaser from 'phaser';
import {
  isTrakteerSupportVisible,
  LOCAL_SAVE_NOTE_TEXT,
  openTrakteerSupport,
  SUPPORT_PITCH_TEXT,
} from '../../config/support';

const TEXT_RES =
  typeof window !== 'undefined'
    ? Math.min(Math.max(window.devicePixelRatio || 2, 2), 3)
    : 2;
import { soundFX } from '../audio/SoundFX';
import { gameStore } from '../state/GameStore';
import { SaveManager } from '../../utils/SaveManager';

export interface PauseSceneCallbacks {
  onResume?: () => void;
  onReturnToMenu?: () => void;
  onOpenCredits?: () => void;
}

export class PauseScene extends Phaser.Scene {
  private callbacks: PauseSceneCallbacks;
  private toastContainer: Phaser.GameObjects.Container | null = null;
  private toastTimer: Phaser.Time.TimerEvent | null = null;

  constructor(callbacks: PauseSceneCallbacks = {}) {
    super({ key: 'PauseScene' });
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: PauseSceneCallbacks) {
    this.callbacks = callbacks;
  }

  create() {
    this.toastContainer = null;
    this.toastTimer = null;

    const w = this.scale.width;
    const h = this.scale.height;

    // Semi-transparent dark backdrop over paused gameplay
    this.add.rectangle(w / 2, h / 2, w, h, 0x160f0b, 0.68).setInteractive();

    const showTrakteer = isTrakteerSupportVisible();

    // Warm cozy pause card
    const cardW = Math.min(w * 0.86, 336);
    const cardH = showTrakteer ? 556 : 464;
    const cardTop = h / 2 - cardH / 2;
    const card = this.add.graphics();
    card.fillStyle(0xfbf4e7, 1);
    card.lineStyle(3.5, 0x6d4832, 1);
    card.fillRoundedRect(w / 2 - cardW / 2, cardTop, cardW, cardH, 24);
    card.strokeRoundedRect(w / 2 - cardW / 2, cardTop, cardW, cardH, 24);

    // Header
    this.add
      .text(Math.round(w / 2), Math.round(cardTop + 36), 'Jeda Permainan', {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: `${Math.max(21, Math.round(w * 0.052))}px`,
        fontStyle: 'bold',
        color: '#4A2E1B',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    this.add
      .text(Math.round(w / 2), Math.round(cardTop + 62), 'Simulasi Anak Kos', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#8C6242',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    const btnW = cardW - 36;
    const btnH = 42;
    const startY = cardTop + 104;
    const gap = 50;

    // 1. Lanjutkan
    this.createButton(
      w / 2,
      startY,
      btnW,
      btnH,
      'Lanjutkan',
      0x3f7a53,
      0x2c563a,
      '#FFFFFF',
      () => {
        soundFX.tap();
        this.resumeGameplay();
      }
    );

    // 2. Simpan Game
    this.createButton(
      w / 2,
      startY + gap,
      btnW,
      btnH,
      'Simpan Game',
      0xc96a2b,
      0x8f4616,
      '#FFFFFF',
      () => {
        const ok = SaveManager.saveGame(gameStore.state);
        soundFX.coin();
        this.showToast(ok ? 'Game berhasil disimpan!' : 'Gagal menyimpan game.');
      }
    );

    // 3. Mode Kontrol (langsung aktif tanpa restart!)
    const initialMode = SaveManager.getControlMode();
    const ctrlLabel = (m: 'tap' | 'floating') =>
      m === 'tap' ? 'Kontrol: Tap-to-Move' : 'Kontrol: Joystick Mengambang';
    const ctrlBtn = this.createButton(
      w / 2,
      startY + gap * 2,
      btnW,
      btnH,
      ctrlLabel(initialMode),
      0x365775,
      0x253e54,
      '#FFFFFF',
      () => {
        soundFX.tap();
        const nextMode = SaveManager.getControlMode() === 'tap' ? 'floating' : 'tap';
        SaveManager.setControlMode(nextMode);
        const textObj = ctrlBtn.list[1] as Phaser.GameObjects.Text | undefined;
        if (textObj) textObj.setText(ctrlLabel(nextMode));
        this.showToast(
          nextMode === 'tap'
            ? 'Mode Tap-to-Move aktif!'
            : 'Mode Joystick Mengambang aktif!'
        );
      }
    );

    // 4. Musik BGM On/Off
    const bgmLabel = (on: boolean) => `Musik BGM: ${on ? 'ON' : 'OFF'}`;
    const bgmBtn = this.createButton(
      w / 2,
      startY + gap * 3,
      btnW,
      btnH,
      bgmLabel(soundFX.isBgmEnabled()),
      soundFX.isBgmEnabled() ? 0x4e7a5b : 0xa39382,
      soundFX.isBgmEnabled() ? 0x355840 : 0x7a6b5c,
      '#FFFFFF',
      () => {
        const nextBgm = !soundFX.isBgmEnabled();
        soundFX.setBgmEnabled(nextBgm);
        soundFX.tap();
        const textObj = bgmBtn.list[1] as Phaser.GameObjects.Text | undefined;
        if (textObj) textObj.setText(bgmLabel(nextBgm));
        this.showToast(nextBgm ? 'Musik BGM dinyalakan!' : 'Musik BGM dimatikan.');
      }
    );

    // 5. Kembali ke Menu
    this.createButton(
      w / 2,
      startY + gap * 4,
      btnW,
      btnH,
      'Kembali ke Menu',
      0xefe3d2,
      0xbfa689,
      '#4A2E1B',
      () => {
        soundFX.tap();
        this.returnToTitle();
      }
    );

    // 6. Kartu Dukungan Trakteer (hanya di versi Web dengan VITE_TRAKTEER_URL valid)
    let afterY = startY + gap * 4 + 36;
    if (showTrakteer) {
      const boxH = 104;
      const boxTop = afterY + 4;
      const box = this.add.graphics();
      box.fillStyle(0xfff4e2, 1);
      box.lineStyle(2, 0xdca76f, 1);
      box.fillRoundedRect(w / 2 - btnW / 2, boxTop, btnW, boxH, 16);
      box.strokeRoundedRect(w / 2 - btnW / 2, boxTop, btnW, boxH, 16);

      this.add
        .text(Math.round(w / 2), Math.round(boxTop + 31), SUPPORT_PITCH_TEXT, {
          fontFamily: '"Plus Jakarta Sans", sans-serif',
          fontSize: '10.5px',
          color: '#5C3A22',
          align: 'center',
          wordWrap: { width: btnW - 22 },
          lineSpacing: 2,
          resolution: TEXT_RES,
        })
        .setOrigin(0.5);

      this.createButton(
        w / 2,
        boxTop + 79,
        btnW - 28,
        34,
        '☕ Dukung di Trakteer',
        0xc96a2b,
        0x8f4616,
        '#FFFFFF',
        () => {
          soundFX.tap();
          openTrakteerSupport();
        }
      );

      afterY = boxTop + boxH + 12;
    }

    // Credits link + local storage note
    const creditsTxt = this.add
      .text(Math.round(w / 2), Math.round(afterY + 12), 'Credits & Special Thanks', {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#8E4E24',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    creditsTxt.on('pointerup', () => {
      soundFX.tap();
      this.callbacks.onOpenCredits?.();
    });

    this.add
      .text(Math.round(w / 2), Math.round(cardTop + cardH - 22), LOCAL_SAVE_NOTE_TEXT, {
        fontFamily: '"Plus Jakarta Sans", sans-serif',
        fontSize: '9.5px',
        color: '#7A5942',
        align: 'center',
        wordWrap: { width: btnW },
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);
  }

  private resumeGameplay() {
    this.clearToast();
    this.scene.stop('PauseScene');
    this.scene.resume('IsoWorldScene');
    this.callbacks.onResume?.();
  }

  private returnToTitle() {
    this.clearToast();
    // Cleanly stop active gameplay scene so listeners/audio never duplicate
    if (this.scene.isActive('IsoWorldScene') || this.scene.isPaused('IsoWorldScene')) {
      this.scene.stop('IsoWorldScene');
    }
    this.scene.stop('PauseScene');
    this.callbacks.onReturnToMenu?.();
    this.scene.start('TitleScene');
  }

  private showToast(message: string) {
    this.clearToast();
    const w = this.scale.width;
    const h = this.scale.height;

    const container = this.add.container(w / 2, h / 2 + 188).setDepth(50).setAlpha(0);
    const toastW = Math.min(w * 0.78, 280);
    const toastH = 42;
    const bg = this.add.graphics();
    bg.fillStyle(0x2e6e48, 0.96);
    bg.lineStyle(2, 0xb7e3c3, 1);
    bg.fillRoundedRect(-toastW / 2, -toastH / 2, toastW, toastH, 14);
    bg.strokeRoundedRect(-toastW / 2, -toastH / 2, toastW, toastH, 14);

    const txt = this.add
      .text(0, 0, message, {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#FFFFFF',
        resolution: TEXT_RES,
      })
      .setOrigin(0.5);

    container.add([bg, txt]);
    this.toastContainer = container;

    this.tweens.add({
      targets: container,
      alpha: 1,
      y: h / 2 + 178,
      duration: 180,
      ease: 'Quad.easeOut',
    });

    this.toastTimer = this.time.delayedCall(1500, () => {
      if (!this.toastContainer) return;
      this.tweens.add({
        targets: this.toastContainer,
        alpha: 0,
        duration: 220,
        onComplete: () => this.clearToast(),
      });
    });
  }

  private clearToast() {
    if (this.toastTimer) {
      this.toastTimer.remove(false);
      this.toastTimer = null;
    }
    if (this.toastContainer) {
      this.toastContainer.destroy();
      this.toastContainer = null;
    }
  }

  private createButton(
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
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 14);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 14);

    const t = this.add
      .text(0, 0, label, {
        fontFamily: '"Fredoka", sans-serif',
        fontSize: '16px',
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
