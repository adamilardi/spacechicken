// Spore Burster (L12 signature): an inflated sac squatting on the lane.
// Close approach flushes it red; half a second later it pops a three-fold
// spore fan toward the player. Shoot it while it swells, or back off.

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
    const burster = group.create(config.x, config.y, 'sporeBurster');
    if (!burster) {
        return null;
    }
    burster.shootable = true;
    burster.uniqueDrop = true;
    burster.body.allowGravity = false;
    burster.setImmovable(true);
    burster.setDepth(7);
    burster.body.setSize(30, 30, true);
    builder.tagTestEntity(burster, {
        kind: 'hazard',
        type: 'sporeBurster',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    let armed = false;
    const pop = () => {
        if (!burster.active || burster.defeated) {
            return;
        }
        const player = builder.scene?.player;
        const base =
            player && typeof player.x === 'number'
                ? Math.atan2((player.y ?? burster.y) - burster.y, player.x - burster.x)
                : Math.PI;
        for (const offset of [-0.5, 0, 0.5]) {
            const angle = base + offset;
            const spore = group.create(burster.x, burster.y - 6, 'lobBlob');
            if (!spore) {
                continue;
            }
            spore.shootable = true;
            spore.body.allowGravity = true;
            spore.setTint?.(0xff9ac0);
            const speed = config.sporeSpeed ?? 205;
            spore.setVelocity?.(Math.cos(angle) * speed, Math.sin(angle) * speed - 40);
            spore.setDepth(6);
            builder.tagTestEntity(spore, { kind: 'hazard', type: 'sporePod', shootable: true });
            watchUntilGone(builder, spore);
        }
        burster.defeated = true;
        burster.destroy?.();
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: 100,
                loop: true,
                callback: () => {
                    if (!burster.active || burster.defeated || armed) {
                        return;
                    }
                    const player = builder.scene?.player;
                    if (!player) {
                        return;
                    }
                    const dist = Math.hypot(
                        (player.x ?? burster.x) - burster.x,
                        (player.y ?? burster.y) - burster.y
                    );
                    if (dist < (config.trigger ?? 150)) {
                        armed = true;
                        burster.setTint?.(0xff4a6a);
                        remember(builder, builder.time.delayedCall(450, pop));
                    }
                },
            })
        );
    }
    return burster;
}
