function remember(builder, event) {
    if (event && Array.isArray(builder.dynamicHazardEvents)) {
        builder.dynamicHazardEvents.push(event);
    }
}

export function spawn(builder, group, config) {
    const tick = group.create(config.x, config.y, 'hangtick');
    if (!tick) {
        return null;
    }
    tick.body.allowGravity = false;
    tick.setImmovable(true);
    tick.setDepth(7);
    tick.body.setSize(18, 28, true);
    tick.hangY = config.y;
    tick.dropY = config.dropY ?? config.y + 110;
    tick.state = 'hang';
    const trigger = config.trigger ?? 72;
    const sitMs = config.sitMs ?? 1100;
    builder.tagTestEntity(tick, {
        kind: 'hazard',
        type: 'hangtick',
        origin: { x: config.x, y: config.y },
        target: { x: config.x, y: tick.dropY },
    });
    if (!builder.time?.addEvent || !builder.tweens?.add) {
        return tick;
    }
    const watch = builder.time.addEvent({
        delay: 80,
        loop: true,
        callback: () => {
            if (!tick.scene || !tick.active) {
                watch.remove(false);
                return;
            }
            const player = builder.scene?.player;
            if (tick.state === 'hang' && player) {
                const under = Math.abs(player.x - tick.x) < trigger && player.y > tick.y - 10;
                if (under) {
                    tick.state = 'fall';
                    builder.tweens.add({
                        targets: tick,
                        y: tick.dropY,
                        duration: config.dropMs ?? 280,
                        ease: 'Quad.easeIn',
                        onComplete: () => {
                            if (!tick.scene) {
                                return;
                            }
                            tick.state = 'sit';
                            tick.sitUntil = builder.now + sitMs;
                        },
                    });
                }
            } else if (tick.state === 'sit' && builder.now >= (tick.sitUntil || 0)) {
                tick.state = 'rise';
                builder.tweens.add({
                    targets: tick,
                    y: tick.hangY,
                    duration: config.riseMs ?? 700,
                    ease: 'Sine.easeInOut',
                    onComplete: () => {
                        if (tick.scene) {
                            tick.state = 'hang';
                        }
                    },
                });
            }
        },
    });
    remember(builder, watch);
    return tick;
}
