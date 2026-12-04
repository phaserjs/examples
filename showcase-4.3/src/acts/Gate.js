import { W, H, COLORS, FONT, hex } from '../config.js';
import { Act } from '../Act.js';
import { display } from '../ui.js';

//  What you see before the show: the launch pad at dusk, the rocket being made ready, and a button
//  which wants to be pressed. A browser won't play sound until you click, so the show waits here.
export class Gate extends Act
{
    constructor (show)
    {
        super(show, 0, 0);

        this.clock = 0;
        this.launching = 0;
    }

    enter ()
    {
        const scene = this.scene;
        const layer = this.layer.setDepth(10);

        //  The Sky Game Object: a few key colors, cut into bands, with stars it draws itself.
        this.sky = scene.add.sky([ 0x05030c, 0x0e0830, [ 0x3a1466, 58 ], [ 0xb02a7c, 80 ], [ 0xff7a3d, 93 ], 0xffd166 ]).setBandHeight(20);
        this.stars = this.sky.addStars({ count: 700, layers: 4, size: 3, farSize: 1, speedX: -5, farAlpha: 0.25, color: 0xffffff, farColor: 0x9fd8ff });
        layer.add(this.sky);

        //  The ground, and the edge of the pad, which glows.
        this.ground = scene.add.graphics();
        this.ground.fillLinearGradient(0, 850, 0, H, [ 0x1a0d33, 0x05030c ]);
        this.ground.fillRect(0, 850, W, H - 850);
        this.ground.lineLinearGradient(5, 0, 0, W, 0, [ COLORS.pink, COLORS.gold, COLORS.cyan ]);
        this.ground.lineBetween(0, 850, W, 850);
        layer.add(this.ground);

        //  The Phaser character, with his rocket and his tools.
        this.art = scene.add.image(1400, 948, 'dude-tools').setOrigin(0.5, 1).setScale(0.8);
        layer.add(this.art);

        this.logo = scene.add.image(110, 150, 'logo').setOrigin(0, 0.5).setScale(0.86);
        layer.add(this.logo);

        this.version = display(scene, 118, 318, '4.3  ARRAKIS', 76, [ '#ffffff', hex(COLORS.gold), hex(COLORS.pink) ]).setOrigin(0, 0.5);
        layer.add(this.version);

        this.lines = [
            scene.add.text(120, 420, '', { fontFamily: FONT.mono, fontSize: 32, color: '#d8d2f0' }),
            scene.add.text(120, 468, '', { fontFamily: FONT.mono, fontSize: 32, color: '#d8d2f0' }),
            scene.add.text(120, 516, '', { fontFamily: FONT.monoBold, fontSize: 32, color: hex(COLORS.cyan) })
        ];

        this.script = [
            '> the last Phaser release of 2026',
            '> written in Phaser. running live.',
            '> sound on, then press the button_'
        ];

        layer.add(this.lines);

        //  The button. Every part of it is a shape drawn with a signed distance field.
        this.button = { x: 470, y: 760 };
        this.rings = scene.add.graphics();
        this.face = scene.add.graphics();
        layer.add([ this.rings, this.face ]);

        this.word = display(scene, this.button.x, this.button.y - 6, 'LAUNCH', 50, null).setColor('#ffffff');
        this.word.setShadow(0, 4, 'rgba(90,0,40,0.8)', 0, false, true);
        layer.add(this.word);

        this.hint = scene.add.text(this.button.x, this.button.y + 196, 'click anywhere', { fontFamily: FONT.light, fontSize: 28, color: '#ffffff' }).setOrigin(0.5).setAlpha(0.7);
        layer.add(this.hint);

        //  Sparks from the open hatch of the rocket, to show it is alive.
        this.sparks = scene.add.particles(1318, 580, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: { min: 300, max: 700 },
            speed: { min: 60, max: 260 },
            angle: { min: 200, max: 340 },
            gravityY: 500,
            scale: { start: 0.16, end: 0 },
            blendMode: 'ADD',
            frequency: -1
        });
        layer.add(this.sparks);

        this.nextSpark = 1200;
    }

    update (bar, delta)
    {
        const scene = this.scene;

        this.clock += delta;

        const t = this.clock / 1000;
        const pointer = scene.input.activePointer;
        const near = 1 - Math.min(1, Phaser.Math.Distance.Between(pointer.x, pointer.y, this.button.x, this.button.y) / 700);
        const over = (pointer.x > 0 || pointer.y > 0) ? near : 0;

        //  The lines type themselves, one after the other.
        this.script.forEach((line, i) =>
        {
            const shown = Math.floor(Phaser.Math.Clamp((t - 0.6 - i * 1.5) * 26, 0, line.length));
            let text = line.substring(0, shown);

            if (i === 2 && shown === line.length && Math.floor(t * 2.4) % 2 === 0)
            {
                text = text.slice(0, -1) + ' ';
            }

            this.lines[i].setText(text);
        });

        //  The art breathes, and leans a little towards the pointer.
        this.art.y = 948 + Math.sin(t * 1.6) * 5;
        this.art.rotation = Math.sin(t * 0.9) * 0.008 + this.show.pointer.x * 0.01;
        this.logo.y = 150 + Math.sin(t * 1.3 + 1) * 6;

        //  The stars pick up speed as the pointer nears the button.
        this.stars.speedX = -5 - over * 60;

        //  The button: rings which spread out from it, and a face which swells on a slow pulse.
        const b = this.button;
        const beat = (t * 1.1) % 1;
        const swell = 1 + Math.sin(t * 3.3) * 0.03 + over * 0.07 - this.launching * 0.2;
        const rings = this.rings;
        const face = this.face;

        rings.clear();

        for (let i = 0; i < 4; i++)
        {
            const phase = (beat + i / 4) % 1;

            rings.lineStyle(7 - phase * 6, (i % 2) ? COLORS.cyan : COLORS.pink, (1 - phase) * (0.55 + over * 0.45));
            rings.strokeCircle(b.x, b.y, 130 + phase * (230 + over * 90));
        }

        //  Dashes which turn around it: arcs, each one quad.
        rings.lineStyle(10, COLORS.gold, 0.9);

        for (let i = 0; i < 12; i++)
        {
            const angle = t * 0.7 + i * Math.PI / 6;

            rings.beginPath();
            rings.arc(b.x, b.y, 176, angle, angle + 0.26);
            rings.strokePath();
        }

        face.clear();
        face.fillStyle(0x12082a, 1);
        face.fillCircle(b.x, b.y + 14, 152);
        face.fillRadialGradient(b.x - 30, b.y - 50, 10, 190, [ 0xff9bd0, COLORS.pink, 0x8c0f58 ]);
        face.fillCircle(b.x, b.y, 140 * swell);
        face.lineStyle(6, 0xffffff, 0.85);
        face.strokeCircle(b.x, b.y, 140 * swell);

        this.word.setScale(swell);
        this.hint.setAlpha(0.45 + Math.sin(t * 4) * 0.25);
        this.hint.y = b.y + 200 + Math.sin(t * 4) * 4;

        //  A burst of sparks from the hatch every so often.
        if (this.clock > this.nextSpark && !this.launching)
        {
            this.sparks.explode(Phaser.Math.Between(6, 14));
            this.nextSpark = this.clock + Phaser.Math.Between(700, 2600);
        }

        if (this.launching)
        {
            this.launching = Math.min(1, this.launching + delta / 1900);

            const power = this.launching;

            this.art.x = 1330 + (Math.random() - 0.5) * 14 * power;
            this.stars.speedX = -80 - power * 2400;
            this.stars.speedY = power * 3000;
            this.sky.scrollY = -power * power * 60;
            this.ground.y = power * power * 900;
            this.art.y += power * power * 900;
            this.show.post.lens = 1 + power * 5;
            this.show.post.fade = Math.max(0, (power - 0.75) * 4);

            if (power >= 1 && this.onLaunched)
            {
                const done = this.onLaunched;

                this.onLaunched = null;
                this.show.post.lens = 1;

                done();
            }
        }
    }

    //  The button is pressed: the engine lights, the ground falls away, and the show begins.
    launch (onLaunched)
    {
        const scene = this.scene;
        const context = scene.sound.context;

        this.launching = 0.001;
        this.onLaunched = onLaunched;

        const sound = () =>
        {
            this.show.sfx('press', { volume: 0.7 });
            this.show.sfx('ignite', { volume: 0.8 });
        };

        if (context && context.state === 'suspended')
        {
            context.resume().then(sound);
        }
        else
        {
            sound();
        }

        this.show.post.hit(0.7, COLORS.pink);
        scene.cameras.main.shake(1700, 0.006);
        scene.tweens.add({ targets: [ this.word, this.hint, this.logo, this.version, ...this.lines ], alpha: 0, duration: 500 });
    }

    exit ()
    {
        if (this.layer)
        {
            this.layer.removeAll(true);
            this.layer.destroy();
            this.layer = null;
        }

        this.sky = null;
    }
}
