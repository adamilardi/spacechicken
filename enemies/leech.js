// Drip Leech (L13 signature): hangs from the yard ceiling, swaying over
// the lane. Walk under it and it lets go, dropping straight down —
// shoot it loose early or don't dawdle underneath.

function remember(builder, event) {
    if (event && Array.isArray(builder.dynamicHazardEvents)) {
        builder.dynamicHazardEvents.push(event);
    }
}

export function spawn(builder, group, config) {
    const leech = group.create(config.x, config.y, 'dripLeech');
    if (!leech) {
        return null;
    }
    leech.shootable = true;
    leech.uniqueDrop = true;
    leech.body.allowGravity = false;
    leech.setImmovable(true);
    leech.setDepth(7);
    leech.body.setSize(20, 34, true);
    builder.tagTestEntity(leech, {
        kind: 'hazard',
        type: 'dripLeech',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    let dropping = false;
    if (builder.time?.addEvent) {
        const watch = builder.time.addEvent({
            delay: 120,
            loop: true,
            callback: () => {
                if (!leech.active || leech.defeated) {
                    return;
                }
                if (!dropping) {
                    const player = builder.scene?.player;
                    const under =
                        player &&
                        Math.abs((player.x ?? leech.x) - leech.x) < (config.width ?? 70) &&
                        (player.y ?? leech.y) > leech.y;
                    if (under) {
                        dropping = true;
                        leech.setImmovable(false);
                        leech.body.allowGravity = true;
                        leech.setVelocity?.(0, config.dropSpeed ?? 280);
                    }
                } else if (
                    Number.isFinite(builder.worldHeight) &&
                    leech.y > builder.worldHeight + 80
                ) {
                    watch.remove(false);
                    const events = builder.dynamicHazardEvents;
                    if (Array.isArray(events)) {
                        const index = events.indexOf(watch);
                        if (index >= 0) {
                            events.splice(index, 1);
                        }
                    }
                    leech.destroy?.();
                }
            },
        });
        remember(builder, watch);
    }
    return leech;
}
