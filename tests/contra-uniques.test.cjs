const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const projectRoot = path.resolve(__dirname, '..');

function importModule(fileName) {
    return import(pathToFileURL(path.join(projectRoot, fileName)).href);
}

function fakeSprite(x, y, key) {
    return {
        x,
        y,
        key,
        active: true,
        defeated: false,
        scene: {},
        vx: 0,
        vy: 0,
        tint: null,
        body: {
            allowGravity: true,
            velocity: { x: 0, y: 0 },
            setSize() {},
        },
        setImmovable() {},
        setDepth() {},
        setVelocity(vx, vy) {
            this.vx = vx;
            this.vy = vy;
        },
        setVelocityX(vx) {
            this.vx = vx;
        },
        setVelocityY(vy) {
            this.vy = vy;
        },
        setTint(tint) {
            this.tint = tint;
        },
        clearTint() {
            this.tint = null;
        },
        setFlipX() {},
        setScale() {},
        destroy() {
            this.active = false;
        },
    };
}

function fakeBuilder(player) {
    const events = [];
    const delayed = [];
    const tags = [];
    return {
        events,
        delayed,
        tags,
        worldHeight: 760,
        scene: { player },
        dynamicHazardEvents: [],
        tagTestEntity(entity, tag) {
            tags.push(tag);
            entity.testTag = tag;
        },
        time: {
            addEvent(cfg) {
                const event = {
                    ...cfg,
                    removed: false,
                    remove() {
                        this.removed = true;
                    },
                };
                events.push(event);
                return event;
            },
            delayedCall(delay, cb) {
                const event = { delay, cb, remove() {} };
                delayed.push(event);
                return event;
            },
        },
    };
}

function fakeGroup() {
    const created = [];
    return {
        created,
        create(x, y, key) {
            const sprite = fakeSprite(x, y, key);
            created.push(sprite);
            return sprite;
        },
    };
}

function tickLoop(builder, times) {
    const loop = builder.events.find((e) => e.loop);
    for (let i = 0; i < times; i++) {
        loop.callback();
    }
}

const SIGNATURES = [
    [8, 'glassWasp'],
    [9, 'hiveSpitter'],
    [10, 'beamMoth'],
    [11, 'craneClaw'],
    [12, 'sporeBurster'],
    [13, 'dripLeech'],
    [14, 'emberTurret'],
    [15, 'skySniper'],
    [16, 'vaultSentinel'],
];

test('nine unique spawners are registered and served', async () => {
    const { spawners } = await importModule('enemies/index.js');
    const served = fs.readFileSync(path.join(projectRoot, 'config/runtime-assets.cjs'), 'utf8');
    for (const [, type] of SIGNATURES) {
        assert.equal(typeof spawners[type], 'function', `${type} spawner registered`);
    }
    for (const file of [
        'wasp.js',
        'spitter.js',
        'moth.js',
        'crane.js',
        'burster.js',
        'leech.js',
        'ember.js',
        'sniper.js',
        'sentinel.js',
    ]) {
        assert.ok(served.includes(`enemies/${file}`), `${file} served`);
    }
});

test('unique sprites and Arc gun textures are painted', async () => {
    const { ENEMY_SPRITES } = await importModule('sprites/enemies.js');
    const enemyKeys = ENEMY_SPRITES.map(([key]) => key);
    for (const [, type] of SIGNATURES) {
        assert.ok(enemyKeys.includes(type), `${type} sprite registered`);
    }
    const { GUN_SPRITES } = await importModule('sprites/guns.js');
    const gunKeys = GUN_SPRITES.map(([key]) => key);
    assert.ok(gunKeys.includes('arcGun'));
    assert.ok(gunKeys.includes('arcBolt'));
});

test('each contra level fields its signature twice, clear of checkpoints', async () => {
    const { LEVEL_CONTENT, LEVEL_IDS } = await importModule('levels/index.js');
    const uniqueTypes = SIGNATURES.map(([, type]) => type);
    for (const id of LEVEL_IDS) {
        const dynamic = LEVEL_CONTENT[id]?.dynamic ?? [];
        for (const type of uniqueTypes) {
            const count = dynamic.filter((h) => h.type === type).length;
            const signatureLevel = SIGNATURES.find(([, t]) => t === type)?.[0];
            if (id === signatureLevel) {
                assert.equal(count, 2, `L${id} has two ${type}`);
            } else {
                assert.equal(count, 0, `L${id} has no ${type}`);
            }
        }
    }
    for (const [id, type] of SIGNATURES) {
        const content = LEVEL_CONTENT[id];
        for (const hazard of content.dynamic.filter((h) => h.type === type)) {
            for (const cp of content.checkpoints ?? []) {
                const dist = Math.hypot(cp.x - hazard.x, cp.y - hazard.y);
                assert.ok(dist > 220, `L${id} ${type}@${hazard.x} too close to checkpoint`);
            }
        }
    }
});

test('glass wasp winds up gold, then dives at the player', async () => {
    const { spawn } = await importModule('enemies/wasp.js');
    const player = { x: 700, y: 300 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const wasp = spawn(builder, group, { x: 500, y: 300 });
    assert.equal(wasp.uniqueDrop, true);
    tickLoop(builder, 31);
    assert.equal(wasp.tint, 0xffd24a, 'windup flash armed');
    tickLoop(builder, 6);
    assert.ok(wasp.vx > 200, `dive velocity toward player, got ${wasp.vx}`);
    assert.equal(wasp.tint, null, 'flash cleared on dive');
});

test('hive spitter telegraphs then lobs a blob at the player', async () => {
    const { spawn } = await importModule('enemies/spitter.js');
    const player = { x: 800, y: 500 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const spitter = spawn(builder, group, { x: 500, y: 500 });
    assert.equal(spitter.uniqueDrop, true);
    const loop = builder.events.find((e) => e.loop);
    loop.callback();
    assert.equal(spitter.tint, 0xff9ad5, 'sac swells before firing');
    builder.delayed[builder.delayed.length - 1].cb();
    const blob = group.created.find((s) => s.key === 'lobBlob');
    assert.ok(blob, 'blob fired');
    assert.ok(blob.vx > 50, 'blob aimed toward player');
    assert.equal(blob.body.allowGravity, true, 'blob arcs under gravity');
});

test('beam moth pounces when the player walks underneath', async () => {
    const { spawn } = await importModule('enemies/moth.js');
    const player = { x: 520, y: 500 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const moth = spawn(builder, group, { x: 500, y: 300 });
    tickLoop(builder, 1);
    assert.equal(moth.tint, 0xffe9a8, 'lantern flares');
    tickLoop(builder, 6);
    assert.ok(moth.vy > 200, `pounce downward, got ${moth.vy}`);
});

test('crane claw drops a shootable chunk after its gold tell', async () => {
    const { spawn } = await importModule('enemies/crane.js');
    const builder = fakeBuilder({ x: 500, y: 600 });
    const group = fakeGroup();
    const claw = spawn(builder, group, { x: 500, y: 200 });
    builder.events.find((e) => e.loop).callback();
    assert.equal(claw.tint, 0xffe9a8);
    builder.delayed[builder.delayed.length - 1].cb();
    const chunk = group.created.find((s) => s.key === 'lobBlob');
    assert.ok(chunk, 'chunk dropped');
    assert.equal(chunk.shootable, true);
    assert.equal(chunk.body.allowGravity, true);
});

test('spore burster pops a three-fold fan only on close approach', async () => {
    const { spawn } = await importModule('enemies/burster.js');
    const player = { x: 900, y: 400 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const burster = spawn(builder, group, { x: 500, y: 400 });
    tickLoop(builder, 3);
    assert.equal(builder.delayed.length, 0, 'stays quiet at range');
    player.x = 560;
    tickLoop(builder, 1);
    assert.equal(builder.delayed.length, 1, 'armed on approach');
    builder.delayed[0].cb();
    const spores = group.created.filter((s) => s.key === 'lobBlob');
    assert.equal(spores.length, 3, 'fan of three spores');
    assert.equal(burster.defeated, true);
    assert.equal(burster.active, false);
});

test('drip leech lets go when the player walks under it', async () => {
    const { spawn } = await importModule('enemies/leech.js');
    const player = { x: 800, y: 500 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const leech = spawn(builder, group, { x: 500, y: 200 });
    tickLoop(builder, 2);
    assert.equal(leech.body.allowGravity, false, 'hangs while lane is clear');
    player.x = 530;
    tickLoop(builder, 1);
    assert.equal(leech.body.allowGravity, true, 'drops under the player');
    assert.ok(leech.vy > 100);
});

test('ember turret fires a straight aimed bolt after its glow', async () => {
    const { spawn } = await importModule('enemies/ember.js');
    const player = { x: 900, y: 420 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const turret = spawn(builder, group, { x: 500, y: 400 });
    builder.events.find((e) => e.loop).callback();
    assert.equal(turret.tint, 0xffc98a);
    builder.delayed[builder.delayed.length - 1].cb();
    const bolt = group.created.find((s) => s.key === 'lobBlob');
    assert.ok(bolt, 'bolt fired');
    assert.equal(bolt.body.allowGravity, false, 'bolt flies straight');
    assert.ok(bolt.vx > 100, 'bolt aimed at player');
});

test('sky sniper snaps a fast bolt after a long glint', async () => {
    const { spawn } = await importModule('enemies/sniper.js');
    const player = { x: 900, y: 400 };
    const builder = fakeBuilder(player);
    const group = fakeGroup();
    const sniper = spawn(builder, group, { x: 500, y: 400 });
    builder.events.find((e) => e.loop).callback();
    assert.equal(sniper.tint, 0xffe9a8, 'glint telegraph');
    builder.delayed[builder.delayed.length - 1].cb();
    const bolt = group.created.find((s) => s.key === 'lobBlob');
    assert.ok(bolt, 'bolt fired');
    assert.ok(Math.hypot(bolt.vx, bolt.vy) > 300, 'sniper bolt is fast');
});

test('vault sentinel cycles its shield and patrols', async () => {
    const { spawn } = await importModule('enemies/sentinel.js');
    const builder = fakeBuilder({ x: 0, y: 0 });
    const group = fakeGroup();
    const sentinel = spawn(builder, group, { x: 500, y: 500 });
    assert.equal(sentinel.shieldUp, true, 'starts shielded');
    tickLoop(builder, 27);
    assert.equal(sentinel.shieldUp, false, 'shield drops on cycle');
    tickLoop(builder, 14);
    assert.equal(sentinel.shieldUp, true, 'shield rises again');
    sentinel.x = 700;
    tickLoop(builder, 1);
    assert.ok(sentinel.vx < 0, 'patrol turns at range edge');
});

function fakeCombatScene(hazards, player, extra = {}) {
    const pickups = [];
    const watches = [];
    const scene = {
        tweens: { killTweensOf() {}, add() {} },
        effectsManager: { emitPhaserImpact() {}, emitExplosion() {} },
        dynamicHazardsGroup: { getChildren: () => hazards },
        boardersGroup: { getChildren: () => [] },
        player,
        player2: null,
        dynamicHazardEvents: [],
        getGameTime: () => 1000,
        physics: {
            add: {
                image(x, y, key) {
                    const img = fakeSprite(x, y, key);
                    img.body.enable = true;
                    pickups.push(img);
                    return img;
                },
            },
        },
        time: {
            addEvent(cfg) {
                const event = { ...cfg, remove() {} };
                watches.push(event);
                return event;
            },
        },
        ...extra,
    };
    return { scene, pickups, watches };
}

function fakeBolt(x, y) {
    return {
        x,
        y,
        active: true,
        pierceLeft: 0,
        chainLeft: 0,
        splashRadius: 0,
        consumed: false,
    };
}

test('sentinel shield turns bolts away; exposed sentinel dies and drops Arc', async () => {
    const { CombatSystem } = await importModule('CombatSystem.js');
    const shielded = fakeSprite(300, 300, 'vaultSentinel');
    shielded.shootable = true;
    shielded.shieldUp = true;
    shielded.uniqueDrop = true;
    const player = { x: 280, y: 300, active: true };
    const { scene, pickups, watches } = fakeCombatScene([shielded], player);
    const combat = new CombatSystem(scene);
    combat.phaserHitsShootable(fakeBolt(300, 300), shielded);
    assert.equal(shielded.defeated, false, 'shielded sentinel survives');
    assert.equal(pickups.length, 0, 'no drop while shielded');

    shielded.shieldUp = false;
    combat.phaserHitsShootable(fakeBolt(300, 300), shielded);
    assert.equal(shielded.defeated, true, 'exposed sentinel dies');
    assert.equal(pickups.length, 1, 'Arc pickup dropped');
    assert.equal(pickups[0].key, 'arcGun');

    watches[watches.length - 1].callback();
    assert.equal(player.tempGun?.id, 'arc', 'touching the pickup grants Arc');
    assert.ok(player.tempGun.until > 1000, 'grant is timed');
});

test('arc chain lightning jumps to the nearest survivor and skips shields', async () => {
    const { CombatSystem } = await importModule('CombatSystem.js');
    const near = fakeSprite(390, 300, 'lobBlob');
    const shielded = fakeSprite(360, 300, 'vaultSentinel');
    const far = fakeSprite(700, 300, 'lobBlob');
    const first = fakeSprite(300, 300, 'glassWasp');
    for (const h of [near, shielded, far, first]) {
        h.shootable = true;
    }
    shielded.shieldUp = true;
    const { scene } = fakeCombatScene([first, near, shielded, far], { active: false });
    const combat = new CombatSystem(scene);
    const bolt = fakeBolt(300, 300);
    bolt.chainLeft = 2;
    combat.phaserHitsShootable(bolt, first);
    assert.equal(first.defeated, true);
    assert.equal(near.defeated, true, 'chain jumped to nearest survivor');
    assert.equal(shielded.defeated, false, 'shielded sentinel skipped by chain');
    assert.equal(far.defeated, false, 'out of chain reach survives');
});

test('Arc is a drop-only weapon outside the level switch lists', async () => {
    const { WEAPON_DEFS, weaponsForLevel } = await importModule('GameUtils.js');
    assert.equal(WEAPON_DEFS.arc.chain, 2);
    assert.equal(WEAPON_DEFS.arc.name, 'Arc');
    for (const level of [8, 12, 16]) {
        assert.ok(!weaponsForLevel(level).includes('arc'), `arc not offered at L${level}`);
    }
});
