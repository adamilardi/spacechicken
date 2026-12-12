// Glass Wasp (L8 signature): hovers and drifts toward the player, flashes
// gold for a beat, then dives along the line it telegraphed. Shoot it
// during the windup flash or sidestep the dive.

function remember(builder, event) {
    if (event && Array.isArray(builder.dynamicHazardEvents)) {
        builder.dynamicHazardEvents.push(event);
    }
}

export function spawn(builder, group, config) {
    const wasp = group.create(config.x, config.y, 'glassWasp');
    if (!wasp) {
        return null;
    }
    wasp.shootable = true;
    wasp.uniqueDrop = true;
    wasp.body.allowGravity = false;
    wasp.setDepth(7);
    wasp.body.setSize(30, 22, true);
    builder.tagTestEntity(wasp, {
        kind: 'hazard',
        type: 'glassWasp',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const homeY = config.y;
    let tick = 0;
    let state = 'hover';
    let stateTicks = 0;
    let nextDiveTick = 30;
    let diveVx = 0;
    let diveVy = 0;
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: 50,
                loop: true,
                callback: () => {
                    if (!wasp.active || wasp.defeated) {
                        return;
                    }
                    tick += 1;
                    stateTicks += 1;
                    const player = builder.scene?.player;
                    const dx = player ? (player.x ?? wasp.x) - wasp.x : 0;
                    const dy = player ? (player.y ?? wasp.y) - wasp.y : 0;
                    if (state === 'hover') {
                        const drift =
                            player && Math.abs(dx) < 320
                                ? Math.max(-60, Math.min(60, dx * 0.8))
                                : 0;
                        wasp.setVelocity?.(drift, Math.sin(tick * 0.3) * 42);
                        wasp.setFlipX?.(drift < 0);
                        if (
                            player &&
                            tick >= nextDiveTick &&
                            Math.abs(dx) < 300 &&
                            Math.abs(dy) < 170
                        ) {
                            state = 'windup';
                            stateTicks = 0;
                            wasp.setTint?.(0xffd24a);
                            wasp.setVelocity?.(0, 0);
                        }
                    } else if (state === 'windup') {
                        if (stateTicks >= 6) {
                            const len = Math.hypot(dx, dy) || 1;
                            diveVx = (dx / len) * 330;
                            diveVy = (dy / len) * 330;
                            state = 'dive';
                            stateTicks = 0;
                            wasp.clearTint?.();
                            wasp.setVelocity?.(diveVx, diveVy);
                            wasp.setFlipX?.(diveVx < 0);
                        }
                    } else if (state === 'dive') {
                        if (stateTicks >= 18) {
                            state = 'hover';
                            stateTicks = 0;
                            nextDiveTick = tick + 44;
                            wasp.setVelocity?.(0, 0);
                        }
                    }
                    if (state === 'hover' && wasp.y > homeY + 120) {
                        wasp.setVelocityY?.(Math.min(wasp.body?.velocity?.y ?? 0, -40));
                    }
                },
            })
        );
    }
    return wasp;
}
