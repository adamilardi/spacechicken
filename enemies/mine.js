import { GAME_CONSTANTS } from '../Constants.js';

// Spore mine: a floating explosive parked over a boarder pack. Shooting
// it detonates the radius (CombatSystem.detonateMine), and stood-on it
// kills like any hazard — so it reads as both turret and trap. The pulse
// tween is the tell: armed mines breathe, dead ones do not.
export function spawn(builder, group, config) {
    const mine = group.create(config.x, config.y, config.key || 'mineOrb');
    if (!mine) {
        return null;
    }
    mine.shootable = true;
    mine.explosiveRadius = config.radius ?? GAME_CONSTANTS.MINE_DEFAULT_RADIUS;
    mine.body.allowGravity = false;
    mine.setImmovable(true);
    mine.setDepth(config.depth ?? 7);
    mine.body.setSize(28, 28, true);
    builder.tagTestEntity(mine, {
        kind: 'hazard',
        type: 'mine',
        shootable: true,
        explosiveRadius: mine.explosiveRadius,
        origin: { x: config.x, y: config.y },
    });
    if (config.bobAmplitude != null) {
        builder.tweens.add({
            targets: mine,
            y: mine.y - config.bobAmplitude,
            duration: config.bobDuration ?? 1100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: config.bobDelay ?? 0,
        });
    }
    if (builder.tweens?.add) {
        builder.tweens.add({
            targets: mine,
            scaleX: 1.18,
            scaleY: 1.18,
            duration: 520,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
        });
    }
    return mine;
}
