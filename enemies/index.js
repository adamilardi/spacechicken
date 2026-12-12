import { spawn as spawnLaser } from './laser.js';
import { spawn as spawnDrone } from './drone.js';
import { spawn as spawnRover } from './rover.js';
import { spawn as spawnCosmicRay } from './cosmic-ray.js';
import { spawn as spawnBonk } from './bonk.js';
import { spawn as spawnCrusher } from './crusher.js';
import { spawn as spawnDrip } from './drip.js';
import { spawn as spawnRoller } from './roller.js';
import { spawn as spawnDustDevil } from './dust-devil.js';
import { spawn as spawnBoarder } from './boarder.js';
import { spawn as spawnBoss } from './boss.js';
import { spawn as spawnBearRaider } from './bear-raider.js';
import { spawn as spawnShrike } from './shrike.js';
import { spawn as spawnLobber } from './lobber.js';
import { spawn as spawnHangtick } from './hangtick.js';
import { spawn as spawnRailcart } from './railcart.js';
import { spawn as spawnMine } from './mine.js';
import { spawn as spawnGlassWasp } from './wasp.js';
import { spawn as spawnHiveSpitter } from './spitter.js';
import { spawn as spawnBeamMoth } from './moth.js';
import { spawn as spawnCraneClaw } from './crane.js';
import { spawn as spawnSporeBurster } from './burster.js';
import { spawn as spawnDripLeech } from './leech.js';
import { spawn as spawnEmberTurret } from './ember.js';
import { spawn as spawnSkySniper } from './sniper.js';
import { spawn as spawnVaultSentinel } from './sentinel.js';
import { spawn as spawnGeneric } from './generic.js';

const DYNAMIC_SPAWNERS = {
    laser: spawnLaser,
    drone: spawnDrone,
    rover: spawnRover,
    cosmicRay: spawnCosmicRay,
    bonk: spawnBonk,
    crusher: spawnCrusher,
    drip: spawnDrip,
    roller: spawnRoller,
    dustDevil: spawnDustDevil,
    boss: spawnBoss,
    bearRaider: spawnBearRaider,
    shrike: spawnShrike,
    lobber: spawnLobber,
    hangtick: spawnHangtick,
    railcart: spawnRailcart,
    mine: spawnMine,
    glassWasp: spawnGlassWasp,
    hiveSpitter: spawnHiveSpitter,
    beamMoth: spawnBeamMoth,
    craneClaw: spawnCraneClaw,
    sporeBurster: spawnSporeBurster,
    dripLeech: spawnDripLeech,
    emberTurret: spawnEmberTurret,
    skySniper: spawnSkySniper,
    vaultSentinel: spawnVaultSentinel,
};

export const spawners = {
    ...DYNAMIC_SPAWNERS,
    boarder: spawnBoarder,
};

export function spawnDynamicHazard(builder, group, config) {
    const spawnHazard = DYNAMIC_SPAWNERS[config.type] || spawnGeneric;
    spawnHazard(builder, group, config);
}
