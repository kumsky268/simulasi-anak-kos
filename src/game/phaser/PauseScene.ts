import Phaser from 'phaser';

export interface PauseSceneCallbacks {
  onResume?: () => void;
  onReturnToMenu?: () => void;
  onOpenCredits?: () => void;
}

/**
 * Lightweight Phaser scene that holds the paused state cleanly while
 * PauseMenuOverlay renders crisp HiDPI DOM controls on top.
 */
export class PauseScene extends Phaser.Scene {
  private callbacks: PauseSceneCallbacks;

  constructor(callbacks: PauseSceneCallbacks = {}) {
    super({ key: 'PauseScene' });
    this.callbacks = callbacks;
  }

  public setCallbacks(callbacks: PauseSceneCallbacks) {
    this.callbacks = callbacks;
  }

  create() {
    void this.callbacks;
    // Interactive blocker on canvas behind React PauseMenuOverlay
    const w = this.scale.width;
    const h = this.scale.height;
    this.add.rectangle(w / 2, h / 2, w, h, 0x160f0b, 0.01).setInteractive();
  }
}
