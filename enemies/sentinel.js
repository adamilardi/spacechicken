// Vault Sentinel (L16 signature): an armored walker patrolling the vault
// floor. Its round shield cycles up (gold, bolts spark off) and down
// (exposed). Bonk it, bait the shield down, then shoot — or run past.

function remember(builder, event) {
    if (event && Array.isArray(builder.dynamicHazardEvents)) {
        builder.dynamicHazardEvents.push(event);
    }
}

export function spawn(builder, group, config) {
    const sentinel = group.create(config.x, config.y, 'vaultSentinel');
    if (!sentinel) {
        return null;
    }
    sentinel.shootable = true;
    sentinel.uniqueDrop = true;
    sentinel.shieldUp = true;
    sentinel.body.allowGravity = true;
    sentinel.setDepth(7);
    sentinel.body.setSize(30, 48, true);
    builder.tagTestEntity(sentinel, {
        kind: 'hazard',
        type: 'vaultSentinel',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const originX = config.x;
    const range = config.patrolRange ?? 95;
    const period = config.shieldPeriod ?? 4000;
    const upMs = config.shieldUpMs ?? 2600;
    let tick = 0;
    let vx = config.patrolSpeed ?? 58;
    sentinel.setVelocity?.(vx, 0);
    sentinel.setTint?.(0xffe9a8);
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: 100,
                loop: true,
                callback: () => {
                    if (!sentinel.active || sentinel.defeated) {
                        return;
                    }
                    tick += 1;
                    const phase = (tick * 100) % period;
                    const up = phase < upMs;
                    if (up !== sentinel.shieldUp) {
                        sentinel.shieldUp = up;
                        if (up) {
                            sentinel.setTint?.(0xffe9a8);
                        } else {
                            sentinel.clearTint?.();
                        }
                    }
                    if (Math.abs(sentinel.x - originX) > range) {
                        vx = sentinel.x < originX ? Math.abs(vx) : -Math.abs(vx);
                    }
                    sentinel.setVelocityX?.(vx);
                    sentinel.setFlipX?.(vx < 0);
                },
            })
        );
    }
    return sentinel;
}
