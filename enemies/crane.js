// Crane Claw (L11 signature): a dock hook block that telegraphs gold,
// then drops a cargo chunk down its lane. The chunk is shootable —
// blast it mid-fall or step out of the lane.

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
    const claw = group.create(config.x, config.y, 'craneClaw');
    if (!claw) {
        return null;
    }
    claw.shootable = true;
    claw.uniqueDrop = true;
    claw.body.allowGravity = false;
    claw.setImmovable(true);
    claw.setDepth(7);
    claw.body.setSize(24, 36, true);
    builder.tagTestEntity(claw, {
        kind: 'hazard',
        type: 'craneClaw',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const interval = config.interval ?? 3200;
    const drop = () => {
        if (!claw.active || claw.defeated) {
            return;
        }
        claw.clearTint?.();
        const chunk = group.create(claw.x, claw.y + 26, 'lobBlob');
        if (!chunk) {
            return;
        }
        chunk.shootable = true;
        chunk.body.allowGravity = true;
        chunk.setTint?.(0xc8a03a);
        chunk.setScale?.(1.6);
        chunk.setVelocity?.(0, 30);
        chunk.setDepth(6);
        builder.tagTestEntity(chunk, { kind: 'hazard', type: 'craneChunk', shootable: true });
        watchUntilGone(builder, chunk);
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: interval,
                loop: true,
                callback: () => {
                    if (!claw.active || claw.defeated) {
                        return;
                    }
                    claw.setTint?.(0xffe9a8);
                    remember(builder, builder.time.delayedCall(450, drop));
                },
                startAt: config.delay ?? 900,
            })
        );
    }
    return claw;
}
