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
    const lobber = group.create(config.x, config.y, 'lobber');
    if (!lobber) {
        return null;
    }
    lobber.shootable = true;
    lobber.body.allowGravity = false;
    lobber.setImmovable(true);
    lobber.setDepth(7);
    lobber.body.setSize(28, 22, true);
    builder.tagTestEntity(lobber, {
        kind: 'hazard',
        type: 'lobber',
        shootable: true,
        origin: { x: config.x, y: config.y },
    });
    const interval = config.interval ?? 2200;
    const fire = () => {
        if (!lobber.active || lobber.defeated) {
            return;
        }
        const blob = group.create(lobber.x, lobber.y - 6, 'lobBlob');
        if (!blob) {
            return;
        }
        blob.shootable = true;
        blob.body.allowGravity = true;
        // World gravity already arcs the blob. Extra gravity here stacks on it
        // and turns the lob into a drop.
        if (config.gravityY) {
            blob.body.setGravityY?.(config.gravityY);
        }
        const playerX = builder.scene?.player?.x;
        const dir = typeof playerX === 'number' && playerX > lobber.x ? 1 : -1;
        blob.setVelocity?.(dir * (config.lobSpeedX ?? 80), config.lobSpeedY ?? -210);
        blob.setDepth(6);
        builder.tagTestEntity(blob, { kind: 'hazard', type: 'lobBlob', shootable: true });
        watchUntilGone(builder, blob);
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: interval,
                loop: true,
                callback: fire,
                startAt: config.delay ?? 500,
            })
        );
    }
    return lobber;
}
