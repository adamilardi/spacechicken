// Skyhook Sniper (L15 signature): perches high with a long harpoon gun.
// A pale glint holds for most of a second, then a fast bolt snaps to the
// spot it was aiming at. Move off the glint line — do not jump into it.

function remember(builder, event) {
    if (event && Array.isArray(builder.dynamicHazardEvents)) {
        builder.dynamicHazardEvents.push(event);
    }
}

function watchUntilGone(builder, sprite) {
    if (!builder.time?.addEvent) {
        return;
    }
    const watch = builder.time.addEvent({
        delay: 120,
        loop: true,
        callback: () => {
            const offscreen = sprite.y > builder.worldHeight + 40 || sprite.y < -80;
            if (!sprite.scene || offscreen || !sprite.active) {
                watch.remove(false);
                const events = builder.dynamicHazardEvents;
                if (Array.isArray(events)) {
                    const index = events.indexOf(watch);
                    if (index >= 0) {
                        events.splice(index, 1);
                    }
                }
                sprite.destroy?.();
            }
        },
    });
    remember(builder, watch);
}

export function spawn(builder, group, config) {
    const sniper = group.create(config.x, config.y, 'skySniper');
    if (!sniper) {
        return null;
    }
    sniper.shootable = true;
    sniper.uniqueDrop = true;
    sniper.body.allowGravity = false;
    sniper.setImmovable(true);
    sniper.setDepth(7);
    sniper.body.setSize(26, 38, true);
    builder.tagTestEntity(sniper, {
        kind: 'hazard',
        type: 'skySniper',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const interval = config.interval ?? 3400;
    const fire = () => {
        if (!sniper.active || sniper.defeated) {
            return;
        }
        sniper.clearTint?.();
        const bolt = group.create(sniper.x + 10, sniper.y, 'lobBlob');
        if (!bolt) {
            return;
        }
        bolt.shootable = false;
        bolt.body.allowGravity = false;
        bolt.setTint?.(0xcfe8ff);
        bolt.setScale?.(0.7);
        const player = builder.scene?.player;
        let vx = -335;
        let vy = 0;
        if (player && typeof player.x === 'number') {
            const dx = player.x - sniper.x;
            const dy = (player.y ?? sniper.y) - sniper.y;
            const len = Math.hypot(dx, dy) || 1;
            const speed = config.boltSpeed ?? 335;
            vx = (dx / len) * speed;
            vy = (dy / len) * speed;
        }
        bolt.setVelocity?.(vx, vy);
        bolt.setDepth(6);
        builder.tagTestEntity(bolt, { kind: 'hazard', type: 'skyBolt', shootable: false });
        watchUntilGone(builder, bolt);
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: interval,
                loop: true,
                callback: () => {
                    if (!sniper.active || sniper.defeated) {
                        return;
                    }
                    sniper.setTint?.(0xffe9a8);
                    remember(builder, builder.time.delayedCall(720, fire));
                },
                startAt: config.delay ?? 1200,
            })
        );
    }
    return sniper;
}
