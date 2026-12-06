const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '..');

function importModule(fileName) {
    return import(pathToFileURL(path.join(projectRoot, fileName)).href);
}

function stubDocument() {
    const elements = {
        'loading-screen': {
            removed: false,
            remove() {
                this.removed = true;
            },
        },
        'loading-bar-fill': { style: {} },
        'loading-status': { textContent: '' },
    };
    return {
        elements,
        getElementById(id) {
            return elements[id] || null;
        },
    };
}

test('loading progress drives the bar and status text', async () => {
    const { updateLoadingProgress } = await importModule('LoadingScreen.js');
    const doc = stubDocument();
    updateLoadingProgress(0.42, 'Loading art', doc);
    assert.equal(doc.elements['loading-bar-fill'].style.width, '42%');
    assert.equal(doc.elements['loading-status'].textContent, 'Loading art 42%');
});

test('loading progress clamps out-of-range fractions', async () => {
    const { updateLoadingProgress } = await importModule('LoadingScreen.js');
    const doc = stubDocument();
    updateLoadingProgress(-1, 'Loading art', doc);
    assert.equal(doc.elements['loading-bar-fill'].style.width, '0%');
    assert.equal(doc.elements['loading-status'].textContent, 'Loading art 0%');
    updateLoadingProgress(2, 'Loading art', doc);
    assert.equal(doc.elements['loading-bar-fill'].style.width, '100%');
    assert.equal(doc.elements['loading-status'].textContent, 'Loading art 100%');
});

test('hiding the loading screen removes the overlay', async () => {
    const { hideLoadingScreen, getLoadingScreen } = await importModule('LoadingScreen.js');
    const doc = stubDocument();
    assert.ok(getLoadingScreen(doc));
    hideLoadingScreen(doc);
    assert.equal(doc.elements['loading-screen'].removed, true);
});

test('hiding the loading screen falls back to removeChild', async () => {
    const { hideLoadingScreen } = await importModule('LoadingScreen.js');
    let removedChild = null;
    const screen = {
        parentNode: {
            removeChild(child) {
                removedChild = child;
            },
        },
    };
    hideLoadingScreen({ getElementById: () => screen });
    assert.equal(removedChild, screen);
});

test('loading helpers no-op without a document or overlay', async () => {
    const { hideLoadingScreen, updateLoadingProgress, getLoadingScreen } =
        await importModule('LoadingScreen.js');
    assert.equal(getLoadingScreen(), null);
    assert.equal(getLoadingScreen({}), null);
    updateLoadingProgress(0.5, 'Loading art');
    updateLoadingProgress(0.5, 'Loading art', { getElementById: () => null });
    hideLoadingScreen();
    hideLoadingScreen({ getElementById: () => null });
});
