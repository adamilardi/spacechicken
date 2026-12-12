// Ember Turret (L14 signature): a foundry forge-turret. Its bore glows
// orange for a beat, then it fires a straight aimed bolt. Steady fire
// on the move makes the bolts miss; standing still does not.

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
    const turret = group.create(config.x, config.y, 'emberTurret');
    if (!turret) {
        return null;
    }
    turret.shootable = true;
    turret.uniqueDrop = true;
    turret.body.allowGravity = false;
    turret.setImmovable(true);
    turret.setDepth(7);
    turret.body.setSize(32, 34, true);
    builder.tagTestEntity(turret, {
        kind: 'hazard',
        type: 'emberTurret',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const interval = config.interval ?? 2400;
    const fire = () => {
        if (!turret.active || turret.defeated) {
            return;
        }
        turret.clearTint?.();
        const bolt = group.create(turret.x + 14, turret.y - 4, 'lobBlob');
        if (!bolt) {
            return;
        }
        bolt.shootable = false;
        bolt.body.allowGravity = false;
        bolt.setTint?.(0xff9a3a);
        const player = builder.scene?.player;
        let vx = turret.x < (player?.x ?? turret.x) ? 195 : -195;
        let vy = 30;
        if (player && typeof player.x === 'number') {
            const dx = player.x - turret.x;
            const dy = (player.y ?? turret.y) - turret.y;
            const len = Math.hypot(dx, dy) || 1;
            const speed = config.boltSpeed ?? 195;
            vx = (dx / len) * speed;
            vy = (dy / len) * speed;
        }
        bolt.setVelocity?.(vx, vy);
        bolt.setDepth(6);
        builder.tagTestEntity(bolt, { kind: 'hazard', type: 'emberBolt', shootable: false });
        watchUntilGone(builder, bolt);
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: interval,
                loop: true,
                callback: () => {
                    if (!turret.active || turret.defeated) {
                        return;
                    }
                    turret.setTint?.(0xffc98a);
                    remember(builder, builder.time.delayedCall(320, fire));
                },
                startAt: config.delay ?? 600,
            })
        );
    }
    return turret;
}
