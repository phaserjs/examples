import { COLORS } from './config.js';

//  A machine of rings, arcs, dashes, rounded frames and stars, which turns in time with the music.
//  It is one Graphics object, redrawn every frame, and nearly all of it is signed distance field
//  shapes: each arc, circle and rounded rectangle is a single quad, however large it is drawn.
export class Orchestra
{
    constructor (scene)
    {
        this.scene = scene;
        this.graphics = scene.add.graphics({ lineJoin: 'round' });
        this.x = 0;
        this.y = 0;
        this.size = 1;
        this.alpha = 1;
        this.open = 1;
        this.shapes = 0;
    }

    setPosition (x, y)
    {
        this.x = x;
        this.y = y;

        return this;
    }

    //  time is in seconds, pulse is 1 on the beat and falls away, and open (0 to 1) is how far the rings have spread.
    draw (time, pulse = 0)
    {
        const g = this.graphics;
        const size = this.size;
        const open = this.open;
        const alpha = this.alpha;
        const TAU = Math.PI * 2;
        let shapes = 0;

        g.clear();
        g.setPosition(this.x, this.y);

        if (alpha <= 0 || open <= 0)
        {
            this.shapes = 0;

            return;
        }

        const arc = (radius, start, length, width, color, a = 1) =>
        {
            g.lineStyle(width * size, color, a * alpha);
            g.beginPath();
            g.arc(0, 0, radius * size * open, start, start + length);
            g.strokePath();
            shapes++;
        };

        //  The outer ring: a full circle with a gradient along its line, and long arcs which chase each other.
        g.lineLinearGradient(5 * size, -520 * size, 0, 520 * size, 0, [ COLORS.pink, COLORS.purple, COLORS.cyan ]);
        g.strokeCircle(0, 0, 500 * size * open);
        shapes++;

        for (let i = 0; i < 3; i++)
        {
            arc(470, time * 0.5 + i * TAU / 3, 1.5, 14, COLORS.cyan, 0.9);
            arc(440, -time * 0.8 + i * TAU / 3, 0.9, 6, COLORS.pink, 0.8);
        }

        //  A ring of 60 dashes, which swell on the beat.
        for (let i = 0; i < 60; i++)
        {
            const angle = i / 60 * TAU + time * 0.15;
            const long = (i % 5 === 0);

            arc(400 + (long ? pulse * 14 : 0), angle, 0.045, (long) ? 26 : 12, (long) ? COLORS.gold : 0xffffff, (long) ? 1 : 0.5);
        }

        //  Thick segments, like the blades of an iris, each with rounded joins.
        for (let i = 0; i < 6; i++)
        {
            const angle = -time * 0.35 + i * TAU / 6;

            arc(345, angle, 0.72, 30, (i % 2) ? COLORS.purple : COLORS.blue, 0.85);
        }

        //  Rounded frames which turn against each other.
        g.save();
        g.rotateCanvas(time * 0.25);
        g.lineLinearGradient(8 * size, -300 * size, -300 * size, 300 * size, 300 * size, [ COLORS.gold, COLORS.pink ]);
        g.strokeRoundedRect(-300 * size * open, -300 * size * open, 600 * size * open, 600 * size * open, 90 * size * open);
        g.restore();

        g.save();
        g.rotateCanvas(-time * 0.4 + 0.6);
        g.lineStyle(4 * size, COLORS.cyan, 0.7 * alpha);
        g.strokeRoundedRect(-250 * size * open, -250 * size * open, 500 * size * open, 500 * size * open, 140 * size * open);
        g.restore();

        shapes += 2;

        //  Small filled circles which orbit, with a radial gradient each.
        for (let i = 0; i < 12; i++)
        {
            const angle = time * 0.9 + i * TAU / 12;
            const radius = (275 + Math.sin(time * 2 + i) * 18) * size * open;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;
            const r = (10 + pulse * 6) * size;

            g.fillRadialGradient(x - r * 0.3, y - r * 0.3, 0, r * 1.4, [ 0xffffff, (i % 2) ? COLORS.pink : COLORS.cyan ]);
            g.fillCircle(x, y, r);
            shapes++;
        }

        //  The inner ring.
        arc(215, time * 1.4, 4.4, 10, 0xffffff, 0.9);
        arc(190, -time * 1.1, 2.2, 22, COLORS.pink, 0.9);
        arc(190, -time * 1.1 + Math.PI, 2.2, 22, COLORS.cyan, 0.9);

        this.shapes = shapes;
    }

    destroy ()
    {
        this.graphics.destroy();
    }
}
