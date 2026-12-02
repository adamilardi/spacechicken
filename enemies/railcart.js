import { addLoopingTween } from '../GameUtils.js';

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
    const cart = group.create(config.x, config.y, 'railcart');
    if (!cart) {
        return null;
    }
    cart.shootable = true;
    cart.body.allowGravity = false;
    cart.setImmovable(true);
    cart.setDepth(7);
    cart.body.setSize(40, 22, true);
    const endX = config.patrol?.x ?? config.x + 220;
    builder.tagTestEntity(cart, {
        kind: 'hazard',
        type: 'railcart',
        shootable: true,
        origin: { x: config.x, y: config.y },
        target: { x: endX, y: config.y },
        durationMs: config.patrol?.duration ?? 2400,
    });
    addLoopingTween(builder.tweens, cart, {
        x: endX,
        duration: config.patrol?.duration ?? 2400,
        delay: config.patrol?.delay ?? 0,
    });
    const interval = config.interval ?? 1400;
    const fire = () => {
        if (!cart.active || cart.defeated) {
            return;
        }
        const shot = group.create(cart.x, cart.y + 18, 'railShot');
        if (!shot) {
            return;
        }
        shot.body.allowGravity = false;
        shot.setVelocity?.(0, config.shotSpeed ?? 170);
        shot.setDepth(6);
        builder.tagTestEntity(shot, { kind: 'hazard', type: 'railShot' });
        watchUntilGone(builder, shot);
    };
    if (builder.time?.addEvent) {
        remember(
            builder,
            builder.time.addEvent({
                delay: interval,
                loop: true,
                callback: fire,
                startAt: config.delay ?? 300,
            })
        );
    }
    return cart;
}
