const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '..');

function importModule(fileName) {
    return import(pathToFileURL(path.join(projectRoot, fileName)).href);
}

test('every gun has its own cooldown, bolt speed, and range identity', async () => {
    const { WEAPON_DEFS } = await importModule('GameUtils.js');
    const ids = Object.keys(WEAPON_DEFS);
    assert.ok(ids.length >= 9);
    for (const id of ids) {
        const def = WEAPON_DEFS[id];
        assert.ok(def.cooldownMs > 0, `${id} cooldown`);
        assert.ok(def.boltSpeed > 0, `${id} bolt speed`);
        assert.ok(def.range > 0, `${id} range`);
    }
    // Tempest is the hose, scatter is the slow hammer, piercer is the lance.
    assert.ok(WEAPON_DEFS.tempest.cooldownMs < WEAPON_DEFS.phaser.cooldownMs);
    assert.ok(WEAPON_DEFS.scatter.cooldownMs > WEAPON_DEFS.phaser.cooldownMs);
    assert.ok(WEAPON_DEFS.piercer.boltSpeed > WEAPON_DEFS.phaser.boltSpeed);
    assert.ok(WEAPON_DEFS.nova.splash > 0, 'nova explodes');
    assert.ok(WEAPON_DEFS.halo.homing > 0, 'halo steers onto targets');
    // The starter phaser no longer outranges the whole fight from safety.
    assert.ok(WEAPON_DEFS.phaser.range < 820);
});

test('seeded rng streams are deterministic per seed and stay in range', async () => {
    const { createSeededRng } = await importModule('GameUtils.js');
    const a = createSeededRng(42);
    const b = createSeededRng(42);
    const c = createSeededRng('42');
    const seqA = Array.from({ length: 8 }, () => a());
    const seqB = Array.from({ length: 8 }, () => b());
    assert.deepEqual(seqA, seqB, 'same numeric seed, same stream');
    const seqC = Array.from({ length: 8 }, () => c());
    assert.notDeepEqual(seqC, seqA, 'string seed hashes to its own stream');
    assert.ok(seqA.every((v) => v >= 0 && v < 1));
    const other = createSeededRng(43);
    assert.notEqual(other(), seqA[0]);
});

test('homing steer turns toward the target, capped, at constant speed', async () => {
    const { steerHomingBolt } = await importModule('GameUtils.js');
    // Bolt at (100,0) flies +x at 400; target sits up-left at (0,-100).
    // A small cap turns it a little toward the target.
    const steered = steerHomingBolt(400, 0, 100, 0, 0, -100, 0.05);
    assert.ok(steered.y < 0, 'turns up toward the target');
    assert.ok(Math.abs(steered.x) < 400);
    const speed = Math.hypot(steered.x, steered.y);
    assert.ok(Math.abs(speed - 400) < 0.01, 'speed preserved');
    // A huge cap aims straight at a target up-right of the bolt.
    const locked = steerHomingBolt(400, 0, 0, 0, 100, -100, Math.PI);
    assert.ok(locked.x > 0 && locked.y < 0);
    assert.ok(Math.abs(Math.abs(locked.x) - Math.abs(locked.y)) < 0.01);
    // Zero velocity passes through untouched.
    assert.deepEqual(steerHomingBolt(0, 0, 0, -100, 100, 0, 0.1), { x: 0, y: 0 });
});

test('pod chaining climbs one rung past the current temp gun or keeps the pod gun', async () => {
    const { chainedPodGun } = await importModule('GameUtils.js');
    assert.equal(chainedPodGun('scatter', 'nova'), 'nova');
    assert.equal(chainedPodGun('scatter', 'phaser'), 'piercer');
    assert.equal(chainedPodGun('halo', 'phaser'), 'halo');
    assert.equal(chainedPodGun('phaser', 'phaser'), 'scatter');
    assert.equal(chainedPodGun('bogus', 'nova'), 'nova');
});

test('kill streak climbs inside the window, resets after it, banners at milestones', async () => {
    const { BoarderDirector } = await importModule('BoarderDirector.js');
    let now = 1000;
    const banners = [];
    const scene = {
        getGameTime: () => now,
        boardersGroup: { getChildren: () => [] },
        bossesGroup: null,
        audioManager: { playBoarderPop: () => {} },
        effectsManager: { emitKillBurst: () => {}, emitJumpPuff: () => {} },
        uiManager: { showLevelBanner: (...args) => banners.push(args) },
        releaseCrownShieldIfCleared: () => {},
        tweens: null,
    };
    const director = new BoarderDirector(scene);
    const alien = () => ({ active: true, defeated: false, body: { enable: true } });
    for (let i = 0; i < 5; i++) {
        director.defeatBoarder(alien());
    }
    assert.equal(scene.killStreak, 5);
    assert.equal(banners.length, 1);
    assert.match(banners[0][0], /RAMPAGE/);
    // A kill after the window restarts the streak instead of extending it.
    now += 10000;
    director.defeatBoarder(alien());
    assert.equal(scene.killStreak, 1);
    // A boarder that falls out of the world never feeds the streak.
    director.defeatBoarder(alien(), 'fall');
    assert.equal(scene.killStreak, 1);
});

function fakeAlien() {
    const alien = {
        active: true,
        defeated: false,
        x: 0,
        y: 0,
        flipX: false,
        setDepth() {},
        setBounce() {},
        setCollideWorldBounds() {},
        setVelocity() {},
        setVelocityX() {},
        setVelocityY() {},
        setFlipX(value) {
            alien.flipX = value;
        },
        setActive(value) {
            alien.active = value;
        },
        setVisible() {},
        clearTint() {},
        body: { enable: true, allowGravity: false, setSize() {} },
    };
    return alien;
}

function makeStreamerScene({ bossAlive = false } = {}) {
    const spawned = [];
    const group = {
        create(x, y) {
            const alien = fakeAlien();
            alien.x = x;
            alien.y = y;
            spawned.push(alien);
            return alien;
        },
        getChildren: () => spawned,
    };
    let now = 1000;
    const scene = {
        getGameTime: () => now,
        levelConfig: {
            streamers: { key: 'skitterling', intervalMs: 4000, maxAlive: 2, aheadPx: 720 },
            crown: { x: 11700, y: 400 },
        },
        crown: { x: 11700, y: 400 },
        player: { active: true, x: 1000, y: 600, body: { bottom: 616, enable: true } },
        boardersGroup: group,
        bossesGroup: {
            getChildren: () => (bossAlive ? [{ active: true, bossDefeated: false }] : []),
        },
        platforms: {
            getChildren: () => [
                { body: { left: 0, right: 4000, top: 616, bottom: 640 } },
                { body: { left: 4000, right: 8000, top: 586, bottom: 610 } },
            ],
        },
        worldBuilder: { tagTestEntity() {} },
        awaitingStart: false,
        gameOver: false,
        isTransitioning: false,
        boardersDisarmed: false,
    };
    return {
        scene,
        spawned,
        group,
        setNow(value) {
            now = value;
        },
    };
}

test('streamers drop in ahead of the runner on the same tier, capped live', async () => {
    const { BoarderDirector } = await importModule('BoarderDirector.js');
    const { scene, spawned, setNow } = makeStreamerScene();
    const director = new BoarderDirector(scene);
    director.updateStreamers();
    assert.equal(spawned.length, 0, 'first runner waits one interval');
    setNow(1000 + 4000);
    director.updateStreamers();
    assert.equal(spawned.length, 1);
    assert.ok(spawned[0].x > scene.player.x + 600, 'spawns ahead of the player');
    assert.ok(spawned[0].streamer === true);
    assert.equal(spawned[0].aggro, true, 'runs at the player at once');
    // Cap: even with the timer long overdue, no more than maxAlive live.
    setNow(1000 + 4000 * 10);
    director.updateStreamers();
    director.updateStreamers();
    assert.equal(spawned.filter((a) => a.streamer && !a.defeated).length, 2);
});

test('streamers hold during a boss fight and inside the finale sanctum', async () => {
    const { BoarderDirector } = await importModule('BoarderDirector.js');
    const boss = makeStreamerScene({ bossAlive: true });
    const bossDirector = new BoarderDirector(boss.scene);
    bossDirector.updateStreamers();
    boss.setNow(1000 + 4000 * 3);
    bossDirector.updateStreamers();
    assert.equal(boss.spawned.length, 0, 'no streamers during the boss');

    const late = makeStreamerScene();
    const lateDirector = new BoarderDirector(late.scene);
    lateDirector.updateStreamers();
    late.scene.player.x = 11700 - 500;
    late.setNow(1000 + 4000 * 3);
    lateDirector.updateStreamers();
    assert.equal(late.spawned.length, 0, 'finale sanctum stays quiet');
});

test('death reset clears live streamers and the kill streak', async () => {
    const { BoarderDirector } = await importModule('BoarderDirector.js');
    const { scene, spawned, setNow } = makeStreamerScene();
    const director = new BoarderDirector(scene);
    director.updateStreamers();
    setNow(1000 + 4000);
    director.updateStreamers();
    assert.equal(spawned.length, 1);
    scene.killStreak = 7;
    director.resetBoarders();
    assert.equal(spawned[0].defeated, true, 'streamer does not respawn behind the checkpoint');
    assert.equal(scene.killStreak, 0);
});

test('contra levels ship the overdrive pace: run speed, streamers, shootable drones', async () => {
    const { LevelConfig } = await import('../LevelConfig.js');
    for (let id = 8; id <= 16; id++) {
        const config = new LevelConfig(id);
        assert.ok(config.runSpeed > 160, `level ${id} runs faster than the platformer`);
        assert.ok(config.streamers, `level ${id} has streamers`);
        assert.ok(config.streamers.intervalMs >= 3000, `level ${id} streamer pace`);
        assert.ok(config.streamers.maxAlive >= 2, `level ${id} streamer cap`);
        const shootable = config.hazards.dynamic.filter((h) => h.shootable);
        assert.ok(shootable.length >= 3, `level ${id} has shootable hazards`);
    }
    const opening = new LevelConfig(1);
    assert.equal(opening.runSpeed, 160, 'opening voyage keeps the calm run');
    assert.equal(opening.streamers, null, 'streamers are contra-only');
});

test('nova bolts explode and take the pack with them', async () => {
    const { CombatSystem } = await importModule('CombatSystem.js');
    const defeated = [];
    const scene = {
        defeatBoarder: (alien) => {
            alien.defeated = true;
            defeated.push(alien);
        },
        effectsManager: { emitExplosion: () => {}, emitPhaserImpact: () => {} },
    };
    const combat = new CombatSystem(scene);
    const near = { active: true, defeated: false, x: 200, y: 400 };
    const mid = { active: true, defeated: false, x: 260, y: 400 };
    const far = { active: true, defeated: false, x: 900, y: 400 };
    scene.boardersGroup = { getChildren: () => [near, mid, far] };
    const bolt = {
        active: true,
        weaponId: 'nova',
        splashRadius: 95,
        pierceLeft: 0,
        x: 200,
        y: 400,
    };
    combat.phaserHitsBoarder(bolt, near);
    assert.deepEqual(defeated, [near, mid], 'splash clears the close pack only');
    // A phaser bolt never splashes.
    defeated.length = 0;
    const plain = { active: true, weaponId: 'phaser', pierceLeft: 0, x: 200, y: 400 };
    combat.phaserHitsBoarder(plain, mid);
    assert.deepEqual(defeated, [mid]);
});
