import { W, COLORS, FONT } from './config.js';

const PALETTE = [ COLORS.cyan, 0xffffff, COLORS.pink, COLORS.gold, COLORS.purple ];

//  A line of big letters which scrolls from right to left, each letter riding a sine wave, as the
//  greetings of a demo do. Each letter of the alphabet is drawn once, to a small texture of its own,
//  and the line is a pool of Images which are handed the letters as they come into view.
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
        const widths = {};

        measure.font = font;

        let x = 0;

        for (const letter of message)
        {
            if (widths[letter] === undefined)
            {
                widths[letter] = Math.ceil(measure.measureText(letter).width);

                if (letter !== ' ')
                {
                    const key = 'glyph' + letter.charCodeAt(0);

                    if (!scene.textures.exists(key))
                    {
                        const canvas = scene.textures.createCanvas(key, widths[letter] + 8, height);
                        const context = canvas.getContext();

                        context.font = font;
                        context.fillStyle = '#ffffff';
                        context.textBaseline = 'middle';
                        context.fillText(letter, 4, height / 2);
                        canvas.refresh();
                    }
                }
            }

            if (letter !== ' ')
            {
                this.letters.push({ key: 'glyph' + letter.charCodeAt(0), x, color: PALETTE[Math.floor(this.letters.length / 3) % PALETTE.length] });
            }

            x += widths[letter] + size * 0.06;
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

            pool[used++]
                .setTexture(letter.key)
                .setPosition(x, y + Math.sin(time * 3.4 + x * 0.006) * wave)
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
