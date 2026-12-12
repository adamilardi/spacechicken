const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '..');

global.Phaser = {
    Scene: class {},
    Math: {
        Clamp(value, min, max) {
            return Math.min(max, Math.max(min, value));
        },
    },
    Input: {
        Keyboard: {
            KeyCodes: { M: 77, SPACE: 32, L: 76, C: 67 },
            JustDown: () => false,
            JustUp: () => false,
        },
    },
};

function importModule(fileName) {
    return import(pathToFileURL(path.join(projectRoot, fileName)).href);
}

function fakeChicken(overrides = {}) {
    return {
        active: true,
        flipX: false,
        x: 100,
        y: 100,
        hearts: 3,
        invulnUntil: 0,
        aim: { x: 1, y: 0 },
        aimLock: false,
        lockedAim: null,
        vy: 0,
        alpha: 1,
        phaserSprite: {
            tint: null,
            cleared: 0,
            setTint(tint) {
                this.tint = tint;
            },
            clearTint() {
                this.tint = null;
                this.cleared += 1;
            },
        },
        body: {
            allowGravity: true,
            velocity: { x: 0, y: 0 },
            blocked: { down: true },
            touching: {},
        },
        setVelocityY(v) {
            this.vy = v;
        },
        setAlpha(a) {
            this.alpha = a;
        },
        ...overrides,
    };
}

async function fakeScene(difficulty = 'chill') {
    const { SpaceChicken } = await importModule('SpaceChicken.js');
    const scene = new SpaceChicken();
    scene.difficulty = difficulty;
    scene.awaitingStart = false;
    scene.isTransitioning = false;
    scene.gameOver = false;
    scene.audioManager = {
        hits: 0,
        playHazardHitSound() {
            this.hits += 1;
        },
    };
    scene.uiManager = {
        heartsCalls: 0,
        updateHeartsLabel() {
            this.heartsCalls += 1;
        },
    };
    scene.analyticsManager = { trackDeath() {} };
    scene.inputController = { pulsePads() {} };
    scene.restartLevel = () => {
        scene.restarted = (scene.restarted || 0) + 1;
    };
    scene.effectsManager = { emitJumpPuff() {} };
    return scene;
}

test('jump assists meet the genre-standard windows', async () => {
    const { GAME_CONSTANTS } = await importModule('Constants.js');
    assert.ok(GAME_CONSTANTS.COYOTE_MS >= 100, `coyote ${GAME_CONSTANTS.COYOTE_MS}ms`);
    assert.ok(GAME_CONSTANTS.JUMP_BUFFER_MS >= 100, `buffer ${GAME_CONSTANTS.JUMP_BUFFER_MS}ms`);
});

test('difficulty cycle runs normal -> chill -> hard -> normal', async () => {
    const { normalizeDifficulty, nextDifficulty } = await importModule('GameUtils.js');
    assert.equal(normalizeDifficulty('chill'), 'chill');
    assert.equal(normalizeDifficulty('bogus'), 'normal');
    assert.equal(nextDifficulty('normal'), 'chill');
    assert.equal(nextDifficulty('chill'), 'hard');
    assert.equal(nextDifficulty('hard'), 'normal');
});

test('hurtOutcome spends hearts in chill and respects i-frames', async () => {
    const { hurtOutcome } = await importModule('GameUtils.js');
    const chicken = { hearts: 3, invulnUntil: 0 };
    assert.equal(hurtOutcome(chicken, 1000, { chill: true, invulnMs: 1200 }), 'hurt');
    assert.equal(chicken.hearts, 2);
    assert.equal(chicken.invulnUntil, 2200);
    assert.equal(hurtOutcome(chicken, 1500, { chill: true }), 'invulnerable');
    assert.equal(chicken.hearts, 2);
    assert.equal(hurtOutcome(chicken, 2300, { chill: true }), 'hurt');
    assert.equal(chicken.hearts, 1);
    assert.equal(hurtOutcome(chicken, 3600, { chill: true }), 'dead');
    const classic = { hearts: 3, invulnUntil: 0 };
    assert.equal(hurtOutcome(classic, 0, { chill: false }), 'dead');
});

test('startDash sets direction, i-frames, and cooldown', async () => {
    const { startDash, dashActive } = await importModule('GameUtils.js');
    const chicken = { invulnUntil: 0, dashCooldownUntil: 0 };
    assert.equal(startDash(chicken, 1000, -1, { dashMs: 150, cooldownMs: 650 }), true);
    assert.equal(chicken.dashDir, -1);
    assert.equal(chicken.dashUntil, 1150);
    assert.equal(chicken.dashCooldownUntil, 1800);
    assert.equal(chicken.invulnUntil, 1150);
    assert.equal(dashActive(chicken, 1100), true);
    assert.equal(dashActive(chicken, 1200), false);
    assert.equal(startDash(chicken, 1200, 1), false, 'cooldown blocks a second dash');
    assert.equal(startDash(chicken, 1900, 1), true, 'dash returns after cooldown');
});

test('aimWhileLocked returns a copy of the captured aim', async () => {
    const { aimWhileLocked } = await importModule('GameUtils.js');
    const live = { x: 1, y: 0 };
    const chicken = { aimLock: true, lockedAim: { x: 0, y: -1 } };
    const locked = aimWhileLocked(chicken, live);
    assert.deepEqual(locked, { x: 0, y: -1 });
    locked.x = 9;
    assert.equal(chicken.lockedAim.x, 0, 'stored aim is not mutated through the copy');
    assert.equal(aimWhileLocked({ aimLock: false }, live), live);
});

test('scene tryDash follows facing and cooldown', async () => {
    const scene = await fakeScene('normal');
    const chicken = fakeChicken({ flipX: true });
    let now = 5000;
    scene.getGameTime = () => now;
    assert.equal(scene.tryDash(chicken), true);
    assert.equal(chicken.dashDir, -1);
    assert.equal(scene.tryDash(chicken), false, 'immediate second dash refused');
    now = 100000;
    assert.equal(scene.tryDash(chicken), true);
});

test('scene toggleAimLock captures aim and tints the gun until unlocked', async () => {
    const scene = await fakeScene('normal');
    const chicken = fakeChicken({ aim: { x: 0, y: -1 } });
    assert.equal(scene.toggleAimLock(chicken), true);
    assert.deepEqual(chicken.lockedAim, { x: 0, y: -1 });
    assert.equal(chicken.phaserSprite.tint, 0x7af6ff);
    assert.equal(scene.toggleAimLock(chicken), false);
    assert.equal(chicken.aimLock, false);
    assert.equal(chicken.lockedAim, null);
    assert.equal(chicken.phaserSprite.tint, null);
});

test('combat aim sync honors the aim lock over live input', async () => {
    const { CombatSystem } = await importModule('CombatSystem.js');
    const combat = new CombatSystem({ levelConfig: { phaser: true } });
    const chicken = fakeChicken({ aimLock: true, lockedAim: { x: 0, y: -1 } });
    combat.syncChickenAim(chicken, { up: false, down: true });
    assert.deepEqual(chicken.aim, { x: 0, y: -1 });
    chicken.aimLock = false;
    chicken.body.blocked.down = false;
    chicken.body.velocity.y = 50;
    combat.syncChickenAim(chicken, { up: false, down: true });
    assert.equal(chicken.aim.y, 1, 'unlocked airborne aim follows the down input');
});

test('chill mode: hits spend hearts with knockback, never restart until spent', async () => {
    const scene = await fakeScene('chill');
    const chicken = fakeChicken();
    scene.player = chicken;
    let now = 1000;
    scene.getGameTime = () => now;
    scene.failFromHazard('hazard', chicken);
    assert.equal(chicken.hearts, 2);
    assert.equal(scene.restarted || 0, 0, 'no restart while hearts remain');
    assert.equal(chicken.vy, -260, 'hurt knockback hops the chicken');
    assert.equal(scene.uiManager.heartsCalls, 1);
    scene.failFromHazard('hazard', chicken);
    assert.equal(chicken.hearts, 2, 'i-frames absorb the follow-up hit');
    now = 2300;
    scene.failFromHazard('hazard', chicken);
    assert.equal(chicken.hearts, 1);
    now = 3600;
    scene.failFromHazard('hazard', chicken);
    assert.equal(scene.restarted, 1, 'last heart spent runs the death flow');
});

test('dash i-frames absorb a hit in classic mode, but falls always kill', async () => {
    const scene = await fakeScene('normal');
    const chicken = fakeChicken();
    scene.player = chicken;
    const now = 1000;
    scene.getGameTime = () => now;
    chicken.hearts = 1;
    assert.equal(scene.tryDash(chicken), true);
    scene.failFromHazard('hazard', chicken);
    assert.equal(scene.restarted || 0, 0, 'dashing through a hazard survives');
    scene.failFromHazard('fall', chicken);
    assert.equal(scene.restarted, 1, 'pit fall bypasses i-frames');
});

test('resetPlayerVitals deals three hearts in chill, one otherwise', async () => {
    const chill = await fakeScene('chill');
    const a = fakeChicken();
    chill.resetPlayerVitals(a);
    assert.equal(a.hearts, 3);
    const classic = await fakeScene('normal');
    const b = fakeChicken();
    classic.resetPlayerVitals(b);
    assert.equal(b.hearts, 1);
    assert.equal(b.aimLock, false);
});

function fakeSpawnerSprite(x, y, key) {
    return {
        x,
        y,
        key,
        width: 48,
        height: 48,
        displayWidth: 48,
        displayHeight: 48,
        scaleX: 1,
        scaleY: 1,
        tints: [],
        body: { allowGravity: true, setSize() {} },
        setImmovable() {},
        setDepth() {},
        setScale() {},
        setFlipX() {},
        setTint(tint) {
            this.tints.push(tint);
            return this;
        },
        clearTint() {},
    };
}

function fakeSpawnerBuilder() {
    return {
        tweens: { add() {} },
        time: {
            delayedCall() {
                return { remove() {} };
            },
        },
        dynamicHazardEvents: [],
        add: { image: () => null },
        tagTestEntity() {},
        scene: { player: { x: 0, y: 0 } },
    };
}

test('every bonkable spawner wears the pink bonk tint', async () => {
    const { BONK_TINT } = await importModule('enemies/bonk.js');
    const group = {
        created: [],
        create(x, y, key) {
            const sprite = fakeSpawnerSprite(x, y, key);
            this.created.push(sprite);
            return sprite;
        },
    };
    for (const file of ['enemies/bonk.js', 'enemies/shrike.js', 'enemies/bear-raider.js']) {
        const { spawn } = await importModule(file);
        group.created = [];
        spawn(fakeSpawnerBuilder(), group, { x: 100, y: 100 });
        assert.ok(
            group.created[0].tints.includes(BONK_TINT),
            `${file} tints its bonkable pink at spawn`
        );
    }
});

test('input controller state carries dash and lock edges', async () => {
    const { InputController } = await importModule('InputController.js');
    const scene = {
        coopMode: null,
        space: {},
        jumpKeyK: {},
        dashKey: {},
        lockKey: {},
        cursors: { up: {}, down: {}, left: {}, right: {} },
        wasd: { W: {}, A: {}, S: {}, D: {} },
        player2Keys: { jump: {}, left: {}, right: {} },
        jumpPointerId: null,
        pointerTapTimes: new Map(),
        input: { pointers: [], keyboard: { on() {} } },
        getViewportWidth: () => 800,
    };
    const controller = new InputController(scene);
    for (const field of [
        'dashJustPressed',
        'lockJustPressed',
        'p2DashJustPressed',
        'p2LockJustPressed',
    ]) {
        assert.equal(controller.state[field], false, `${field} defaults false`);
    }
});
