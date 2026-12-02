const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '..');

function importModule(fileName) {
    return import(pathToFileURL(path.join(projectRoot, fileName)).href);
}

test('platebearer blocks a chest shot and opens overhead and the feet', async () => {
    const { plateBlocksBolt } = await importModule('GameUtils.js');
    const alien = { plateShield: true, flipX: true, x: 200, y: 400, defeated: false };
    assert.equal(plateBlocksBolt({ x: 180, y: 400, vx: 400 }, alien), true);
    assert.equal(plateBlocksBolt({ x: 180, y: 380, vx: 400 }, alien), false);
    assert.equal(plateBlocksBolt({ x: 180, y: 416, vx: 400 }, alien), false);
    assert.equal(plateBlocksBolt({ x: 230, y: 400, vx: -400 }, alien), false);
    assert.equal(plateBlocksBolt({ x: 180, y: 400, vx: 0, vy: 200 }, alien), false);
    assert.equal(plateBlocksBolt({ x: 180, y: 400, vx: 400 }, { x: 200, y: 400 }), false);
});

test('hard mode quickens the new colony toys without touching level data', async () => {
    const { applyHardModeConfig } = await importModule('GameUtils.js');
    const { GAME_CONSTANTS } = await importModule('Constants.js');
    const mults = GAME_CONSTANTS.HARD_MODE;
    const lobber = { type: 'lobber', interval: 2200, x: 1 };
    const tunedLobber = applyHardModeConfig(lobber, mults);
    assert.equal(tunedLobber.interval, Math.round(2200 * mults.INTERVAL_MULT));
    assert.equal(lobber.interval, 2200);
    const cart = { type: 'railcart', interval: 1300, patrol: { x: 4160, duration: 2400 } };
    const tunedCart = applyHardModeConfig(cart, mults);
    assert.equal(tunedCart.interval, Math.round(1300 * mults.INTERVAL_MULT));
    assert.equal(tunedCart.patrol.duration, Math.round(2400 * mults.PATROL_MULT));
    assert.equal(cart.patrol.duration, 2400);
    const tick = { type: 'hangtick', sitMs: 1100 };
    assert.equal(applyHardModeConfig(tick, mults).sitMs, Math.round(1100 * mults.INTERVAL_MULT));
});

test('colony drop places the four new toys on the opening run', async () => {
    const { LEVEL_CONTENT } = await importModule('levels/index.js');
    const { spawners } = await importModule('enemies/index.js');
    const types = LEVEL_CONTENT[8].dynamic.map((hazard) => hazard.type);
    assert.ok(types.includes('lobber'));
    assert.ok(types.includes('hangtick'));
    assert.ok(types.includes('railcart'));
    assert.ok(
        LEVEL_CONTENT[8].dynamic.some(
            (hazard) => hazard.key === 'platebearer' && hazard.plateShield === true
        )
    );
    assert.equal(typeof spawners.lobber, 'function');
    assert.equal(typeof spawners.hangtick, 'function');
    assert.equal(typeof spawners.railcart, 'function');
});
