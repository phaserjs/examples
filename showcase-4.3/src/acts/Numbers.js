import { W, H, COLORS, FONT, hex, span, easeOut, easeInOut, lerp } from '../config.js';
import { Act } from '../Act.js';
import { Orchestra } from '../Orchestra.js';
import { display, slam } from '../ui.js';

const BODIES = 2000;
const CIRCLES_X = 40;
const CIRCLES_Y = 25;
const TILES_X = 80;
const TILES_Y = 50;
const LIGHTS = 12;
const PALETTE = [ COLORS.cyan, COLORS.pink, COLORS.gold, COLORS.purple, COLORS.blue, 0xffffff ];

//  The second run of the track, 15 bars: what got faster in 4.3. Each number has the thing it
//  measures running behind it, at the size it was measured at: 2000 bodies which all collide with
//  each other, 1000 stroked circles, 4000 lit Images under 12 lights.
export class Numbers extends Act
{
    build ()
    {
        const scene = this.scene;

        this.layer = scene.add.layer().setVisible(false).setDepth(5);

        //  2000 Arcade Physics bodies, in a Group which collides with itself.
        const canvas = scene.textures.createCanvas('dot', 32, 32);
        const context = canvas.getContext();

        context.fillStyle = '#ffffff';
        context.beginPath();
        context.arc(16, 16, 15, 0, Math.PI * 2);
        context.fill();
        canvas.refresh();

        this.arcadeLayer = scene.add.layer().setVisible(false);
        this.bodies = scene.physics.add.group({ classType: Phaser.Physics.Arcade.Image });

        for (let i = 0; i < BODIES; i++)
        {
            const dot = this.bodies.create(30 + Math.random() * (W - 60), 30 + Math.random() * (H - 60), 'dot');
            const angle = Math.random() * Math.PI * 2;
            const speed = 60 + Math.random() * 220;

            dot.setScale(0.32 + Math.random() * 0.5).setTint(PALETTE[i % PALETTE.length]);
            dot.setCircle(15, 1, 1).setBounce(1).setCollideWorldBounds(true);
            dot.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);

            this.arcadeLayer.add(dot);
        }

        scene.physics.add.collider(this.bodies, this.bodies);
        scene.physics.world.pause();

        //  4000 Images, each a piece of one wall of stone, which the Lights of the Scene light.
        const texture = scene.textures.get('stone');

        for (let y = 0; y < 16; y++)
        {
            for (let x = 0; x < 16; x++)
            {
                texture.add('tile' + (y * 16 + x), 0, x * 64, y * 64, 64, 64);
            }
        }

        this.tilesLayer = scene.add.layer().setVisible(false);

        const tileWidth = W / TILES_X;
        const tileHeight = H / TILES_Y;

        for (let y = 0; y < TILES_Y; y++)
        {
            for (let x = 0; x < TILES_X; x++)
            {
                const tile = scene.add.image((x + 0.5) * tileWidth, (y + 0.5) * tileHeight, 'stone', 'tile' + ((y % 16) * 16 + (x % 16)));

                tile.setDisplaySize(tileWidth + 0.5, tileHeight + 0.5).setLighting(true);

                this.tilesLayer.add(tile);
            }
        }

        scene.lights.enable().setAmbientColor(0x241c34);

        this.lights = [];

        for (let i = 0; i < LIGHTS; i++)
        {
            this.lights.push(scene.lights.addLight(W / 2, H / 2, 460, PALETTE[i % 5], 2.4, 70).setVisible(false));
        }

        this.segment = null;
    }

    warm (on)
    {
        this.arcadeLayer.setVisible(on);
        this.tilesLayer.setVisible(on);
        this.lights.forEach(light => light.setVisible(on));
    }

    //  Puts a number on screen: what it is about, the number, a line which says what was measured,
    //  and what it took before and takes now.
    card (kicker, big, line, before, now, color, bigSize = 380)
    {
        const scene = this.scene;
        const items = this.items;
        const add = (item, delay) =>
        {
            const home = item.x;

            item.setDepth(10).setAlpha(0);
            item.x = home - 70;
            scene.tweens.add({ targets: item, x: home, alpha: item.homeAlpha ?? 1, duration: 300, delay, ease: 'Cubic.easeOut' });

            this.layer.add(item);
            items.push(item);

            return item;
        };

        const shadow = item => item.setShadow(0, 4, 'rgba(5,3,12,0.9)', 14, false, true);

        add(shadow(scene.add.text(116, 208, kicker, { fontFamily: FONT.monoBold, fontSize: 40, color: hex(color), padding: { x: 6, y: 6 } })), 0);

        const number = display(scene, 96, 250, big, bigSize, [ '#ffffff', '#ffffff', hex(color) ]).setOrigin(0, 0).setDepth(10);

        number.setShadow(0, 12, 'rgba(5,3,12,0.85)', 36, false, true);
        this.layer.add(number);
        items.push(number);
        slam(scene, number, 200, 1.5);

        const top = 250 + bigSize * 1.12 + 40;

        add(shadow(scene.add.text(116, top, line, { fontFamily: FONT.light, fontSize: 40, color: '#ffffff', padding: { x: 6, y: 6 } })), 120);

        if (before)
        {
            const was = scene.add.text(116, top + 82, 'BEFORE  ' + before, { fontFamily: FONT.mono, fontSize: 40, color: '#ffffff', padding: { x: 6, y: 6 } });

            was.homeAlpha = 0.6;
            add(shadow(was), 220);

            //  A line struck through what it took before.
            const strike = scene.add.rectangle(116 + 8 * 24.1, top + 82 + 31, was.width - 8 * 24.1 - 6, 4, COLORS.pink).setOrigin(0, 0.5);

            add(strike, 420);

            add(shadow(scene.add.text(116, top + 144, 'NOW     ' + now, { fontFamily: FONT.monoBold, fontSize: 40, color: hex(COLORS.gold), padding: { x: 6, y: 6 } })), 320);
        }

        this.show.post.hit(0.5, color);
        this.show.post.kick(0.3);
    }

    clearItems ()
    {
        this.items.forEach(item => item.destroy());
        this.items = [];
    }

    //  Ends whatever is running behind the numbers.
    endSegment ()
    {
        const scene = this.scene;

        this.clearItems();

        this.arcadeLayer.setVisible(false);
        this.tilesLayer.setVisible(false);
        this.lights.forEach(light => light.setVisible(false));
        this.circles.clear();
        this.scrim.setVisible(true);

        scene.physics.world.pause();

        if (this.emitter)
        {
            this.emitter.stop();
        }

        this.segment = null;
    }

    enter ()
    {
        const scene = this.scene;
        const show = this.show;
        const layer = this.layer;

        show.post.fade = 0;
        show.post.vignette = 0.5;
        show.code.hide();

        this.items = [];

        //  The 1000 circles, drawn again each frame. Each is one quad.
        this.circles = scene.add.graphics().setDepth(0);
        layer.add(this.circles);

        //  A shade behind the type, so that it reads over whatever is running.
        this.scrim = scene.add.graphics().setDepth(5);
        this.scrim.fillLinearGradient(0, 0, 1500, 0, [ { color: COLORS.ink, alpha: 0.9 }, { color: COLORS.ink, alpha: 0.72, offset: 0.5 }, { color: COLORS.ink, alpha: 0 } ]);
        this.scrim.fillRect(0, 0, 1500, H);
        layer.add(this.scrim);

        this.orchestra = new Orchestra(scene);
        this.orchestra.setPosition(1500, H / 2);
        this.orchestra.size = 0.78;
        this.orchestra.alpha = 0;
        this.orchestra.graphics.setDepth(1);
        layer.add(this.orchestra.graphics);

        //  A fountain of particles.
        this.emitter = scene.add.particles(1560, H + 40, 'flares', {
            frame: [ 'blue', 'red', 'yellow', 'white', 'green' ],
            lifespan: { min: 1400, max: 2600 },
            speed: { min: 700, max: 1500 },
            angle: { min: 250, max: 290 },
            gravityY: 1100,
            scale: { start: 0.5, end: 0.05 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            quantity: 24,
            frequency: 16,
            emitting: false
        }).setDepth(1);

        layer.add(this.emitter);

        //  The Phaser character, who has seen every one of these releases.
        this.dude = scene.add.image(1580, H + 900, 'dude-wave').setOrigin(0.5, 1).setDepth(6).setScale(1.1);
        layer.add(this.dude);

        //  Bar 0: the last bar of the breath before the run.
        this.at(0, () =>
        {
            this.scrim.setVisible(false);

            const line = display(scene, W / 2, H / 2, 'AND IT GOT FASTER', 130, [ '#ffffff', hex(COLORS.cyan) ]).setDepth(10);

            layer.add(line);
            this.items.push(line);
            slam(scene, line, 300, 2.2);
        });

        //  Bar 1: Arcade Physics.
        this.at(1, () =>
        {
            this.endSegment();
            this.segment = 'arcade';
            this.arcadeLayer.setVisible(true);
            scene.physics.world.resume();

            this.card('ARCADE PHYSICS', '32×', '2,000 bodies, all colliding with each other, live', '29.85 ms', '0.92 ms', COLORS.cyan);
        });

        //  Bar 3: the shapes drawn with signed distance fields.
        this.at(3, () =>
        {
            this.endSegment();
            this.segment = 'circles';

            this.card('GRAPHICS', '8×', '1,000 stroked circles in one draw call, not 25', '11.7 ms   398,000 triangles', '1.4 ms   2,000 triangles', COLORS.pink);
        });

        //  Bar 5: lights.
        this.at(5, () =>
        {
            this.endSegment();
            this.segment = 'lights';
            this.tilesLayer.setVisible(true);
            this.lights.forEach(light => light.setVisible(true));

            this.card('LIGHTS', '4×', '4,000 lit sprites under 12 lights, whole frame', '34.3 ms', '8.6 ms', COLORS.gold);
        });

        //  Bar 7: three more, one on each half bar.
        this.at(7, () =>
        {
            this.endSegment();
            this.segment = 'list';
            this.scrim.setVisible(false);
            this.emitter.start();
        });

        [
            [ 7, '6.5×', 'FASTER TO DESTROY 20,000 SPRITES', COLORS.cyan ],
            [ 7.5, '6×', 'FASTER POOLS OF PHYSICS BODIES', COLORS.pink ],
            [ 8, '2×', 'FASTER PARTICLES', COLORS.gold ],
            [ 8.5, '2×', 'FASTER FILLED SHAPES', COLORS.purple ]
        ].forEach(([ bar, number, text, color ], i) =>
        {
            this.at(bar, () =>
            {
                const y = 250 + i * 190;
                const big = display(scene, 110, y, number, 150, [ '#ffffff', hex(color) ]).setOrigin(0, 0.5).setDepth(10);
                const line = scene.add.text(520, y, text, { fontFamily: FONT.light, fontSize: 46, color: '#ffffff', padding: { x: 6, y: 6 } }).setOrigin(0, 0.5).setDepth(10);

                line.setShadow(0, 4, 'rgba(5,3,12,0.9)', 14, false, true);

                layer.add([ big, line ]);
                this.items.push(big, line);
                slam(scene, big, 160, 1.8);
                slam(scene, line, 200, 1.2);

                show.post.hit(0.35, color);
                scene.cameras.main.shake(120, 0.004);
            });
        });

        //  Bar 9: the size of the release, counted up.
        this.at(9, () =>
        {
            this.endSegment();
            this.segment = 'counts';
            this.scrim.setVisible(false);
            this.countStart = show.now;

            this.counts = [ [ 174, 'FIXES', COLORS.pink ], [ 32, 'NEW FEATURES', COLORS.cyan ], [ 34, 'CHANGES', COLORS.gold ] ].map(([ total, text, color ], i) =>
            {
                const y = 300 + i * 240;
                const number = display(scene, 110, y, String(total), 210, [ '#ffffff', hex(color) ]).setOrigin(0, 0.5).setDepth(10);

                //  Each line sits just past its number at its full count, which can be three digits.
                const lineX = number.x + number.width + 10;

                number.setText('0');

                const line = scene.add.text(lineX, y + 14, text, { fontFamily: FONT.display, fontSize: 84, color: '#ffffff', padding: { x: 6, y: 6 } }).setOrigin(0, 0.5).setDepth(10);

                layer.add([ number, line ]);
                this.items.push(number, line);

                return { total, number, shown: -1 };
            });

            scene.tweens.add({ targets: this.dude, y: H + 60, duration: 700, ease: 'Back.easeOut' });
            show.post.hit(0.5);
        });

        //  Bar 11: what it costs.
        this.at(11, () =>
        {
            this.endSegment();
            this.segment = 'free';
            this.scrim.setVisible(false);

            scene.tweens.add({ targets: this.dude, y: H + 900, duration: 400, ease: 'Cubic.easeIn' });

            const big = display(scene, 110, 400, 'ALL OF IT:\nFREE', 190, [ '#ffffff', hex(COLORS.gold), hex(COLORS.pink) ]).setOrigin(0, 0.5).setAlign('left').setDepth(10);

            big.setLineSpacing(-30);
            layer.add(big);
            this.items.push(big);
            slam(scene, big, 220, 1.6);

            show.post.hit(0.6, COLORS.gold);
        });

        this.at(12, () =>
        {
            const line = scene.add.text(118, 700, 'Open source and MIT licensed,\nas it has been since 2013', { fontFamily: FONT.light, fontSize: 54, color: '#ffffff', lineSpacing: 14, padding: { x: 6, y: 6 } }).setDepth(10);

            layer.add(line);
            this.items.push(line);
            slam(scene, line, 240, 1.2);
        });

        this.at(13, () =>
        {
            this.type('npm install phaser@4.3.0', 13, 14);
        });
    }

    update (bar)
    {
        const scene = this.scene;
        const show = this.show;
        const time = show.now;
        const segment = this.segment;

        if (segment === 'circles')
        {
            const g = this.circles;
            const stepX = W / CIRCLES_X;
            const stepY = H / CIRCLES_Y;

            g.clear();

            for (let j = 0; j < CIRCLES_Y; j++)
            {
                for (let i = 0; i < CIRCLES_X; i++)
                {
                    const wave = Math.sin(time * 2.2 + i * 0.31 + j * 0.23);
                    const x = (i + 0.5) * stepX + Math.sin(time * 0.9 + j * 0.4) * 26;
                    const y = (j + 0.5) * stepY + Math.cos(time * 1.1 + i * 0.3) * 22;

                    g.lineStyle(2.5 + wave * 1.5, PALETTE[(i + j) % 5], 0.55 + wave * 0.35);
                    g.strokeCircle(x, y, 32 + wave * 12);
                }
            }
        }
        else if (segment === 'lights')
        {
            this.lights.forEach((light, i) =>
            {
                light.x = W / 2 + Math.sin(time * (0.5 + i * 0.07) + i * 1.7) * (W * 0.48);
                light.y = H / 2 + Math.cos(time * (0.63 + i * 0.05) + i * 2.3) * (H * 0.46);
                light.intensity = 2 + show.pulse * 0.9;
            });
        }
        else if (segment === 'counts')
        {
            const age = time - this.countStart;

            this.counts.forEach((count, i) =>
            {
                const value = Math.round(count.total * easeOut(span(age, i * 0.35, i * 0.35 + 1.1)));

                if (value !== count.shown)
                {
                    count.shown = value;
                    count.number.setText(String(value));
                }
            });

            this.dude.rotation = Math.sin(time * 3) * 0.03;
        }

        //  The machine of shapes turns behind the last of it.
        this.orchestra.alpha = (segment === 'free') ? easeOut(span(bar, 11, 11.6)) * (1 - easeInOut(span(bar, 14.2, 14.9))) : 0;
        this.orchestra.open = (segment === 'free') ? lerp(0.5, 1, easeOut(span(bar, 11, 12))) : 0;
        this.orchestra.draw(time, show.pulse);

        //  Out to black, for the quiet which follows.
        show.post.fade = easeInOut(span(bar, 14.3, 14.95));
    }

    exit ()
    {
        this.endSegment();

        this.orchestra.destroy();
        this.layer.removeAll(true);

        this.emitter = null;
        this.show.code.hide();
    }
}
