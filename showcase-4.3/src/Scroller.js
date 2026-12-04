import { W, COLORS, FONT } from './config.js';

//  The colors of the lines of the message, in turn.
const PALETTE = [ COLORS.cyan, COLORS.gold, COLORS.pink, 0xffffff ];

//  A line of big letters which scrolls from right to left, as the greetings of a demo do.
//  The sine wave the letters ride is fixed to the screen, not to the letters, so each letter rises
//  and falls as it goes across, while the line moves at a steady speed. Each line of the message,
//  which ends at a run of dots, is in one color. Each letter of the alphabet is drawn once, to a small
//  texture of its own, white with a dark edge, so the tint colors it and it reads over anything.
//  The line is a pool of Images which are handed the letters as they come into view.
export class Scroller
{
    constructor (scene, message, size = 60)
    {
        this.scene = scene;
        this.layer = scene.add.layer();
        this.size = size;
        this.letters = [];
        this.pool = [];

        const measure = document.createElement('canvas').getContext('2d');
        const font = size + 'px ' + FONT.display;
        const height = Math.ceil(size * 1.4);
        const edge = Math.round(size * 0.08);
        const widths = {};

        measure.font = font;

        this.edge = edge;

        let x = 0;
        let line = 0;

        for (let i = 0; i < message.length; i++)
        {
            const letter = message[i];

            if (widths[letter] === undefined)
            {
                widths[letter] = Math.ceil(measure.measureText(letter).width);

                if (letter !== ' ')
                {
                    const key = 'glyph' + letter.charCodeAt(0);

                    if (!scene.textures.exists(key))
                    {
                        const canvas = scene.textures.createCanvas(key, widths[letter] + edge * 2 + 2, height);
                        const context = canvas.getContext();

                        context.font = font;
                        context.textBaseline = 'middle';
                        context.lineJoin = 'round';
                        context.lineWidth = edge * 2;
                        context.strokeStyle = '#05030c';
                        context.strokeText(letter, edge + 1, height / 2);
                        context.fillStyle = '#ffffff';
                        context.fillText(letter, edge + 1, height / 2);
                        canvas.refresh();
                    }
                }
            }

            if (letter !== ' ')
            {
                this.letters.push({ key: 'glyph' + letter.charCodeAt(0), x, color: PALETTE[line % PALETTE.length] });
            }

            x += widths[letter] + size * 0.06;

            //  A run of dots ends a line, and the next line is in the next color.
            if (letter === '.' && message[i + 1] !== '.')
            {
                line++;
            }
        }

        this.length = x;

        for (let i = 0; i < 64; i++)
        {
            const image = scene.add.image(0, 0, '__WHITE').setOrigin(0, 0.5).setVisible(false);

            this.layer.add(image);
            this.pool.push(image);
        }
    }

    //  Draws the line. offset is how far it has scrolled, in pixels, y is its middle, and wave is the height of the sine.
    draw (offset, y, wave, time)
    {
        const pool = this.pool;
        const start = W - (offset % (this.length + W));
        let used = 0;

        for (let i = 0; i < this.letters.length && used < pool.length; i++)
        {
            const letter = this.letters[i];
            const x = start + letter.x;

            if (x < -this.size * 1.5 || x > W + 10)
            {
                continue;
            }

            //  The height comes from where the letter is on the screen. The wave drifts slowly to the right,
            //  against the scroll, so the letters bob a little faster than the wave alone would make them.
            pool[used++]
                .setTexture(letter.key)
                .setPosition(x - this.edge - 1, y + Math.sin(x * 0.007 - time * 1.2) * wave)
                .setTint(letter.color)
                .setVisible(true);
        }

        for (let i = used; i < pool.length; i++)
        {
            pool[i].setVisible(false);
        }
    }

    hide ()
    {
        this.pool.forEach(image => image.setVisible(false));
    }
}
