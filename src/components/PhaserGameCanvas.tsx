import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { IsoWorldScene, type JoystickVector } from '../game/phaser/IsoWorldScene';
import { PauseScene } from '../game/phaser/PauseScene';
import { TitleScene } from '../game/phaser/TitleScene';

export interface PhaserBridge {
  setJoystickVector: (vec: JoystickVector) => void;
  sitOnFurniture: (uid: string) => void;
  standUp: () => void;
  playSleepAnimation: (onMidpoint: () => void, onComplete: () => void) => void;
  playStudyAnimation: (onComplete: () => string | void) => void;
  openCharacterCreator: () => void;
  startGameplay: () => void;
  pauseGame: () => void;
  resumeGame: () => void;
  returnToTitle: () => void;
}

interface Props {
  onBridgeReady: (bridge: PhaserBridge) => void;
  onTitleContinue?: () => void;
  onTitleStartNew?: () => void;
  onAudioToggle?: (muted: boolean) => void;
  onPauseChange?: (paused: boolean) => void;
  onReturnToTitle?: () => void;
  onOpenCredits?: () => void;
}

export function PhaserGameCanvas({
  onBridgeReady,
  onTitleContinue,
  onTitleStartNew,
  onAudioToggle,
  onPauseChange,
  onReturnToTitle,
  onOpenCredits,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onReadyRef = useRef(onBridgeReady);
  onReadyRef.current = onBridgeReady;
  const onContinueRef = useRef(onTitleContinue);
  onContinueRef.current = onTitleContinue;
  const onStartNewRef = useRef(onTitleStartNew);
  onStartNewRef.current = onTitleStartNew;
  const onAudioToggleRef = useRef(onAudioToggle);
  onAudioToggleRef.current = onAudioToggle;
  const onPauseChangeRef = useRef(onPauseChange);
  onPauseChangeRef.current = onPauseChange;
  const onReturnToTitleRef = useRef(onReturnToTitle);
  onReturnToTitleRef.current = onReturnToTitle;
  const onOpenCreditsRef = useRef(onOpenCredits);
  onOpenCreditsRef.current = onOpenCredits;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const titleScene = new TitleScene({
      onContinue: () => onContinueRef.current?.(),
      onStartNew: () => onStartNewRef.current?.(),
      onAudioToggle: (muted) => onAudioToggleRef.current?.(muted),
      onOpenCredits: () => onOpenCreditsRef.current?.(),
    });

    const worldScene = new IsoWorldScene();

    const pauseScene = new PauseScene({
      onResume: () => onPauseChangeRef.current?.(false),
      onReturnToMenu: () => {
        onPauseChangeRef.current?.(false);
        onReturnToTitleRef.current?.();
      },
      onOpenCredits: () => onOpenCreditsRef.current?.(),
    });

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: container,
      width: 450,
      height: 800,
      backgroundColor: '#2B201A',
      antialias: true,
      roundPixels: false,
      scale: {
        mode: Phaser.Scale.ENVELOP,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      // Disable global window mouseup/touchend listeners so clicks on React UI overlays
      // (CharacterCreator, Smartphone, Dialogs) never leak into underlying Phaser buttons!
      input: {
        windowEvents: false,
      },
      // TitleScene is registered FIRST as the main menu scene
      scene: [titleScene, worldScene, pauseScene],
    });

    const openCharacterCreator = () => {
      if (game.scene.isActive('PauseScene')) {
        game.scene.stop('PauseScene');
      }
      if (game.scene.isActive('TitleScene')) {
        game.scene.stop('TitleScene');
      }
    };

    const startGameplay = () => {
      if (game.scene.isActive('PauseScene')) {
        game.scene.stop('PauseScene');
      }
      if (game.scene.isActive('TitleScene')) {
        game.scene.stop('TitleScene');
      }
      if (game.scene.isPaused('IsoWorldScene')) {
        game.scene.resume('IsoWorldScene');
      } else if (!game.scene.isActive('IsoWorldScene')) {
        game.scene.start('IsoWorldScene');
      }
      onPauseChangeRef.current?.(false);
    };

    const pauseGame = () => {
      if (!game.scene.isActive('IsoWorldScene') || game.scene.isPaused('IsoWorldScene')) {
        return;
      }
      worldScene.scene.pause('IsoWorldScene');
      if (!game.scene.isActive('PauseScene')) {
        worldScene.scene.launch('PauseScene');
      }
      onPauseChangeRef.current?.(true);
    };

    const resumeGame = () => {
      if (game.scene.isActive('PauseScene')) {
        game.scene.stop('PauseScene');
      }
      if (game.scene.isPaused('IsoWorldScene')) {
        game.scene.resume('IsoWorldScene');
      }
      onPauseChangeRef.current?.(false);
    };

    const returnToTitle = () => {
      if (game.scene.isActive('PauseScene')) {
        game.scene.stop('PauseScene');
      }
      if (game.scene.isActive('IsoWorldScene') || game.scene.isPaused('IsoWorldScene')) {
        game.scene.stop('IsoWorldScene');
      }
      if (!game.scene.isActive('TitleScene')) {
        game.scene.start('TitleScene');
      }
      onPauseChangeRef.current?.(false);
    };

    onReadyRef.current({
      setJoystickVector: (vec) => worldScene.setJoystickVector(vec),
      sitOnFurniture: (uid) => worldScene.sitOnFurniture(uid),
      standUp: () => worldScene.standUp(),
      playSleepAnimation: (onMidpoint, onComplete) =>
        worldScene.playSleepAnimation(onMidpoint, onComplete),
      playStudyAnimation: (onComplete) => worldScene.playStudyAnimation(onComplete),
      openCharacterCreator,
      startGameplay,
      pauseGame,
      resumeGame,
      returnToTitle,
    });

    return () => {
      game.destroy(true);
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full overflow-hidden" />;
}
