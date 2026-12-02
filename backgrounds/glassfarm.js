import { starsFor } from './paint.js';

export function createGlassfarmBackgroundLayout(background, worldWidth, worldHeight) {
    const starCount = background.starCount || 70;
    const stars = [];
    for (let i = 0; i < starCount; i++) {
        stars.push({
            x: ((i * 211) % worldWidth) + 6,
            y: ((i * 73) % Math.round(worldHeight * 0.28)) + 8,
            size: (i % 3) + 1,
            color: 0xd8fff8,
            alpha: 0.35 + (i % 4) * 0.1,
        });
    }
    const bays = [];
    for (let x = -40, i = 0; x < worldWidth + 80; i++) {
        const w = 168 + ((i * 53) % 96);
        bays.push({
            x,
            w,
            cracked: i % 5 === 2,
            vines: 2 + (i % 3),
        });
        x += w - 8;
    }
    const tanks = [];
    for (let x = 40, i = 0; x < worldWidth; i++) {
        tanks.push({
            x,
            w: 34 + ((i * 17) % 22),
            h: 16 + ((i * 11) % 14),
        });
        x += 240 + ((i * 67) % 160);
    }
    return { stars, bays, tanks };
}

function paintSky(renderer, palette, worldWidth, worldHeight) {
    renderer.renderVerticalGradient(
        0,
        0,
        worldWidth,
        worldHeight,
        [palette.ceiling, palette.top, palette.mid],
        36
    );
    renderer.graphics.fillStyle(palette.ceiling, 1);
    renderer.graphics.fillRect(0, 0, worldWidth, worldHeight * 0.08);
}

function paintFar(renderer, palette, layout, worldHeight) {
    renderer.renderStars(starsFor(layout, 'far'));
    const crown = worldHeight * 0.1;
    const sill = worldHeight * 0.46;
    (layout.bays || []).forEach((bay) => {
        const rows = 3;
        const cols = 3;
        const paneW = bay.w / cols;
        const paneH = (sill - crown) / rows;
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const px = bay.x + col * paneW;
                const py = crown + row * paneH;
                const lit = (row + col) % 2 === 0;
                renderer.graphics.fillStyle(lit ? palette.glass : palette.pane, 0.9);
                renderer.graphics.fillRect(px + 2, py + 2, paneW - 4, paneH - 4);
                renderer.graphics.lineStyle(2, palette.mullion, 0.9);
                renderer.graphics.strokeRect(px, py, paneW, paneH);
            }
        }
        if (bay.cracked) {
            renderer.graphics.lineStyle(2, palette.crack, 0.85);
            renderer.graphics.beginPath();
            renderer.graphics.moveTo(bay.x + bay.w * 0.35, crown + 8);
            renderer.graphics.lineTo(bay.x + bay.w * 0.48, sill * 0.55);
            renderer.graphics.lineTo(bay.x + bay.w * 0.3, sill - 10);
            renderer.graphics.moveTo(bay.x + bay.w * 0.48, sill * 0.55);
            renderer.graphics.lineTo(bay.x + bay.w * 0.7, crown + paneH);
            renderer.graphics.strokePath();
        }
    });
}

function paintMid(renderer, palette, layout, worldHeight) {
    renderer.renderStars(starsFor(layout, 'mid'));
    const crown = worldHeight * 0.1;
    (layout.bays || []).forEach((bay) => {
        const reach = worldHeight * 0.34;
        for (let vine = 0; vine < bay.vines; vine++) {
            const vx = bay.x + 18 + vine * (bay.w / (bay.vines + 1));
            renderer.graphics.lineStyle(2, palette.vine, 0.85);
            renderer.graphics.beginPath();
            renderer.graphics.moveTo(vx, crown);
            renderer.graphics.lineTo(vx + (vine % 2 === 0 ? 6 : -6), crown + reach);
            renderer.graphics.strokePath();
            renderer.graphics.fillStyle(palette.leaf, 0.9);
            renderer.graphics.fillCircle(vx + (vine % 2 === 0 ? 6 : -6), crown + reach, 3);
        }
    });
}

function paintNear(renderer, palette, layout, worldWidth, worldHeight) {
    const floor = worldHeight * 0.9;
    renderer.graphics.fillStyle(palette.ground, 1);
    renderer.graphics.fillRect(0, floor, worldWidth, worldHeight - floor);
    (layout.tanks || []).forEach((tank) => {
        renderer.graphics.fillStyle(palette.tank, 0.55);
        renderer.graphics.fillRect(tank.x, floor - tank.h, tank.w, tank.h);
        renderer.graphics.lineStyle(2, palette.crack, 0.4);
        renderer.graphics.strokeRect(tank.x, floor - tank.h, tank.w, tank.h);
        renderer.graphics.fillStyle(0xe8fdff, 0.35);
        renderer.graphics.fillRect(tank.x + 3, floor - tank.h + 3, tank.w * 0.3, 3);
    });
}

export function renderGlassfarmBackground(
    renderer,
    background,
    layout,
    worldWidth,
    worldHeight,
    layerId
) {
    const palette = Object.assign(
        {
            ceiling: 0x140c28,
            top: 0x241448,
            mid: 0x3a2a6e,
            glass: 0x3ec8d4,
            pane: 0x2a4a78,
            mullion: 0x1a1038,
            crack: 0xd8fff8,
            vine: 0x3a2458,
            leaf: 0x6a3a78,
            tank: 0x7ef0f6,
            ground: 0x120818,
        },
        background.palette || {}
    );
    if (layerId === 'sky') {
        paintSky(renderer, palette, worldWidth, worldHeight);
        return;
    }
    if (layerId === 'far') {
        paintFar(renderer, palette, layout, worldHeight);
        return;
    }
    if (layerId === 'mid') {
        paintMid(renderer, palette, layout, worldHeight);
        return;
    }
    if (layerId === 'near') {
        paintNear(renderer, palette, layout, worldWidth, worldHeight);
    }
}
