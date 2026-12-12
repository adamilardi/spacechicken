// Hive Spitter (L9 signature): a rooted burrow turret. Its sac swells pink
// before it lobs an arcing acid blob at the player — high shots arc over
// cover, so close the distance or shoot the blob out of the air.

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
    const spitter = group.create(config.x, config.y, 'hiveSpitter');
    if (!spitter) {
        return null;
    }
    spitter.shootable = true;
    spitter.uniqueDrop = true;
    spitter.body.allowGravity = false;
    spitter.setImmovable(true);
    spitter.setDepth(7);
    spitter.body.setSize(32, 40, true);
    builder.tagTestEntity(spitter, {
        kind: 'hazard',
        type: 'hiveSpitter',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const interval = config.interval ?? 2600;
    const fire = () => {
        if (!spitter.active || spitter.defeated) {
            return;
        }
        spitter.clearTint?.();
        const blob = group.create(spitter.x, spitter.y - 22, 'lobBlob');
        if (!blob) {
            return;
        }
        blob.shootable = true;
        blob.body.allowGravity = true;
        blob.setTint?.(0xff9ad5);
        const player = builder.scene?.player;
        let vx = -120;
        let vy = -170;
        if (player && typeof player.x === 'number') {
            const dx = player.x - spitter.x;
            const dy = (player.y ?? spitter.y) - spitter.y;
            const len = Math.hypot(dx, dy) || 1;
            vx = (dx / len) * (config.blobSpeed ?? 185);
            vy = (dy / len) * (config.blobSpeed ?? 185) - 60;
        }
        blob.setVelocity?.(vx, vy);
        blob.setDepth(6);
        builder.tagTestEntity(blob, { kind: 'hazard', type: 'hiveSpit', shootable: true });
        watchUntilGone(builder, blob);
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: interval,
                loop: true,
                callback: () => {
                    if (!spitter.active || spitter.defeated) {
                        return;
                    }
                    spitter.setTint?.(0xff9ad5);
                    remember(builder, builder.time.delayedCall(350, fire));
                },
                startAt: config.delay ?? 700,
            })
        );
    }
    return spitter;
}
