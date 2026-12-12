const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '..');

function importModule(fileName) {
    return import(pathToFileURL(path.join(projectRoot, fileName)).href);
}

function fakeMine(x, y, radius = 130) {
    return {
        active: true,
        defeated: false,
        shootable: true,
        explosiveRadius: radius,
        x,
        y,
        destroyed: false,
        destroy() {
            this.destroyed = true;
            this.active = false;
        },
    };
}

test('mine spawner arms a shootable explosive with a pulse', async () => {
    const { spawn } = await importModule('enemies/mine.js');
    const tags = [];
    const tweens = [];
    const builder = {
        tweens: { add: (cfg) => tweens.push(cfg) },
        tagTestEntity: (entity, tag) => tags.push(tag),
    };
    let created = null;
    const group = {
        create(x, y, key) {
            created = {
                x,
                y,
                key,
                body: { allowGravity: true, setSize() {}, setCircle() {} },
                setImmovable() {},
                setDepth() {},
            };
            return created;
        },
    };
    const mine = spawn(builder, group, { x: 500, y: 300, bobAmplitude: 10 });
    assert.equal(mine.shootable, true);
    assert.equal(mine.explosiveRadius, 130);
    assert.equal(tags[0].type, 'mine');
    assert.equal(tags[0].shootable, true);
    assert.ok(tweens.length >= 1, 'bob/pulse tweens armed');
});

test('shooting a mine detonates its pack, chains neighbours, and burns close chickens', async () => {
    const { CombatSystem } = await importModule('CombatSystem.js');
    const defeated = [];
    const fails = [];
    const nearAlien = { active: true, defeated: false, x: 240, y: 400 };
    const farAlien = { active: true, defeated: false, x: 900, y: 400 };
    const chainAlien = { active: true, defeated: false, x: 330, y: 400 };
    const mineA = fakeMine(200, 380);
    const mineB = fakeMine(300, 380);
    const chicken = { active: true, x: 210, y: 430, body: { enable: true } };
    const scene = {
        defeatBoarder: (alien) => {
            alien.defeated = true;
            defeated.push(alien);
        },
        failFromHazard: (kind) => fails.push(kind),
        player: chicken,
        player2: null,
        boardersGroup: { getChildren: () => [nearAlien, farAlien, chainAlien] },
        dynamicHazardsGroup: { getChildren: () => [mineA, mineB] },
        effectsManager: { emitExplosion: () => {}, emitPhaserImpact: () => {} },
        tweens: { killTweensOf: () => {} },
    };
    const combat = new CombatSystem(scene);
    combat.phaserHitsShootable({ x: 205, y: 385, active: true }, mineA);
    assert.equal(mineA.destroyed, true);
    assert.equal(mineB.destroyed, true, 'neighbouring mine chains');
    assert.ok(defeated.includes(nearAlien), 'pack beside the mine goes down');
    assert.ok(defeated.includes(chainAlien), 'chain blast reaches its pack too');
    assert.ok(!defeated.includes(farAlien));
    assert.deepEqual(fails, ['hazard'], 'standing in the blast burns the chicken');
});

test('a far chicken survives a mine detonation', async () => {
    const { CombatSystem } = await importModule('CombatSystem.js');
    const fails = [];
    const scene = {
        defeatBoarder: () => {},
        failFromHazard: (kind) => fails.push(kind),
        player: { active: true, x: 1200, y: 400, body: { enable: true } },
        boardersGroup: { getChildren: () => [] },
        dynamicHazardsGroup: { getChildren: () => [] },
        effectsManager: { emitExplosion: () => {} },
    };
    const combat = new CombatSystem(scene);
    combat.detonateMine(200, 400, 130);
    assert.deepEqual(fails, []);
});

test('streak x10 grants the Halo overdrive reward', async () => {
    const { BoarderDirector } = await importModule('BoarderDirector.js');
    const now = 1000;
    const player = {
        active: true,
        x: 100,
        y: 100,
        tempGun: null,
        phaserSprite: { setTexture() {} },
    };
    const scene = {
        getGameTime: () => now,
        player,
        boardersGroup: { getChildren: () => [] },
        bossesGroup: null,
        audioManager: { playBoarderPop: () => {}, playWaveSound: () => {} },
        effectsManager: { emitKillBurst: () => {} },
        uiManager: { showLevelBanner: () => {}, updateWeaponLabel: () => {} },
        releaseCrownShieldIfCleared: () => {},
        tweens: null,
    };
    const director = new BoarderDirector(scene);
    const alien = () => ({ active: true, defeated: false, body: { enable: true }, x: 0, y: 0 });
    for (let i = 0; i < 9; i++) {
        director.defeatBoarder(alien());
    }
    assert.equal(player.tempGun, null, 'no reward before x10');
    director.defeatBoarder(alien());
    assert.equal(scene.killStreak, 10);
    assert.equal(player.tempGun.id, 'halo');
    assert.equal(player.tempGun.until, now + 10000);
});

test('each gun fires its own sound profile', async () => {
    const { phaserSoundFor } = await importModule('GameUtils.js');
    const phaser = phaserSoundFor('phaser');
    assert.ok(phaserSoundFor('scatter').freqStart < phaser.freqStart, 'scatter thumps low');
    assert.ok(phaserSoundFor('tempest').duration < phaser.duration, 'tempest chatters short');
    assert.ok(phaserSoundFor('nova').freqStart < phaserSoundFor('scatter').freqStart);
    assert.ok(phaserSoundFor('bogus').freqStart === phaser.freqStart, 'unknown falls back');
});

test('contra levels seed mine clusters away from checkpoints and the finale', async () => {
    const { LevelConfig } = await import('../LevelConfig.js');
    const { spawners } = await importModule('enemies/index.js');
    assert.equal(typeof spawners.mine, 'function');
    for (let id = 8; id <= 16; id++) {
        const config = new LevelConfig(id);
        const mines = config.hazards.dynamic.filter((h) => h.type === 'mine');
        assert.ok(mines.length >= 2 && mines.length <= 4, `level ${id} mine count ${mines.length}`);
        for (const mine of mines) {
            assert.ok(mine.x < config.crown.x - 1000, `level ${id} mine outside finale`);
            for (const cp of config.checkpoints) {
                assert.ok(Math.abs(mine.x - cp.x) > 220, `level ${id} mine clear of checkpoint`);
            }
        }
    }
});
