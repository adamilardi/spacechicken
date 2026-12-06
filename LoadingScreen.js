// Loading overlay helpers. The overlay itself is static markup in index.html so
// it paints before any script runs; these helpers drive it during preload and
// remove it once the game is ready. Every helper no-ops outside a browser or
// when the overlay is absent, so the scene, bots, and Node tests can call them
// unconditionally. An optional document override keeps the helpers testable.
export const LOADING_SCREEN_ID = 'loading-screen';
export const LOADING_BAR_ID = 'loading-bar-fill';
export const LOADING_STATUS_ID = 'loading-status';

function resolveDocument(doc) {
    if (doc) {
        return doc;
    }
    if (typeof document === 'undefined') {
        return null;
    }
    return document;
}

export function getLoadingScreen(doc) {
    const root = resolveDocument(doc);
    if (!root || typeof root.getElementById !== 'function') {
        return null;
    }
    return root.getElementById(LOADING_SCREEN_ID);
}

export function updateLoadingProgress(fraction, label = 'Loading', doc) {
    const root = resolveDocument(doc);
    if (!root || typeof root.getElementById !== 'function') {
        return;
    }
    const clamped = Math.min(1, Math.max(0, Number(fraction) || 0));
    const percent = Math.round(clamped * 100);
    const fill = root.getElementById(LOADING_BAR_ID);
    if (fill && fill.style) {
        fill.style.width = `${percent}%`;
    }
    const status = root.getElementById(LOADING_STATUS_ID);
    if (status) {
        status.textContent = `${label} ${percent}%`;
    }
}

export function hideLoadingScreen(doc) {
    const screen = getLoadingScreen(doc);
    if (!screen) {
        return;
    }
    if (typeof screen.remove === 'function') {
        screen.remove();
        return;
    }
    if (screen.parentNode && typeof screen.parentNode.removeChild === 'function') {
        screen.parentNode.removeChild(screen);
    }
}
