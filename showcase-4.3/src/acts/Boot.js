import { W, H, COLORS, FONT, hex, clamp, span, easeOut, easeInOut, smooth, lerp } from '../config.js';
import { Act } from '../Act.js';
import { Orchestra } from '../Orchestra.js';
import { display, label, slam, fadeOut } from '../ui.js';

const CUBES = 700;

//  Where the logo is while the lights light it, and the colors of the lights.
const LIT_Y = 530;
const SPOT_COLORS = [ COLORS.cyan, COLORS.pink, COLORS.gold ];
const PALETTE = [ COLORS.cyan, COLORS.pink, COLORS.gold, COLORS.purple, COLORS.blue, 0xffffff ];

//  The build of the track, 21 bars: the show writes itself, a line of code at a time.
//  A game boots, then a Sky, the logo lit by moving lights, a circle, a machine of shapes, and at last a World3D.
export class Boot extends Act
{
    build ()
    {
        const scene = this.scene;

        this.layer = scene.add.layer().setVisible(false);

        //  The World3D for the cubes is made now, so its shaders are ready when it is needed.
        const world = scene.add.world3D(W / 2, H / 2, W, H);

        world.setAmbientColor(0x1c1a30);
        world.setDirectionalLight(-0.4, -1, -0.5, 0xffe6c8, 0.55);
        world.setGlow(1.6, 1.3);
        world.camera.setPosition(0, 1.4, 8).lookAt(0, 0, 0);

        this.cube = world.addBox(0, 0, 0, 2.4, 2.4, 2.4, 'stone').setVisible(false);

        this.lights = [
            world.addLight(4, 1, 0, 12, COLORS.cyan, 1.5),
            world.addLight(-4, 1, 0, 12, COLORS.pink, 1.5),
            world.addLight(0, 4, 0, 10, COLORS.gold, 1)
        ];

        this.lamps = this.lights.map((light, i) =>
            world.addSphere(0, 0, 0, 0.14, null, null, 8).setLighting(false).setTint([ COLORS.cyan, COLORS.pink, COLORS.gold ][i]).setGlow(1).setVisible(false));

        //  The swarm: small cubes, each on an orbit of its own.
        this.swarm = [];

        for (let i = 0; i < CUBES; i++)
        {
            const size = 0.16 + Math.random() * 0.34;
            const glows = (i % 4 === 0);
            const mesh = world.addBox(0, 0, 0, size, size, size, (glows) ? null : 'stone').setVisible(false);

            mesh.setTint(PALETTE[i % PALETTE.length]);

            if (glows)
            {
                mesh.setLighting(false).setGlow(0.8);
            }

            this.swarm.push({
                mesh,
                radius: 3.2 + Math.pow(Math.random(), 0.8) * 5.4,
                angle: Math.random() * Math.PI * 2,
                height: (Math.random() - 0.5) * 4.4,
                speed: 0.25 + Math.random() * 0.6,
                spin: (Math.random() - 0.5) * 4
            });
        }

        world.setVisible(false);

        this.world = world;
        this.layer.add(world);

        //  The lights which light the logo, from its normal map. They are the Scene's, so they are
        //  kept hidden until they are needed. The last of them follows the pointer.
        this.spots = SPOT_COLORS.map(color =>
            scene.lights.addLight(W / 2, 430, 420, color, 3.4, 45).setVisible(false));

        //  A lit logo, so its shader is ready when the logo is lit. It isn't in the layer, which is
        //  emptied each time the act ends.
        this.warmLogo = scene.add.image(W / 2, 430, 'logo').setLighting(true).setVisible(false);
    }

    warm (on)
    {
        this.layer.setVisible(on);
        this.world.setVisible(on);
        this.cube.setVisible(on);
        this.warmLogo.setVisible(on);
        this.spots.forEach(spot => spot.setVisible(on));
    }

    enter ()
    {
        const scene = this.scene;
        const show = this.show;
        const layer = this.layer;

        show.post.scan = 0.22;
        show.post.fade = 0;
        show.code.show();

        //  The Sky, which drops in a band at a time.
        this.sky = scene.add.sky('sunset').setBandHeight(20).setVisible(false);
        this.stars = this.sky.addStars({ count: 800, layers: 4, size: 3, farSize: 1, speedX: -14, farAlpha: 0.3, farColor: 0xa8d8ff });
        layer.add(this.sky);
        layer.sendToBack(this.sky);

        this.orchestra = new Orchestra(scene).setPosition(W / 2, H / 2 - 20);
        this.orchestra.open = 0;
        layer.add(this.orchestra.graphics);

        //  Three shapes, each drawn inside the one quad which holds it. They are drawn again every frame.
        this.circle = scene.add.graphics().setVisible(false);
        layer.add(this.circle);

        this.quadLabels = [ 0, 1, 2 ].map(i =>
            label(scene, 480 + i * 480, 762, '2 TRIANGLES', 30, hex(COLORS.gold), FONT.monoBold).setVisible(false));

        this.quadNote = label(scene, W / 2, 838, 'A stroked circle of radius 32 used to be 398 of them', 34).setVisible(false);

        layer.add(this.quadLabels);
        layer.add(this.quadNote);

        this.logo = scene.add.image(W / 2, 430, 'logo').setScale(1.3).setLighting(true).setVisible(false);
        layer.add(this.logo);

        //  A flare where each light is, so you can see what is lighting the logo.
        this.flares = SPOT_COLORS.map(color => scene.add.image(0, 0, 'flares', 'white').setTint(color).setBlendMode('ADD').setScale(0.6).setVisible(false));
        layer.add(this.flares);

        //  The ambient light of the Scene is dimmed while the logo is lit, and put back after.
        const ambient = scene.lights.ambientColor;

        this.ambient = [ ambient.r, ambient.g, ambient.b ];

        this.stat = label(scene, W - 88, 88, '', 22, '#ffffff', FONT.mono).setOrigin(1, 0.5).setAlpha(0.7);
        layer.add(this.stat);

        layer.bringToTop(this.world);

        this.world.setVisible(false);
        this.cube.setVisible(false);
        this.lamps.forEach(lamp => lamp.setVisible(false));
        this.swarm.forEach(item => item.mesh.setVisible(false));

        this.cues = [];

        //  Bar 0: a game.
        this.at(0.1, () => this.type('const game = new Phaser.Game({ type: Phaser.WEBGL });', 0.12, 0.92));

        this.at(1, () =>
        {
            show.post.hit(0.9);
            show.post.kick(0.5);

            this.shout = slam(scene, display(scene, W / 2, 470, 'THIS IS NOT A VIDEO', 118, [ '#ffffff', hex(COLORS.cyan) ]));
            this.shoutSub = label(scene, W / 2, 600, 'It\'s Phaser 4.3, running live in your browser', 40).setAlpha(0);

            layer.add([ this.shout, this.shoutSub ]);
            scene.tweens.add({ targets: this.shoutSub, alpha: 1, duration: 500, delay: 500 });
        });

        this.at(3.1, () => fadeOut(scene, [ this.shout, this.shoutSub ], 400));

        //  Bar 5: the Sky.
        this.at(3.4, () => this.type('this.add.sky(\'sunset\').addStars({ count: 800 });', 3.4, 4.9));

        this.at(5, () =>
        {
            show.post.hit(0.5, COLORS.pink);
            show.post.scan = 0;
            this.sky.setVisible(true);
            show.caption.set('SKY', 'The raster bars of the 16-bit days, in one Game Object', { color: COLORS.gold });
        });

        //  Bar 7: the logo, in the dark, lit only by three moving lights and its normal map.
        this.at(5.8, () => this.type('this.add.image(960, 430, \'phaser4\').setLighting(true);', 5.8, 6.9));

        this.at(7, () =>
        {
            scene.lights.setAmbientColor(0x0a0814);
            this.spots.forEach(spot => spot.setVisible(true));

            //  Lower and smaller than where it lands, to clear the caption.
            this.logo.setPosition(W / 2, LIT_Y).setScale(1.1).setVisible(true);
            show.caption.set('LIGHTS', 'Normal maps and real-time lights, on any sprite', { color: COLORS.pink });
            show.post.kick(0.3);
        });

        this.at(7.6, () => this.type('this.lights.addLight(pointer.x, pointer.y, 420, 0xffc94d);', 7.6, 8.9));

        //  Bar 9: the lights come up, and the logo lands.
        this.at(9, () =>
        {
            show.post.hit(0.8);
            show.caption.clear();
            scene.cameras.main.shake(260, 0.012);
            this.lightsOff();
            this.logo.setLighting(false).setPosition(W / 2, 430).setScale(1.3 * 1.25);
            scene.tweens.add({ targets: this.logo, scale: 1.3, duration: 200, ease: 'Expo.easeIn' });
            show.sfx('whoosh', { volume: 0.4 });
        });

        //  Bar 11: a circle, and how round it is.
        this.at(9.9, () => this.type('this.add.circle(960, 520, 300, 0xff3ea5);', 9.9, 10.9));

        this.at(10.9, () => scene.tweens.add({ targets: this.logo, y: -260, alpha: 0, duration: 380, ease: 'Cubic.easeIn' }));

        this.at(11, () =>
        {
            show.post.hit(0.35, COLORS.pink);
            this.circle.setVisible(true);
            show.caption.set('SDF SHAPES', 'Every circle, arc and rounded box is now a single quad', { color: COLORS.pink });
        });

        [ 0, 1, 2 ].forEach(i => this.at(11.15 + i * 0.5, () => slam(scene, this.quadLabels[i].setVisible(true), 160, 1.6)));

        this.at(12.3, () =>
        {
            this.quadNote.setVisible(true).setAlpha(0);
            scene.tweens.add({ targets: this.quadNote, alpha: 0.9, duration: 300 });
        });

        //  Bar 13: the machine.
        this.at(12.1, () => this.type('graphics.lineLinearGradient(8, 0, 0, 600, 0, colors);', 12.1, 12.95));

        this.at(13, () =>
        {
            show.post.hit(0.6, COLORS.cyan);
            show.post.kick(0.4);
            this.quadLabels.forEach(item => item.setVisible(false));
            this.quadNote.setVisible(false);
            this.circle.setVisible(false);
            scene.tweens.add({ targets: this.orchestra, open: 1, duration: 700, ease: 'Back.easeOut' });
            show.caption.set('ONE QUAD EACH', '1,000 stroked circles: 398,000 triangles, now 2,000', { color: COLORS.cyan });
        });

        //  Bar 15: a World3D.
        this.at(14, () => this.type('const world = this.add.world3D(960, 540, 1920, 1080);', 14, 14.95));

        this.at(15, () =>
        {
            show.post.hit(0.8);
            scene.cameras.main.shake(220, 0.008);
            this.world.setVisible(true);
            this.cube.setVisible(true).setScale(0.01);
            this.lamps.forEach(lamp => lamp.setVisible(true));
            scene.tweens.add({ targets: this.cube, scaleX: 1, scaleY: 1, scaleZ: 1, duration: 500, ease: 'Back.easeOut' });
            scene.tweens.add({ targets: this.orchestra, size: 1.5, alpha: 0.55, duration: 900, ease: 'Cubic.easeOut' });
            show.caption.set('WORLD3D', 'A whole 3D world, in a single Game Object', { color: COLORS.gold });
        });

        this.at(16.1, () => this.type('for (let i = 0; i < 700; i++) world.addBox(x, y, z, 1, 1, 1);', 16.1, 16.95));

        this.at(17, () =>
        {
            show.post.hit(0.5, COLORS.gold);
            this.swarm.forEach(item => item.mesh.setVisible(true));
            this.swarmStart = this.show.now;
        });

        //  Bars 18 to 21: the quiet before the drop.
        this.at(18.2, () => this.type('world.camera.lookAt(castle);    //  hold on', 18.2, 19.3));
        this.at(18.5, () => show.caption.clear());
        this.at(19.6, () => show.sfx('whoosh', { volume: 0.7, rate: 0.55 }));
    }

    update (bar, delta)
    {
        const show = this.show;
        const time = show.now;
        const pulse = show.pulse;

        //  The Sky comes down like a blind, a band at a time. It dims while the logo is lit.
        if (this.sky.visible)
        {
            const drop = Math.ceil(easeOut(span(bar, 5, 5.9)) * 54) / 54;
            const dim = (bar < 9) ? easeOut(span(bar, 7, 7.25)) * 0.72 : 0;

            this.sky.setScale(1, Math.max(0.02, drop));
            this.sky.setAlpha((1 - span(bar, 17.5, 20) * 0.75) * (1 - dim));
            this.stars.speedX = -14 - span(bar, 17, 21) * 300;
        }

        //  The lights swing in from either side, then circle the logo. The gold one leans to the pointer.
        if (this.spots[0].visible && this.logo.visible)
        {
            const come = easeOut(span(bar, 7, 7.6));

            this.spots.forEach((spot, i) =>
            {
                const angle = time * (1.5 + i * 0.35) + i * 2.1;
                const x = W / 2 + Math.cos(angle) * 600 * come + (1 - come) * (i % 2 ? 1500 : -1500);
                const y = LIT_Y + Math.sin(angle * 1.3) * 190 * come;

                if (i === 2)
                {
                    spot.x = x + show.pointer.x * 520;
                    spot.y = y + show.pointer.y * 300;
                }
                else
                {
                    spot.x = x;
                    spot.y = y;
                }

                spot.intensity = 3.4 * come;

                this.flares[i].setPosition(spot.x, spot.y).setVisible(true).setScale(0.85 + pulse * 0.15);
            });
        }

        //  The logo swells on the beat.
        if (this.logo.visible && bar > 9.2 && bar < 10.9)
        {
            this.logo.setScale(1.3 * (1 + pulse * 0.035));
        }

        //  A ring, an arc and a rounded box, and around each the quad it is drawn in: two triangles.
        if (this.circle.visible)
        {
            const g = this.circle;

            g.clear();

            for (let i = 0; i < 3; i++)
            {
                const appear = easeOut(span(bar, 11 + i * 0.5, 11.3 + i * 0.5));

                if (appear <= 0)
                {
                    continue;
                }

                const x = 480 + i * 480;
                const y = 540;
                const r = (150 + Math.sin(time * 2.4 + i * 2) * 28) * appear;
                let halfWidth = r + 12;
                let halfHeight = r + 12;

                if (i === 0)
                {
                    g.lineLinearGradient(30, x - r, y, x + r, y, [ COLORS.pink, COLORS.gold ]);
                    g.strokeCircle(x, y, r - 15);
                }
                else if (i === 1)
                {
                    g.lineStyle(36, COLORS.cyan, 1);
                    g.beginPath();
                    g.arc(x, y, r - 18, time * 1.6, time * 1.6 + 4.2);
                    g.strokePath();
                }
                else
                {
                    halfHeight = r * 0.72 + 12;

                    g.fillLinearGradient(x - r, y - r, x + r, y + r, [ COLORS.purple, COLORS.pink, COLORS.gold ]);
                    g.fillRoundedRect(x - r, y - r * 0.72, r * 2, r * 1.44, r * 0.42);
                }

                g.lineStyle(2, 0xffffff, 0.8 * appear);
                g.strokeRect(x - halfWidth, y - halfHeight, halfWidth * 2, halfHeight * 2);
                g.lineBetween(x - halfWidth, y + halfHeight, x + halfWidth, y - halfHeight);
            }
        }

        this.orchestra.draw(time, pulse);

        //  The cube, its three lights, and the swarm.
        if (this.world.visible)
        {
            const camera = this.world.camera;
            const dive = easeInOut(span(bar, 18.4, 21));

            this.cube.rotationY = time * 0.7;
            this.cube.rotationX = time * 0.45;

            this.lights.forEach((light, i) =>
            {
                const angle = time * (1.1 + i * 0.3) + i * 2.1;
                const x = Math.cos(angle) * 3.4;
                const y = Math.sin(angle * 0.7 + i) * 2;
                const z = Math.sin(angle) * 3.4;

                light.setPosition(x, y, z);
                this.lamps[i].setPosition(x, y, z);
            });

            if (this.swarmStart !== undefined)
            {
                const age = time - this.swarmStart;
                const spread = easeOut(age / 1.6);
                const rush = 1 + dive * 5;

                this.swarm.forEach(item =>
                {
                    const angle = item.angle + age * item.speed * rush;
                    const radius = item.radius * spread * (1 - dive * 0.55);

                    item.mesh.setPosition(Math.cos(angle) * radius, item.height * spread * (1 - dive * 0.7), Math.sin(angle) * radius);
                    item.mesh.rotationY = age * item.spin;
                    item.mesh.rotationX = age * item.spin * 0.7;
                });

                this.stat.setText(CUBES + ' cubes, ' + this.world.drawCalls + ' draw calls');
            }

            //  The camera circles, leans with the pointer, and at the end dives at the cube.
            const orbit = time * 0.25;
            const distance = lerp(11, 1.7, dive);

            camera.fov = lerp(60, 110, easeInOut(span(bar, 19.8, 21)));
            camera.setPosition(Math.sin(orbit) * distance + show.pointer.x * 0.8, 2.6 - dive * 2.4 - show.pointer.y * 0.5, Math.cos(orbit) * distance);
            camera.lookAt(0, 0, 0);

            show.post.lens = 1 + dive * 6;
            show.post.flash = Math.max(show.post.flash, easeInOut(span(bar, 20.55, 21)));
            show.post.flashColor = [ 1, 1, 1 ];
        }
        else if (this.orchestra.open > 0)
        {
            this.stat.setText(this.orchestra.shapes + ' shapes, ' + 'drawn every frame');
        }
    }

    //  Hides the logo's lights, and gives the Scene back its ambient light.
    lightsOff ()
    {
        this.spots.forEach(spot => spot.setVisible(false));

        if (this.flares)
        {
            this.flares.forEach(flare => flare.setVisible(false));
        }

        if (this.ambient)
        {
            this.scene.lights.ambientColor.set(this.ambient[0], this.ambient[1], this.ambient[2]);
        }
    }

    exit ()
    {
        const show = this.show;

        this.lightsOff();
        show.post.lens = 1;
        show.post.scan = 0;
        show.caption.clear();

        this.world.setVisible(false);
        this.layer.remove(this.world);
        this.orchestra.destroy();
        this.layer.removeAll(true);
        this.layer.add(this.world);
        this.swarmStart = undefined;
    }
}
