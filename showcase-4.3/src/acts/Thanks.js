import { W, H, COLORS, FONT, hex, span, easeOut, easeInOut, lerp } from '../config.js';
import { Act } from '../Act.js';
import { display } from '../ui.js';

//  The quiet passage, 6 bars: the Earth at night, a small rocket going around it,
//  and a thank you to everyone who has made something with Phaser since 2013.
export class Thanks extends Act
{
    build ()
    {
        const scene = this.scene;

        this.layer = scene.add.layer().setVisible(false).setDepth(5);

        //  The Earth is a World3D of its own, on the right of the screen. The space around it is see-through.
        //  It is wider than it is high, so that the rocket can be seen all the way around: at the far left
        //  of its orbit it is about 600 pixels left of the middle of the Earth.
        const world = scene.add.world3D(1500, 560, 1500, 1060);

        world.setGlow(1.5, 1.3);
        world.camera.setPerspective(40, 0.1, 100);
        world.camera.setPosition(0, 1.6, 9.6).lookAt(0, 0, 0);

        world.addBillboard(0, 0, -2.5, 'flares', 'blue').setOrigin(0.5, 0.5).setSize(13.5, 13.5).setLighting(false).setBlendMode('ADD').setAlpha(0.55);

        //  The map is of the Earth at night, so it isn't lit: the cities are its light, and they glow.
        this.globe = world.addSphere(0, 0, 0, 3, 'earth', null, 48).setLighting(false).setGlow(0.55);
        this.globe.rotationZ = 0.41;

        //  The rocket: a cylinder, a cone and an engine, in a container which is aimed along its orbit.
        this.ship = world.addContainer(0, 0, 4);

        this.ship.add([
            world.addCylinder(0, 0, 0, 0.075, 0.36, null, null, 10).setRotation(-Math.PI / 2, 0, 0).setLighting(false).setTint(0xf0c8f8),
            world.addMesh(0, 0, -0.28, 'cone8').setSize(0.15, 0.22, 0.15).setRotation(-Math.PI / 2, 0, 0).setLighting(false).setTint(COLORS.pink),
            world.addSphere(0, 0, 0.2, 0.07, null, null, 8).setLighting(false).setTint(0xffb050).setGlow(1)
        ]);

        const trail = world.addParticles(0, 0, 0, 'flares', {
            frame: 'white',
            lifespan: { min: 500, max: 900 },
            frequency: 16,
            speed: { min: 0, max: 0.12 },
            spread: 180,
            size: { start: 0.34, end: 0.02 },
            alpha: { start: 0.9, end: 0 },
            tint: { start: 0xfff2b0, end: 0xff3ea5 },
            blendMode: 'ADD',
            glow: 0.8,
            maxParticles: 120
        });

        trail.startFollow(this.ship, 0, 0, 0.24);

        world.setVisible(false);

        this.world = world;
        this.layer.add(world);
    }

    warm (on)
    {
        this.layer.setVisible(on);
        this.world.setVisible(on);
    }

    enter ()
    {
        const scene = this.scene;
        const show = this.show;
        const layer = this.layer;

        show.post.fade = 1;
        show.post.vignette = 0.75;
        show.post.grain = 0.05;
        show.code.clear().hide();

        this.sky = scene.add.sky([ 0x020108, 0x070418, 0x120a2c, 0x070418, 0x020108 ]).setBandHeight(30).setDepth(-2);
        this.stars = this.sky.addStars({ count: 900, layers: 4, size: 3, farSize: 1, speedX: -6, farAlpha: 0.3, color: 0xffffff, farColor: 0x9fd8ff });
        layer.add(this.sky);

        this.world.setVisible(true).setDepth(0);

        this.texts = [];

        const say = (y, string, size, family, color = '#ffffff') =>
        {
            const text = scene.add.text(120, y, string, { fontFamily: family, fontSize: size, color, lineSpacing: 12, padding: { x: 6, y: 8 } }).setDepth(10).setAlpha(0);

            text.setShadow(0, 4, 'rgba(2,1,8,0.9)', 16, false, true);
            text.y = y + 24;

            scene.tweens.add({ targets: text, y, alpha: 1, duration: 900, ease: 'Cubic.easeOut' });

            layer.add(text);
            this.texts.push(text);

            return text;
        };

        this.at(0.3, () => say(190, 'Phaser turned 13 this year', 54, FONT.light));

        this.at(1.25, () =>
        {
            say(300, 'To everyone who ever typed', 54, FONT.light);
            this.type('this.add.sprite(400, 300, \'player\');', 1.5, 2.5);
        });

        this.at(2.75, () => say(410, 'who shipped a game, filed a bug, fixed one,\nwrote a tutorial, or answered a stranger\nat three in the morning:', 40, FONT.light, '#cfc8ee'));

        this.at(4, () =>
        {
            const thanks = display(scene, 108, 730, 'THANK YOU', 170, [ '#ffffff', hex(COLORS.gold), hex(COLORS.pink) ]).setOrigin(0, 0.5).setDepth(10).setAlpha(0).setScale(0.94);

            thanks.setShadow(0, 8, 'rgba(2,1,8,0.9)', 30, false, true);

            scene.tweens.add({ targets: thanks, alpha: 1, scale: 1, duration: 1100, ease: 'Cubic.easeOut' });

            layer.add(thanks);
            this.texts.push(thanks);

            show.post.hit(0.25, COLORS.gold);
        });

        this.at(5, () =>
        {
            show.code.hide();
            say(880, 'This one is for you', 46, FONT.light, hex(COLORS.cyan));
        });

        this.at(5.5, () => show.sfx('whoosh', { volume: 0.5, rate: 0.7 }));
    }

    update (bar)
    {
        const show = this.show;
        const time = show.now;
        const ship = this.ship;

        //  The Earth turns, and the camera leans with the pointer.
        this.globe.rotationY = time * 0.16 + 2.2;

        const angle = time * 0.75;
        const next = angle + 0.06;

        ship.setPosition(Math.cos(angle) * 3.9, 0.5 + Math.sin(angle * 0.5) * 0.9, Math.sin(angle) * 3.9);
        ship.lookAt(Math.cos(next) * 3.9, 0.5 + Math.sin(next * 0.5) * 0.9, Math.sin(next) * 3.9);

        this.world.camera.setPosition(show.pointer.x * 0.9, 1.6 - show.pointer.y * 0.6, lerp(10.4, 9.2, easeOut(span(bar, 0, 6))));
        this.world.camera.lookAt(0, 0, 0);

        //  In from black, and out through white, into the last run.
        show.post.fade = 1 - easeInOut(span(bar, 0, 0.9));
        show.post.flashColor = [ 1, 1, 1 ];
        show.post.flash = Math.max(show.post.flash, easeInOut(span(bar, 5.55, 6)));
        show.post.lens = 1 + easeInOut(span(bar, 5.3, 6)) * 5;
    }

    exit ()
    {
        const show = this.show;

        show.post.vignette = 0.55;
        show.post.grain = 0.035;
        show.post.lens = 1;
        show.post.fade = 0;

        this.world.setVisible(false);
        this.layer.remove(this.world);
        this.layer.removeAll(true);
        this.layer.add(this.world);
    }
}
