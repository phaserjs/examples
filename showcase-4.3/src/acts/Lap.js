import { W, H, COLORS, FONT, hex, span, easeOut, easeIn, easeInOut, lerp } from '../config.js';
import { Act } from '../Act.js';
import { Orchestra } from '../Orchestra.js';
import { Scroller } from '../Scroller.js';
import { G } from '../world/Castle.js';
import { display, slam } from '../ui.js';

const MESSAGE = 'GREETINGS TO EVERYONE WHO EVER MADE A GAME WITH PHASER ... THE CONTRIBUTORS ... THE BUG HUNTERS ... ' +
    'THE PLUGIN AUTHORS ... THE TEACHERS ... THE GAME JAMMERS ... THE DISCORD NIGHT OWLS ... ' +
    'THE ONES WHO READ THE SOURCE ... THE ONES WHO SHIPPED ON A FRIDAY ... ' +
    'AND YOU, FOR WATCHING THIS FAR ... NOW GO AND MAKE SOMETHING ...';

//  All of these are in the 4.3 change log.
const ALSO = [
    'SDF SHAPES', 'GRADIENT FILLS', 'ROUND LINE JOINS', 'A SKY FULL OF STARS',
    'ROTATED GPU TILES', 'TWO-COLOR TINTS', 'CLEAN ALPHA', 'LOADS YOU CAN ABORT'
];

//  The last run of the track, 16 bars: a lap of honor through everything in the show, with the
//  Phaser character at the controls, and a line of greetings along the bottom, as a demo has.
export class Lap extends Act
{
    build ()
    {
        const scene = this.scene;

        this.layer = scene.add.layer().setVisible(false).setDepth(6);

        this.scroller = new Scroller(scene, MESSAGE, 58);
        this.scroller.layer.setDepth(7);
    }

    //  Shows a word, in place of the one before it.
    word (string, size = 170, colors = [ '#ffffff', hex(COLORS.cyan) ], y = 250, x = W / 2, origin = 0.5)
    {
        const scene = this.scene;

        if (this.current)
        {
            this.current.destroy();
        }

        const text = display(scene, x, y, string, size, colors).setOrigin(origin, 0.5).setDepth(10);

        text.setShadow(0, 8, 'rgba(5,3,12,0.9)', 26, false, true);
        this.layer.add(text);
        slam(scene, text, 170, 1.7);

        this.current = text;
        this.show.post.hit(0.3);

        return text;
    }

    //  Which of the three backdrops is on: the stars, the castle, or the cubes.
    backdrop (name)
    {
        const boot = this.boot;
        const flyby = this.flyby;
        const stars = (name === 'stars');
        const castle = (name === 'castle');
        const cubes = (name === 'cubes');

        this.sky.setVisible(stars);
        this.ship.setVisible(stars);
        this.flame.setVisible(stars);

        flyby.layer.setVisible(castle);
        flyby.castle.world.setVisible(castle);

        boot.layer.setVisible(cubes);
        boot.world.setVisible(cubes);
        boot.cube.setVisible(cubes);
        boot.lamps.forEach(lamp => lamp.setVisible(cubes));
        boot.swarm.forEach(item => item.mesh.setVisible(cubes));

        this.segment = name;
        this.show.post.kick(0.4);
    }

    enter ()
    {
        const scene = this.scene;
        const show = this.show;
        const layer = this.layer;

        this.boot = show.acts[0];
        this.flyby = show.acts[1];

        show.post.fade = 0;
        show.post.lens = 1;
        show.code.clear().hide();
        show.caption.clear();

        //  Stars which fly out from a point: one setting of the stars of a Sky.
        this.sky = scene.add.sky([ 0x020108, 0x0b0626, 0x2a0f52, 0x0b0626, 0x020108 ]).setBandHeight(24).setDepth(0);
        this.stars = this.sky.addStars({ count: 3000, is3D: true, speedZ: 0.5, size: 8, farSize: 1, color: 0xffffff, farColor: 0x9fd8ff });
        layer.add(this.sky);

        this.flame = scene.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            lifespan: { min: 250, max: 620 },
            speedX: { min: -1500, max: -700 },
            speedY: { min: -110, max: 110 },
            scale: { start: 1, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            frequency: 10,
            quantity: 4
        }).setDepth(2);

        this.ship = scene.add.image(-800, 620, 'dude-rocket').setDepth(3).setScale(0.82);

        this.orchestra = new Orchestra(scene);
        this.orchestra.setPosition(W / 2, H / 2);
        this.orchestra.alpha = 0;
        this.orchestra.graphics.setDepth(4);

        layer.add([ this.flame, this.ship, this.orchestra.graphics ]);

        this.current = null;
        this.kicker = null;
        this.segment = '';

        //  Bars 0 to 4: through the stars.
        this.at(0, () =>
        {
            this.backdrop('stars');
            this.word('2D.', 230, [ '#ffffff', hex(COLORS.cyan) ]);
            show.sfx('flyby', { volume: 0.5 });
        });

        this.at(1, () => this.word('3D.', 230, [ '#ffffff', hex(COLORS.pink) ]));
        this.at(2, () => this.word('ONE ENGINE.', 170, [ '#ffffff', hex(COLORS.gold) ]));
        this.at(3, () => this.word('ZERO EXCUSES.', 170, [ '#ffffff', hex(COLORS.gold), hex(COLORS.pink) ]));

        //  Bars 4 to 8: around the castle, with what else is in the release.
        this.at(4, () =>
        {
            this.backdrop('castle');

            this.kicker = scene.add.text(118, 300, 'ALSO IN 4.3', { fontFamily: FONT.monoBold, fontSize: 40, color: hex(COLORS.cyan), padding: { x: 6, y: 6 } }).setDepth(10);
            this.kicker.setShadow(0, 4, 'rgba(5,3,12,0.9)', 14, false, true);
            layer.add(this.kicker);
        });

        ALSO.forEach((name, i) =>
        {
            this.at(4 + i * 0.5, () => this.word(name, 120, [ '#ffffff', hex([ COLORS.gold, COLORS.pink, COLORS.cyan ][i % 3]) ], 440, 104, 0));
        });

        //  Bars 8 to 12: the cubes and the machine of shapes, one over the other.
        this.at(8, () =>
        {
            this.kicker.destroy();
            this.kicker = null;
            this.swarmStart = show.now;
            this.backdrop('cubes');
            this.word('NO PLUGINS.', 170, [ '#ffffff', hex(COLORS.cyan) ], H / 2);
        });

        this.at(9, () => this.word('NO BUILD STEP.', 170, [ '#ffffff', hex(COLORS.pink) ], H / 2));
        this.at(10, () => this.word('NO ROYALTIES.', 170, [ '#ffffff', hex(COLORS.gold) ], H / 2));
        this.at(11, () => this.word('JUST JAVASCRIPT.', 150, [ '#ffffff', hex(COLORS.gold), hex(COLORS.pink) ], H / 2));

        //  Bars 12 to 16: back to the stars, faster, and away.
        this.at(12, () =>
        {
            this.backdrop('stars');
            this.word('PHASER 4.3', 210, [ '#ffffff', hex(COLORS.cyan) ]);
            show.sfx('whoosh', { volume: 0.5 });
        });

        this.at(13, () => this.word('ARRAKIS', 230, [ '#ffffff', hex(COLORS.gold), hex(COLORS.lava) ]));
        this.at(14, () => this.word('THE LAST RELEASE OF 2026', 104, [ '#ffffff', hex(COLORS.pink) ]));

        [ '3', '2', '1' ].forEach((count, i) =>
        {
            this.at(15 + i * 0.25, () =>
            {
                this.word(count, 420, [ '#ffffff', hex(COLORS.gold) ], 330);
                scene.cameras.main.shake(140, 0.006);
            });
        });

        this.at(15, () => show.sfx('ignite', { volume: 0.6 }));

        this.at(15.75, () =>
        {
            if (this.current)
            {
                this.current.destroy();
                this.current = null;
            }
        });
    }

    update (bar)
    {
        const show = this.show;
        const time = show.now;
        const segment = this.segment;
        const pulse = show.pulse;

        this.scroller.draw(Math.max(0, time - this.seconds(0)) * 540, H - 92, 22, time);

        if (segment === 'stars')
        {
            //  The first time the rocket holds its place; the second, it comes in from the left and leaves to the right.
            const leaving = easeIn(span(bar, 15, 16));
            const arriving = (bar < 8) ? easeOut(span(bar, 0, 1.2)) : easeOut(span(bar, 12, 13));
            const x = lerp(-800, W / 2, arriving) + leaving * 2200;
            const y = 640 + Math.sin(time * 2.1) * 26 - leaving * 260;

            this.ship.setPosition(x + show.pointer.x * 40, y + show.pointer.y * 30);
            this.ship.rotation = Math.sin(time * 1.3) * 0.04 - leaving * 0.3;
            this.flame.setPosition(this.ship.x - 430, this.ship.y + 18);

            this.stars.speedZ = ((bar < 8) ? 0.55 : lerp(0.8, 2.6, easeIn(span(bar, 12, 16)))) + pulse * 0.25;
        }
        else if (segment === 'castle')
        {
            const castle = this.flyby.castle;
            const camera = castle.world.camera;
            const u = span(bar, 4, 8);
            const angle = 0.9 + u * 2.6;
            const radius = lerp(78, 56, u);

            castle.update(time);

            camera.setPosition(Math.cos(angle) * radius + show.pointer.x * 2, lerp(G + 34, G + 17, u) - show.pointer.y * 1.5, 6 + Math.sin(angle) * radius);
            camera.lookAt(0, G + 17, -4);
            camera.fov = 66 + pulse * 2;
        }
        else if (segment === 'cubes')
        {
            const boot = this.boot;
            const camera = boot.world.camera;
            const age = time - this.swarmStart;

            boot.cube.rotationY = time * 0.9;
            boot.cube.rotationX = time * 0.6;

            boot.lights.forEach((light, i) =>
            {
                const angle = time * (1.3 + i * 0.3) + i * 2.1;
                const x = Math.cos(angle) * 3.4;
                const y = Math.sin(angle * 0.7 + i) * 2;
                const z = Math.sin(angle) * 3.4;

                light.setPosition(x, y, z);
                boot.lamps[i].setPosition(x, y, z);
            });

            boot.swarm.forEach(item =>
            {
                const angle = item.angle + age * item.speed * 1.8;

                item.mesh.setPosition(Math.cos(angle) * item.radius, item.height, Math.sin(angle) * item.radius);
                item.mesh.rotationY = age * item.spin;
                item.mesh.rotationX = age * item.spin * 0.7;
            });

            camera.fov = 64 + pulse * 3;
            camera.setPosition(Math.sin(time * 0.5) * 10 + show.pointer.x, 2.4 - show.pointer.y * 0.6, Math.cos(time * 0.5) * 10);
            camera.lookAt(0, 0, 0);
        }

        //  The machine of shapes is drawn over the cubes.
        this.orchestra.alpha = (segment === 'cubes') ? 0.55 : 0;
        this.orchestra.open = (segment === 'cubes') ? lerp(0.6, 1.05, easeOut(span(bar, 8, 9))) : 0;
        this.orchestra.draw(time, pulse);

        //  Out through white, on to the last hit of the track.
        show.post.lens = 1 + easeIn(span(bar, 14.5, 16)) * 6;
        show.post.flashColor = [ 1, 1, 1 ];
        show.post.flash = Math.max(show.post.flash, easeIn(span(bar, 15.4, 16)));
    }

    exit ()
    {
        const boot = this.boot;
        const flyby = this.flyby;

        this.backdrop('');

        boot.layer.setVisible(false);
        flyby.layer.setVisible(false);
        boot.world.camera.fov = 60;

        this.scroller.hide();
        this.orchestra.destroy();
        this.layer.removeAll(true);
        this.current = null;
        this.kicker = null;

        this.show.post.lens = 1;
    }
}
