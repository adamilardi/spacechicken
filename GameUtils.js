export function formatElapsedTime(milliseconds) {
    const safeTime =
        typeof milliseconds === 'number' && Number.isFinite(milliseconds) && milliseconds >= 0
            ? milliseconds
            : 0;
    const minutes = Math.floor(safeTime / 60000);
    const seconds = Math.floor((safeTime % 60000) / 1000);
    const centiseconds = Math.floor((safeTime % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds
        .toString()
        .padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
}

export function valueOrDefault(value, fallback) {
    return value === undefined || value === null ? fallback : value;
}

// Title level select: step the selection, clamped to unlocked levels.
export function cycleSelection(current, direction, max) {
    const safe = Number.isInteger(current) ? current : 1;
    const limit = Number.isInteger(max) && max > 0 ? max : 1;
    return Math.min(limit, Math.max(1, safe + (direction > 0 ? 1 : -1)));
}

// Checkpoints: furthest crossed point at or behind the chicken, or -1.
export function checkpointIndexAt(checkpoints, x) {
    let best = -1;
    const points = Array.isArray(checkpoints) ? checkpoints : [];
    for (let i = 0; i < points.length; i++) {
        if (typeof points[i]?.x === 'number' && x >= points[i].x) {
            best = i;
        }
    }
    return best;
}

// Jump style: 'max' always jumps full height; 'fine' cuts the rise on
// early release. Anything unrecognized falls back to max.
export function normalizeJumpMode(value) {
    return value === 'fine' ? 'fine' : 'max';
}

export const JUMP_MODE_LABEL = Object.freeze({
    max: 'Max jump',
    fine: 'Fine control',
});

// Difficulty: 'normal' is the intended experience; 'hard' remixes timers
// and speeds via HARD_MODE; 'chill' swaps one-hit deaths for a heart meter.
// Anything unrecognized falls back to normal.
export function normalizeDifficulty(value) {
    return value === 'hard' || value === 'chill' ? value : 'normal';
}

export const DIFFICULTY_LABEL = Object.freeze({
    normal: 'Normal',
    hard: 'Hard',
    chill: 'Chill',
});

// Title-screen difficulty cycle: normal -> chill -> hard -> normal.
export function nextDifficulty(value) {
    const mode = normalizeDifficulty(value);
    if (mode === 'normal') {
        return 'chill';
    }
    return mode === 'chill' ? 'hard' : 'normal';
}

// Chill-mode damage ruling. Mutates the chicken's hearts/invulnUntil.
// Returns 'invulnerable' (inside i-frames), 'hurt' (heart spent, keep
// playing), or 'dead' (caller runs the normal death flow).
export function hurtOutcome(chicken, now, { chill = false, invulnMs = 1200 } = {}) {
    if (!chicken) {
        return 'dead';
    }
    if (now < (chicken.invulnUntil || 0)) {
        return 'invulnerable';
    }
    if (chill && (chicken.hearts ?? 1) > 1) {
        chicken.hearts -= 1;
        chicken.invulnUntil = now + invulnMs;
        return 'hurt';
    }
    return 'dead';
}

// Starts a dodge dash when the cooldown allows. The dash grants i-frames
// for its duration (invulnUntil extends to the dash end, never shrinks).
export function startDash(chicken, now, facing, { dashMs = 150, cooldownMs = 650 } = {}) {
    if (!chicken || now < (chicken.dashCooldownUntil || 0)) {
        return false;
    }
    chicken.dashDir = facing < 0 ? -1 : 1;
    chicken.dashUntil = now + dashMs;
    chicken.dashCooldownUntil = chicken.dashUntil + cooldownMs;
    chicken.invulnUntil = Math.max(chicken.invulnUntil || 0, chicken.dashUntil);
    return true;
}

export function dashActive(chicken, now) {
    return Boolean(chicken && now < (chicken.dashUntil || 0));
}

// Lock-aim: while locked, the captured aim wins over the live vector.
export function aimWhileLocked(chicken, liveAim) {
    if (chicken?.aimLock && chicken.lockedAim) {
        return { ...chicken.lockedAim };
    }
    return liveAim;
}

// Hard-mode remix of one dynamic hazard config. Pure: returns a new
// object, never mutates level data. Unknown types pass through untouched.
export function applyHardModeConfig(config, mults) {
    if (!config || typeof config !== 'object') {
        return config;
    }
    const harden = (value, mult) =>
        typeof value === 'number' && Number.isFinite(value) ? Math.round(value * mult) : value;
    switch (config.type) {
        case 'laser':
            return { ...config, offDuration: harden(config.offDuration, mults.LASER_OFF_MULT) };
        case 'drip':
            return { ...config, interval: harden(config.interval, mults.INTERVAL_MULT) };
        case 'cosmicRay':
            return {
                ...config,
                interval: harden(config.interval, mults.INTERVAL_MULT),
                warning: harden(config.warning, mults.WARNING_MULT),
            };
        case 'crusher':
            return { ...config, duration: harden(config.duration, mults.CRUSHER_MULT) };
        case 'bearRaider':
            return {
                ...config,
                hoverMs: harden(config.hoverMs, mults.PATROL_MULT),
                telegraphMs: harden(config.telegraphMs, mults.WARNING_MULT),
            };
        case 'shrike':
            return {
                ...config,
                hoverMs: harden(config.hoverMs, mults.PATROL_MULT),
                telegraphMs: harden(config.telegraphMs, mults.WARNING_MULT),
                sweep: config.sweep
                    ? {
                          ...config.sweep,
                          duration: harden(config.sweep.duration, mults.PATROL_MULT),
                      }
                    : config.sweep,
            };
        case 'lobber':
            return { ...config, interval: harden(config.interval, mults.INTERVAL_MULT) };
        case 'railcart':
            return {
                ...config,
                interval: harden(config.interval, mults.INTERVAL_MULT),
                patrol: config.patrol
                    ? {
                          ...config.patrol,
                          duration: harden(config.patrol.duration, mults.PATROL_MULT),
                      }
                    : config.patrol,
            };
        case 'hangtick':
            return { ...config, sitMs: harden(config.sitMs, mults.INTERVAL_MULT) };
        case 'drone':
        case 'rover':
        case 'roller':
        case 'dustDevil':
        case 'bonk':
            if (!config.patrol || typeof config.patrol !== 'object') {
                return { ...config };
            }
            return {
                ...config,
                patrol: {
                    ...config.patrol,
                    duration: harden(config.patrol.duration, mults.PATROL_MULT),
                },
            };
        default:
            return { ...config };
    }
}

// Hard-mode remix of bomb settings. Pure.
export function hardBombSettings(settings, mults) {
    if (!settings || typeof settings !== 'object') {
        return settings;
    }
    const harden = (value, mult) =>
        typeof value === 'number' && Number.isFinite(value) ? Math.round(value * mult) : value;
    return {
        ...settings,
        speed: harden(settings.speed, mults.BOMB_SPEED_MULT),
        delayMin: harden(settings.delayMin, mults.BOMB_DELAY_MULT),
        delayMax: harden(settings.delayMax, mults.BOMB_DELAY_MULT),
    };
}

// Variable jump height: releasing jump mid-ascent cuts the rise short.
// Ascents stronger than a full jump (bonk boosts) are never cut.
export function jumpCutVelocity(velocityY, fullVelocity, multiplier) {
    if (typeof velocityY !== 'number' || velocityY >= 0 || velocityY < fullVelocity) {
        return velocityY;
    }
    const cut = fullVelocity * multiplier;
    return velocityY < cut ? cut : velocityY;
}

// A platebearer faces its target. Chest shots from that side spark off
// the plate. A bolt from overhead or into the feet gets through.
export function plateBlocksBolt(bolt, alien) {
    if (!alien?.plateShield || alien.defeated || !bolt) {
        return false;
    }
    const vx = bolt.body?.velocity?.x ?? bolt.vx ?? 0;
    const vy = bolt.body?.velocity?.y ?? bolt.vy ?? 0;
    if (vx === 0) {
        return false;
    }
    const facingLeft = Boolean(alien.flipX);
    const intoPlate = facingLeft ? vx > 0 : vx < 0;
    const overhead = bolt.y < alien.y - 12 || (vy > 0 && bolt.y < alien.y);
    const feet = bolt.y > alien.y + 10;
    return intoPlate && !overhead && !feet;
}

export function canBonkFromAbove(chicken, hazard, minFallSpeed = 30) {
    if (!hazard?.bonkable || hazard.bonkLock) {
        return false;
    }
    const body = chicken?.body;
    if (!body) {
        return false;
    }
    const fallSpeed = body.velocity?.y ?? 0;
    if (fallSpeed < minFallSpeed) {
        return false;
    }
    const playerHalf = (body.height || chicken.displayHeight || 32) / 2;
    const playerBottom = chicken.y + playerHalf;
    const hazardHalf = (hazard.body?.height || hazard.displayHeight || 32) / 2;
    const hazardTop = hazard.y - hazardHalf;
    const headRoom = Math.max(14, hazardHalf * 0.9);
    return playerBottom <= hazardTop + headRoom;
}

export function boarderSteering(alienX, alienY, targetX, targetY, grounded, options) {
    const homeX = options.homeX ?? alienX;
    const homeY = options.homeY ?? alienY;
    const aggroX = options.aggroX ?? Number.POSITIVE_INFINITY;
    const aggroY = options.aggroY ?? Number.POSITIVE_INFINITY;
    const dxHome = targetX - homeX;
    const dyHome = targetY - homeY;
    const inAggro = options.engaged ?? (Math.abs(dxHome) <= aggroX && Math.abs(dyHome) <= aggroY);
    const goalX = inAggro ? targetX : homeX;
    const goalY = inAggro ? targetY : homeY;
    const dx = goalX - alienX;
    const dir = dx < -4 ? -1 : dx > 4 ? 1 : 0;
    const targetGrounded = options.targetGrounded !== false;
    const hop =
        Boolean(grounded) &&
        dir !== 0 &&
        goalY < alienY - options.hopClearance &&
        Math.abs(dx) <= options.hopRange &&
        (inAggro ? targetGrounded : true);
    return {
        velocityX: dir * options.speed,
        velocityY: hop ? options.hopVelocity : null,
        flipX: dir === 0 ? null : dir < 0,
        goalX,
        goalY,
    };
}

// Contra aim: which way a chicken's gun points this frame. Fire is aimed
// with held direction keys, never with the facing alone: aimUp fires up
// (diagonal while moving), aimDown fires down only while airborne — on
// the ground it falls back to forward fire, because there is no crouch.
// moveX is the current horizontal input (or run velocity); facing is the
// last horizontal direction faced. Returns a unit vector; diagonals use
// SQRT1_2 so bolt speed is constant in every direction.
export function aimVector(options = {}) {
    const facing = options.facing < 0 ? -1 : 1;
    const moveX = Number(options.moveX) || 0;
    const horizontal = moveX !== 0 ? Math.sign(moveX) : facing;
    const up = Boolean(options.aimUp);
    const down = Boolean(options.aimDown);
    if (up === down) {
        return { x: horizontal, y: 0 };
    }
    if (up) {
        return moveX !== 0 ? { x: horizontal * Math.SQRT1_2, y: -Math.SQRT1_2 } : { x: 0, y: -1 };
    }
    if (options.grounded) {
        return { x: horizontal, y: 0 };
    }
    return moveX !== 0 ? { x: horizontal * Math.SQRT1_2, y: Math.SQRT1_2 } : { x: 0, y: 1 };
}

export function nextBoarderWave(currentWave, leadX, waves) {
    let wave = currentWave > 0 ? currentWave : 1;
    const list = waves || [];
    for (let i = 0; i < list.length; i++) {
        const entry = list[i];
        if (entry.wave > wave && leadX >= entry.x) {
            wave = entry.wave;
        }
    }
    return wave;
}

// The crown deck hangs over the last hull post, so that post drops in just
// under the deck. Open posts fall in from above.
export function boarderEntryY(homeX, homeY) {
    const underCrownDeck = homeX >= 3232 && homeX <= 3808 && homeY > 484;
    return underCrownDeck ? homeY - 28 : homeY - 140;
}

export function boarderYields(alienX, alienY, goalX, allies, separation) {
    const alienDist = Math.abs(goalX - alienX);
    for (let i = 0; i < allies.length; i++) {
        const ally = allies[i];
        if (Math.abs(ally.x - alienX) >= separation) {
            continue;
        }
        if (Math.abs(ally.y - alienY) >= 48) {
            continue;
        }
        const allyDist = Math.abs(goalX - ally.x);
        if (allyDist < alienDist - 1) {
            return true;
        }
        if (Math.abs(allyDist - alienDist) <= 1 && ally.x < alienX) {
            return true;
        }
    }
    return false;
}

export function addLoopingTween(tweens, target, config) {
    if (!tweens || typeof tweens.add !== 'function' || !config) {
        return null;
    }
    const tweenConfig = Object.assign({ targets: target }, config);
    if (!Object.prototype.hasOwnProperty.call(tweenConfig, 'yoyo')) {
        tweenConfig.yoyo = true;
    }
    if (!Object.prototype.hasOwnProperty.call(tweenConfig, 'repeat')) {
        tweenConfig.repeat = -1;
    }
    if (!Object.prototype.hasOwnProperty.call(tweenConfig, 'ease')) {
        tweenConfig.ease = 'Sine.easeInOut';
    }
    return tweens.add(tweenConfig);
}

// Player arsenal. The space phaser is the default everywhere; each contra
// level unlocks one more gun. Guns share the pool but not the feel: every
// gun carries its own cooldown, bolt speed, and range, so swapping guns
// changes how the run plays (tempest hoses, scatter hammers up close,
// piercer lances across the screen). Bolts damage boarders, bosses, and
// hazards marked shootable. Nova explodes (splash), Halo steers (homing).
export const WEAPON_DEFS = Object.freeze({
    phaser: Object.freeze({
        id: 'phaser',
        name: 'Phaser',
        gun: 'spacePhaser',
        bolt: 'phaserBolt',
        boltWidth: 28,
        boltHeight: 8,
        spread: 0,
        pierce: 0,
        cooldownMs: 170,
        boltSpeed: 620,
        range: 640,
    }),
    scatter: Object.freeze({
        id: 'scatter',
        name: 'Scatter',
        gun: 'scatterGun',
        bolt: 'scatterBolt',
        boltWidth: 20,
        boltHeight: 6,
        spread: 140,
        pierce: 0,
        cooldownMs: 310,
        boltSpeed: 560,
        range: 560,
    }),
    piercer: Object.freeze({
        id: 'piercer',
        name: 'Piercer',
        gun: 'piercerGun',
        bolt: 'piercerBolt',
        boltWidth: 34,
        boltHeight: 4,
        spread: 0,
        pierce: 99,
        cooldownMs: 250,
        boltSpeed: 780,
        range: 920,
    }),
    nova: Object.freeze({
        id: 'nova',
        name: 'Nova',
        gun: 'novaGun',
        bolt: 'novaOrb',
        boltWidth: 16,
        boltHeight: 16,
        spread: 0,
        pierce: 0,
        cooldownMs: 330,
        boltSpeed: 470,
        range: 640,
        splash: 95,
    }),
    tempest: Object.freeze({
        id: 'tempest',
        name: 'Tempest',
        gun: 'tempestGun',
        bolt: 'tempestBolt',
        boltWidth: 22,
        boltHeight: 8,
        spread: 150,
        pierce: 0,
        ways: 5,
        cooldownMs: 135,
        boltSpeed: 610,
        range: 620,
    }),
    hail: Object.freeze({
        id: 'hail',
        name: 'Hail',
        gun: 'hailGun',
        bolt: 'hailBolt',
        boltWidth: 26,
        boltHeight: 6,
        spread: 120,
        pierce: 2,
        cooldownMs: 195,
        boltSpeed: 650,
        range: 700,
    }),
    ripper: Object.freeze({
        id: 'ripper',
        name: 'Ripper',
        gun: 'ripperGun',
        bolt: 'ripperBolt',
        boltWidth: 24,
        boltHeight: 8,
        spread: 200,
        pierce: 1,
        cooldownMs: 270,
        boltSpeed: 670,
        range: 680,
    }),
    comet: Object.freeze({
        id: 'comet',
        name: 'Comet',
        gun: 'cometGun',
        bolt: 'cometBolt',
        boltWidth: 20,
        boltHeight: 8,
        spread: 90,
        pierce: 1,
        ways: 5,
        cooldownMs: 245,
        boltSpeed: 720,
        range: 760,
    }),
    halo: Object.freeze({
        id: 'halo',
        name: 'Halo',
        gun: 'haloGun',
        bolt: 'haloOrb',
        boltWidth: 18,
        boltHeight: 18,
        spread: 0,
        pierce: 99,
        cooldownMs: 280,
        boltSpeed: 540,
        range: 780,
        homing: 2.6,
    }),
    // Arc is drop-only: unique enemies carry it, temp-gun grant on pickup.
    // Deliberately absent from weaponsForLevel so pods/switch never offer it.
    arc: Object.freeze({
        id: 'arc',
        name: 'Arc',
        gun: 'arcGun',
        bolt: 'arcBolt',
        boltWidth: 22,
        boltHeight: 8,
        spread: 0,
        pierce: 0,
        cooldownMs: 235,
        boltSpeed: 700,
        range: 660,
        chain: 2,
    }),
});

// Deterministic PRNG (mulberry32) for gameplay randomness that must
// replay identically in fast-simulation verify. Phaser.Math.Between is
// Math.random-based, and the shared Math.random stream forks whenever
// the pilot brain (or any presentation code) draws from it between
// gameplay draws — bomb spawns diverged pilot-vs-replay at L7 frame 146.
// A scene-owned stream seeded from the test seed cannot fork that way.
export function createSeededRng(seed) {
    let state;
    if (typeof seed === 'string') {
        let hash = 2166136261;
        for (let i = 0; i < seed.length; i++) {
            hash ^= seed.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        state = hash >>> 0;
    } else {
        state = (Number(seed) || 1) >>> 0;
    }
    return function rng() {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Pod chains climb this ladder: grabbing a pod while a temp gun runs keeps
// the higher of (next rung up, the pod's own gun), so pods stay valuable
// mid-run instead of refreshing the same gun.
export const WEAPON_LADDER = Object.freeze([
    'phaser',
    'scatter',
    'piercer',
    'nova',
    'tempest',
    'hail',
    'ripper',
    'comet',
    'halo',
]);

export function chainedPodGun(currentId, podGunId) {
    const current = WEAPON_LADDER.indexOf(currentId);
    const pod = WEAPON_LADDER.indexOf(podGunId);
    const rung = Math.max(current + 1, pod, 0);
    return WEAPON_LADDER[Math.min(rung, WEAPON_LADDER.length - 1)] || 'phaser';
}

// Rotate a bolt velocity toward a target point, at most maxTurnRad, keeping
// the speed. Zero velocity or a zero cap passes through untouched.
export function steerHomingBolt(vx, vy, boltX, boltY, targetX, targetY, maxTurnRad) {
    const speed = Math.hypot(vx, vy);
    if (!speed || !maxTurnRad) {
        return { x: vx, y: vy };
    }
    const want = Math.atan2(targetY - boltY, targetX - boltX);
    const have = Math.atan2(vy, vx);
    let diff = want - have;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const turn = Math.max(-maxTurnRad, Math.min(maxTurnRad, diff));
    const angle = have + turn;
    return { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
}

// Per-gun fire tone: freqStart/freqEnd sweep plus duration. Scatter
// thumps low and long, tempest chatters short and high, nova booms.
// Unknown guns fall back to the phaser profile. Pure.
export const PHASER_SOUNDS = Object.freeze({
    phaser: Object.freeze({ freqStart: 420, freqEnd: 1960, duration: 0.07 }),
    scatter: Object.freeze({ freqStart: 180, freqEnd: 700, duration: 0.12 }),
    piercer: Object.freeze({ freqStart: 300, freqEnd: 2800, duration: 0.06 }),
    nova: Object.freeze({ freqStart: 140, freqEnd: 520, duration: 0.16 }),
    tempest: Object.freeze({ freqStart: 520, freqEnd: 2400, duration: 0.05 }),
    hail: Object.freeze({ freqStart: 380, freqEnd: 1800, duration: 0.07 }),
    ripper: Object.freeze({ freqStart: 260, freqEnd: 1200, duration: 0.1 }),
    comet: Object.freeze({ freqStart: 460, freqEnd: 2600, duration: 0.06 }),
    halo: Object.freeze({ freqStart: 620, freqEnd: 1240, duration: 0.12 }),
});

export function phaserSoundFor(weaponId) {
    return PHASER_SOUNDS[weaponId] || PHASER_SOUNDS.phaser;
}

// Kill-streak banner word for a milestone count. Pure.
export function killStreakTitle(streak) {
    if (streak >= 20) return 'OVERDRIVE';
    if (streak >= 15) return 'MASSACRE';
    if (streak >= 10) return 'FRENZY';
    return 'RAMPAGE';
}

export function weaponsForLevel(level) {
    if (Number(level) >= 15)
        return [
            'phaser',
            'scatter',
            'piercer',
            'nova',
            'tempest',
            'hail',
            'ripper',
            'comet',
            'halo',
        ];
    if (Number(level) >= 14)
        return ['phaser', 'scatter', 'piercer', 'nova', 'tempest', 'hail', 'ripper', 'comet'];
    if (Number(level) >= 13)
        return ['phaser', 'scatter', 'piercer', 'nova', 'tempest', 'hail', 'ripper'];
    if (Number(level) >= 12) return ['phaser', 'scatter', 'piercer', 'nova', 'tempest', 'hail'];
    if (Number(level) >= 11) return ['phaser', 'scatter', 'piercer', 'nova', 'tempest'];
    if (Number(level) >= 10) return ['phaser', 'scatter', 'piercer', 'nova'];
    if (Number(level) >= 9) return ['phaser', 'scatter', 'piercer'];
    if (Number(level) >= 8) return ['phaser', 'scatter'];
    return ['phaser'];
}

export const POD_TINTS = Object.freeze({
    phaser: 0x7af6ff,
    scatter: 0xffb15a,
    piercer: 0x8ef6ff,
    nova: 0xffd74f,
    tempest: 0xc78bff,
    hail: 0x9cecff,
    ripper: 0xff9a4a,
    comet: 0x7df9ff,
    halo: 0xffb15a,
    arc: 0x7af6ff,
});

export function rescueBonusMs(count, bonusMs = 2000) {
    const safe = Math.max(0, Math.floor(Number(count) || 0));
    return safe * Math.max(0, bonusMs);
}

export function effectiveLevelTime(levelTime, rescues, bonusMs = 2000, floorMs = 1000) {
    const time = Math.max(0, Number(levelTime) || 0);
    return Math.max(floorMs, time - rescueBonusMs(rescues, bonusMs));
}

export function activeWeaponId(baseId, tempGun, now) {
    if (tempGun && tempGun.id && Number(tempGun.until) > Number(now)) {
        return tempGun.id;
    }
    return baseId;
}

export function tempGunMsLeft(tempGun, now) {
    if (!tempGun || !tempGun.id) {
        return 0;
    }
    return Math.max(0, Number(tempGun.until) - Number(now));
}

export function nextWeaponId(current, level) {
    const list = weaponsForLevel(level);
    const index = list.indexOf(current);
    return list[(index + 1) % list.length] || 'phaser';
}
