import { readBrowserGamepads } from './GamepadController.js';

// Keep the resume control outside Phaser so it works while the scene is paused.
export function attachPauseControls(game) {
    const button = document.getElementById('pause-button');
    const dialog = document.getElementById('pause-dialog');
    const resume = document.getElementById('resume-button');
    let pausedScene = null;
    let pausedAt = 0;
    let pausedPadHeld = true;

    // A key released while the window is unfocused never delivers its
    // keyup, and a cancelled touch never delivers pointerup: without
    // this sweep the direction latches held forever (stuck-left walks).
    // Runs even when the pause itself does not engage (transitions,
    // title, game-over), where blur/hidden previously left keys held.
    function clearHeldInputs(scene) {
        if (!scene) {
            return;
        }
        scene.input?.keyboard?.resetKeys?.();
        for (const pointer of scene.input?.manager?.pointers || []) {
            pointer.reset?.();
        }
        scene.leftPressed = false;
        scene.rightPressed = false;
        scene.jumpRequested = false;
    }

    function pause() {
        const scene = game.scene.getScenes(true)[0];
        if (!scene) {
            return;
        }
        clearHeldInputs(scene);
        if (scene.awaitingStart || scene.gameOver || scene.isTransitioning || pausedScene) {
            return;
        }
        pausedScene = scene;
        pausedAt = performance.now();
        pausedPadHeld = true;
        scene.jumpRequested = false;
        scene.scene.pause();
        game.sound.context?.suspend()?.catch(() => {});
        dialog.showModal();
        resume.focus({ preventScroll: true });
        dialog.scrollTop = 0;
    }

    function unpause() {
        if (!pausedScene || document.hidden) return;
        pausedScene.startTime += performance.now() - pausedAt;
        pausedScene.input.keyboard.resetKeys();
        for (const pointer of pausedScene.input.manager.pointers) pointer.reset();
        pausedScene.jumpRequested = false;
        pausedScene.bufferedJumpAt = 0;
        pausedScene.player2BufferedAt = 0;
        pausedScene.jumpPointerId = null;
        pausedScene.pointerTapTimes.clear();
        for (const name of [
            'leftButton',
            'rightButton',
            'jumpButton',
            'phaserButton',
            'aimUpButton',
            'aimDownButton',
            'weaponButton',
        ]) {
            const control = pausedScene.uiManager?.[name];
            control?.emit?.('pointerupoutside');
            control?.clearTint();
        }
        pausedScene.phaserPointerId = null;
        pausedScene.phaserHeld = false;
        pausedScene.touchAimUpHeld = false;
        pausedScene.touchAimDownHeld = false;
        pausedScene.touchJumpReleased = false;
        // Consume the resume press before gameplay input starts polling again.
        pausedScene.inputController?.pollGamepad({ menu: {} });
        pausedScene.scene.resume();
        pausedScene = null;
        game.sound.context?.resume()?.catch(() => {});
        dialog.close();
        button.blur();
        game.canvas.focus();
    }

    function onKey(event) {
        if (event.code !== 'Escape' && event.code !== 'KeyP') return;
        if (event.repeat) return;
        if (!pausedScene) {
            if (
                event.target?.closest?.('input, textarea, select, [contenteditable="true"], dialog')
            )
                return;
            const scene = game.scene.getScenes(true)[0];
            if (event.code === 'Escape' && scene?.uiManager?.overlays?.leaderboardVisible) return;
        }
        event.preventDefault();
        if (pausedScene) unpause();
        else pause();
    }

    function onGamepadStart() {
        if (pausedScene) unpause();
        else pause();
    }

    function onFocus() {
        // Focus can return after a steal that never fired blur (address
        // bar, OS menu, keyboard waking): sweep again so nothing latches.
        clearHeldInputs(game.scene.getScenes(true)[0]);
    }

    function onVisibility() {
        if (document.hidden) {
            // Hidden without a window blur (mobile tab switch, screen
            // lock): clear held inputs here too, not only via pause().
            clearHeldInputs(game.scene.getScenes(true)[0]);
            pause();
        }
    }

    function onCancel(event) {
        event.preventDefault();
        unpause();
    }

    function syncButton() {
        if (pausedScene) {
            const pads = readBrowserGamepads();
            const held = Array.from(pads).some(
                (pad) =>
                    pad &&
                    pad.connected !== false &&
                    [0, 1, 9, 16].some((index) => pad.buttons?.[index]?.pressed)
            );
            if (held && !pausedPadHeld) unpause();
            pausedPadHeld = held;
        }
        const scene = pausedScene || game.scene.getScenes(true)[0];
        button.hidden =
            !scene ||
            Boolean(pausedScene) ||
            scene.awaitingStart ||
            scene.gameOver ||
            scene.isTransitioning;
    }

    game.events.on('poststep', syncButton);
    button.addEventListener('click', pause);
    resume.addEventListener('click', unpause);
    dialog.addEventListener('cancel', onCancel);
    window.addEventListener('keydown', onKey);
    window.addEventListener('space-chicken-gamepad-start', onGamepadStart);
    window.addEventListener('blur', pause);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    game.events.once('destroy', () => {
        game.events.off('poststep', syncButton);
        button.removeEventListener('click', pause);
        resume.removeEventListener('click', unpause);
        dialog.removeEventListener('cancel', onCancel);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('space-chicken-gamepad-start', onGamepadStart);
        window.removeEventListener('blur', pause);
        window.removeEventListener('focus', onFocus);
        document.removeEventListener('visibilitychange', onVisibility);
        dialog.close();
    });
}
