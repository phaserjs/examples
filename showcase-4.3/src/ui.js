import { W, H, FONT, COLORS, hex } from './config.js';

//  Fills a Text with a gradient from top to bottom.
export const gradientFill = (text, colors) =>
{
    const gradient = text.context.createLinearGradient(0, 0, 0, text.height);

    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), (typeof color === 'number') ? hex(color) : color));

    text.setFill(gradient);

    return text;
};

//  A big piece of display type.
export const display = (scene, x, y, string, size, colors = [ '#ffffff', hex(COLORS.cyan) ]) =>
{
    const text = scene.add.text(x, y, string, {
        fontFamily: FONT.display,
        fontSize: size,
        color: '#ffffff',
        align: 'center',
        padding: { x: 24, y: 24 }
    }).setOrigin(0.5);

    if (colors)
    {
        gradientFill(text, colors);
    }

    return text;
};

export const label = (scene, x, y, string, size = 30, color = '#ffffff', family = FONT.light) =>
{
    return scene.add.text(x, y, string, { fontFamily: family, fontSize: size, color, padding: { x: 8, y: 8 } }).setOrigin(0.5);
};

//  Brings a piece of type in hard: it starts large and see-through, and lands.
export const slam = (scene, target, duration = 260, from = 2.4) =>
{
    const scale = target.scale;

    target.setScale(scale * from).setAlpha(0);

    scene.tweens.add({ targets: target, scale, alpha: 1, duration, ease: 'Expo.easeIn' });

    return target;
};

export const fadeOut = (scene, targets, duration = 300, destroy = true) =>
{
    scene.tweens.add({
        targets,
        alpha: 0,
        duration,
        onComplete: () =>
        {
            if (destroy)
            {
                [].concat(targets).forEach(t => t.destroy());
            }
        }
    });
};

//  The caption which names what is on screen: a title, a line under it, and a bar of color beside them.
export class Caption
{
    constructor (scene, depth = 800)
    {
        this.scene = scene;
        this.layer = scene.add.layer().setDepth(depth);
        this.items = [];
    }

    set (title, sub, options = {})
    {
        this.clear();

        const scene = this.scene;
        const x = options.x ?? 110;
        const y = options.y ?? 150;
        const size = options.size ?? 92;
        const align = options.align ?? 0;
        const color = options.color ?? COLORS.cyan;

        const bar = scene.add.rectangle(x - 34 * (align === 1 ? -1 : 1), y + 6, 10, size * 1.02 + (sub ? 86 : 0), color).setOrigin(0.5, 0);
        const head = display(scene, x, y - 18, title, size, options.colors ?? [ '#ffffff', hex(color) ]).setOrigin(align, 0);

        head.setShadow(0, 6, 'rgba(5,3,12,0.75)', 18, false, true);

        const items = [ bar, head ];

        if (sub)
        {
            const line = scene.add.text(x, y + size * 1.06 + 30, sub, {
                fontFamily: FONT.light, fontSize: options.subSize ?? 34, color: '#f4f0ff', padding: { x: 6, y: 6 }
            }).setOrigin(align, 0);

            line.setShadow(0, 3, 'rgba(5,3,12,0.9)', 10, false, true);

            items.push(line);
        }

        items.forEach((item, i) =>
        {
            this.layer.add(item);

            const home = item.x;

            item.x = home - 80 * (align === 1 ? -1 : 1);
            item.setAlpha(0);

            scene.tweens.add({ targets: item, x: home, alpha: 1, duration: 320, delay: i * 70, ease: 'Cubic.easeOut' });
        });

        bar.scaleY = 0;
        scene.tweens.add({ targets: bar, scaleY: 1, duration: 380, ease: 'Cubic.easeOut' });

        this.items = items;

        return this;
    }

    clear ()
    {
        const items = this.items;

        this.items = [];

        if (items.length)
        {
            this.scene.tweens.add({
                targets: items,
                alpha: 0,
                duration: 220,
                onComplete: () => items.forEach(item => item.destroy())
            });
        }

        return this;
    }
}

//  Thin black bars above and below, as in a film.
export const letterbox = (scene, size = 64) =>
{
    const top = scene.add.rectangle(0, 0, W, size, 0x000000).setOrigin(0);
    const bottom = scene.add.rectangle(0, H, W, size, 0x000000).setOrigin(0, 1);

    return [ top, bottom ];
};
