// Beam Moth (L10 signature): hangs over the lane with its lantern lit.
// When the player walks under it, the lantern flares and it pounces
// straight down — keep moving, or shoot it mid-pounce.

function remember(builder, event) {
    if (event && Array.isArray(builder.dynamicHazardEvents)) {
        builder.dynamicHazardEvents.push(event);
    }
}

export function spawn(builder, group, config) {
    const moth = group.create(config.x, config.y, 'beamMoth');
    if (!moth) {
        return null;
    }
    moth.shootable = true;
    moth.uniqueDrop = true;
    moth.body.allowGravity = false;
    moth.setDepth(7);
    moth.body.setSize(36, 26, true);
    builder.tagTestEntity(moth, {
        kind: 'hazard',
        type: 'beamMoth',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const homeX = config.x;
    const homeY = config.y;
    let tick = 0;
    let state = 'hover';
    let stateTicks = 0;
    let pounceVx = 0;
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: 50,
                loop: true,
                callback: () => {
                    if (!moth.active || moth.defeated) {
                        return;
                    }
                    tick += 1;
                    stateTicks += 1;
                    const player = builder.scene?.player;
                    if (state === 'hover') {
                        moth.setVelocity?.(0, Math.sin(tick * 0.25) * 30);
                        const under =
                            player &&
                            Math.abs((player.x ?? moth.x) - moth.x) < (config.width ?? 95) &&
                            (player.y ?? moth.y) > moth.y + 30;
                        if (under) {
                            state = 'windup';
                            stateTicks = 0;
                            moth.setTint?.(0xffe9a8);
                            moth.setVelocity?.(0, 0);
                        }
                    } else if (state === 'windup') {
                        if (stateTicks >= 6) {
                            pounceVx = Math.max(
                                -70,
                                Math.min(70, ((player?.x ?? moth.x) - moth.x) * 2)
                            );
                            state = 'pounce';
                            stateTicks = 0;
                            moth.clearTint?.();
                            moth.setVelocity?.(pounceVx, config.pounceSpeed ?? 340);
                        }
                    } else if (state === 'pounce') {
                        if (stateTicks >= 9) {
                            state = 'return';
                            stateTicks = 0;
                        }
                    } else if (state === 'return') {
                        const dx = homeX - moth.x;
                        const dy = homeY - moth.y;
                        if (Math.hypot(dx, dy) < 26) {
                            state = 'hover';
                            stateTicks = 0;
                            moth.setVelocity?.(0, 0);
                        } else {
                            moth.setVelocity?.(dx * 2.2, dy * 2.2);
                        }
                    }
                },
            })
        );
    }
    return moth;
}
