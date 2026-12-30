import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { IsoWorldScene, type JoystickVector } from '../game/phaser/IsoWorldScene';
import { PauseScene } from '../game/phaser/PauseScene';
import { TitleScene } from '../game/phaser/TitleScene';
import { gameStore } from '../game/state/GameStore';
import { shouldCapDprToOne, shouldForceCanvasRenderer } from '../utils/browserEnv';
import { getEffectiveDpr, SaveManager } from '../utils/SaveManager';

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
  getPlayerPosition: () => { x: number; y: number } | null;
  syncAfterJogging: (
    pos?: { x: number; y: number } | null,
    keepFerry?: boolean,
    outcome?: 'win' | 'lose' | 'tie'
  ) => void;
}

interface Props {
  onBridgeReady: (bridge: PhaserBridge) => void;
  onTitleContinue?: () => void;
  onTitleStartNew?: () => void;
  onAudioToggle?: (muted: boolean) => void;
  onPauseChange?: (paused: boolean) => void;
  onReturnToTitle?: () => void;
  onOpenCredits?: () => void;
  onWorldLoadChange?: (loading: boolean, progress: number) => void;
}

function isWebGLHealthy(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl =
      (testCanvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) as
        | WebGL2RenderingContext
        | null) ||
      (testCanvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) as
        | WebGLRenderingContext
        | null);
    if (!gl || gl.isContextLost()) return false;
    const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
    // Release probe context cleanly on low-RAM mobile WebViews
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return typeof maxTex === 'number' && maxTex >= 2048;
  } catch {
    return false;
  }
}

export function PhaserGameCanvas({
  onBridgeReady,
  onTitleContinue,
  onTitleStartNew,
  onAudioToggle,
  onPauseChange,
  onReturnToTitle,
  onOpenCredits,
  onWorldLoadChange,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  // Force Phaser.CANVAS on iOS (iPhone/iPad/iPod), in-app WebViews (Threads/IG/FB/Line), or unhealthy WebGL
  const [forceCanvas, setForceCanvas] = useState(
    () => shouldForceCanvasRenderer() || !isWebGLHealthy()
  );
  const desiredModeRef = useRef<'title' | 'create' | 'play'>('title');
  const desiredPausedRef = useRef(false);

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
  const onWorldLoadChangeRef = useRef(onWorldLoadChange);
  onWorldLoadChangeRef.current = onWorldLoadChange;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const initialQuality = SaveManager.getGraphicsQuality();
    const lowMemPlatform = shouldCapDprToOne();
    const isLow = initialQuality === 'low' || lowMemPlatform;
    const cappedDpr = getEffectiveDpr(initialQuality);

    const titleScene = new TitleScene({
      onContinue: () => onContinueRef.current?.(),
      onStartNew: () => onStartNewRef.current?.(),
      onAudioToggle: (muted) => onAudioToggleRef.current?.(muted),
      onOpenCredits: () => onOpenCreditsRef.current?.(),
    });

    const worldScene = new IsoWorldScene({
      onLoadProgress: (progress) => {
        if (desiredModeRef.current === 'play') {
          onWorldLoadChangeRef.current?.(progress < 1, progress);
        }
      },
      onSceneReady: () => {
        onWorldLoadChangeRef.current?.(false, 1);
      },
    });

    const pauseScene = new PauseScene({
      onResume: () => onPauseChangeRef.current?.(false),
      onReturnToMenu: () => {
        onPauseChangeRef.current?.(false);
        onReturnToTitleRef.current?.();
      },
      onOpenCredits: () => onOpenCreditsRef.current?.(),
    });

    const initW = Math.max(320, Math.round(container.clientWidth || 450));
    const initH = Math.max(320, Math.round(container.clientHeight || 800));

    const game = new Phaser.Game({
      type: forceCanvas ? Phaser.CANVAS : Phaser.AUTO,
      parent: container,
      width: initW,
      height: initH,
      backgroundColor: '#2B201A',
      render: {
        antialias: !isLow,
        antialiasGL: !isLow,
        roundPixels: isLow,
        powerPreference: isLow ? 'low-power' : 'default',
        failIfMajorPerformanceCaveat: false,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      // Disable global window mouseup/touchend listeners so clicks on React UI overlays
      // (CharacterCreator, Smartphone, Dialogs) never leak into underlying Phaser buttons!
      input: {
        windowEvents: false,
      },
      // TitleScene is registered FIRST as the main menu scene
      scene: [titleScene, worldScene, pauseScene],
    });
    container.dataset.effectiveDpr = String(cappedDpr);

    // Sync Phaser canvas smoothly whenever viewport rotates or resizes (Portrait <-> Landscape).
    // IMPORTANT: In Phaser.Scale.RESIZE mode, calling `game.scale.resize(w, h)` does NOT update
    // `parentSize` before `updateScale()` runs, which immediately reverts `canvas.width` back to
    // the stale portrait width and then updates `parentSize` afterward so Phaser's step loop never
    // retries. `setParentSize(w, h)` updates `parentSize` first and refreshes cleanly.
    let resizeRaf: number | null = null;
    const syncScaleToContainer = () => {
      if (resizeRaf !== null) window.cancelAnimationFrame(resizeRaf);
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = null;
        if (!container || !game.scale || !game.isBooted) return;
        const nextW = Math.max(320, Math.round(container.clientWidth));
        const nextH = Math.max(320, Math.round(container.clientHeight));
        const canvas = game.canvas;
        const scaleOutOfSync =
          Math.abs(game.scale.width - nextW) > 1 ||
          Math.abs(game.scale.height - nextH) > 1 ||
          Math.abs(game.scale.parentSize.width - nextW) > 1 ||
          Math.abs(game.scale.parentSize.height - nextH) > 1 ||
          Boolean(canvas && (Math.abs(canvas.width - nextW) > 1 || Math.abs(canvas.height - nextH) > 1));
        if (scaleOutOfSync) {
          if (canvas) {
            canvas.style.width = '';
            canvas.style.height = '';
          }
          game.scale.setParentSize(nextW, nextH);
        }
      });
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncScaleToContainer) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', syncScaleToContainer);
    window.addEventListener('orientationchange', syncScaleToContainer);
    game.events.once(Phaser.Core.Events.READY, syncScaleToContainer);

    const isSceneStartingOrLoading = (key: string) => {
      const sc = game.scene.getScene(key);
      const status = sc?.sys?.settings?.status;
      return (
        status === Phaser.Scenes.START ||
        status === Phaser.Scenes.LOADING ||
        status === Phaser.Scenes.CREATING
      );
    };

    const stopSceneSafely = (key: string) => {
      if (
        game.scene.isActive(key) ||
        game.scene.isPaused(key) ||
        game.scene.isSleeping(key) ||
        isSceneStartingOrLoading(key)
      ) {
        game.scene.stop(key);
      }
    };

    const runWhenBooted = (fn: () => void) => {
      if (game.isBooted) {
        fn();
      } else {
        game.events.once(Phaser.Core.Events.READY, fn);
      }
    };

    const openCharacterCreator = () => {
      desiredModeRef.current = 'create';
      desiredPausedRef.current = false;
      onWorldLoadChangeRef.current?.(false, 0);
      runWhenBooted(() => {
        stopSceneSafely('PauseScene');
        stopSceneSafely('TitleScene');
      });
    };

    const startGameplay = () => {
      desiredModeRef.current = 'play';
      desiredPausedRef.current = false;
      runWhenBooted(() => {
        stopSceneSafely('PauseScene');
        stopSceneSafely('TitleScene');
        if (game.scene.isPaused('IsoWorldScene')) {
          game.scene.resume('IsoWorldScene');
          onWorldLoadChangeRef.current?.(false, 1);
        } else if (game.scene.isActive('IsoWorldScene')) {
          onWorldLoadChangeRef.current?.(false, 1);
        } else if (!isSceneStartingOrLoading('IsoWorldScene')) {
          onWorldLoadChangeRef.current?.(true, 0.05);
          game.scene.start('IsoWorldScene');
        }
        onPauseChangeRef.current?.(false);
      });
    };

    const pauseGame = () => {
      desiredPausedRef.current = true;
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
      desiredPausedRef.current = false;
      stopSceneSafely('PauseScene');
      if (game.scene.isPaused('IsoWorldScene')) {
        game.scene.resume('IsoWorldScene');
      }
      onPauseChangeRef.current?.(false);
    };

    const returnToTitle = () => {
      desiredModeRef.current = 'title';
      desiredPausedRef.current = false;
      onWorldLoadChangeRef.current?.(false, 0);
      runWhenBooted(() => {
        stopSceneSafely('PauseScene');
        stopSceneSafely('IsoWorldScene');
        if (!game.scene.isActive('TitleScene') && !isSceneStartingOrLoading('TitleScene')) {
          game.scene.start('TitleScene');
        }
        onPauseChangeRef.current?.(false);
      });
    };

    // Recover automatically if WebGL context is dropped (e.g., mobile GPU pressure or WebView backgrounding)
    let contextLostTimer: number | null = null;
    const handleContextLost = (ev: Event) => {
      ev.preventDefault();
      // Immediately persist latest progress so a subsequent fallback or reload never loses data
      if (gameStore.state.started) {
        SaveManager.saveGame(gameStore.state);
      }
      if (forceCanvas || contextLostTimer !== null) return;
      console.warn('WebGL context lost — menyimpan progres & beralih ke Phaser Canvas 2D...');
      contextLostTimer = window.setTimeout(() => {
        contextLostTimer = null;
        setForceCanvas(true);
      }, 600);
    };
    const handleContextRestored = () => {
      if (contextLostTimer !== null) {
        window.clearTimeout(contextLostTimer);
        contextLostTimer = null;
      }
    };

    const attachCanvasListeners = () => {
      const canvas = game.canvas;
      if (!canvas) return;
      canvas.addEventListener('webglcontextlost', handleContextLost, false);
      canvas.addEventListener('webglcontextrestored', handleContextRestored, false);
    };
    if (game.canvas) {
      attachCanvasListeners();
    } else {
      game.events.once(Phaser.Core.Events.READY, attachCanvasListeners);
    }

    const unsubGraphics = SaveManager.subscribeGraphicsQuality((quality) => {
      const low = quality === 'low';
      container.dataset.effectiveDpr = String(getEffectiveDpr(quality));
      game.scene.scenes.forEach((sc) => {
        if (sc.cameras?.main) {
          sc.cameras.main.roundPixels = low;
        }
      });
    });

    // If remounted after a WebGL->Canvas fallback mid-session, restore the active mode seamlessly
    if (desiredModeRef.current === 'play') {
      startGameplay();
    } else if (desiredModeRef.current === 'create') {
      openCharacterCreator();
    }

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
      getPlayerPosition: () => worldScene.getPlayerPosition(),
      syncAfterJogging: (pos, keepFerry, outcome) =>
        worldScene.syncAfterJogging(pos, keepFerry, outcome),
    });

    return () => {
      unsubGraphics();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', syncScaleToContainer);
      window.removeEventListener('orientationchange', syncScaleToContainer);
      if (resizeRaf !== null) {
        window.cancelAnimationFrame(resizeRaf);
        resizeRaf = null;
      }
      game.events.off(Phaser.Core.Events.READY, syncScaleToContainer);
      game.events.off(Phaser.Core.Events.READY, attachCanvasListeners);
      if (contextLostTimer !== null) {
        window.clearTimeout(contextLostTimer);
        contextLostTimer = null;
      }
      const canvasRef = game.canvas;
      if (canvasRef) {
        canvasRef.removeEventListener('webglcontextlost', handleContextLost, false);
        canvasRef.removeEventListener('webglcontextrestored', handleContextRestored, false);
      }
      game.destroy(true);
      // Prompt iOS WebKit to immediately reclaim main canvas backing-store RAM on unmount/fallback
      if (canvasRef) {
        try {
          canvasRef.width = 0;
          canvasRef.height = 0;
        } catch {
          // ignore detached canvas errors
        }
      }
    };
  }, [forceCanvas]);

  return <div ref={mountRef} className="w-full h-full overflow-hidden touch-none overscroll-none" />;
}

