//  A mesh can glow: its color spreads past its edges, as light does from a
//  lamp, a flame, lava or a laser bolt.
//
//  Call World3D.setGlow once, then Mesh3D.setGlow on each mesh which should
//  glow, or give an emitter a glow. Only those are drawn again, to a small
//  texture, which is blurred and added to the world. What stands in front of
//  a glow hides it: watch the orbs pass behind the columns.
//
//  A mesh which glows usually isn't lit, so it has setLighting(false), and a
//  point light at the same place, to light what is around it. The orbs each
//  have a light which follows them, with Light3D.startFollow.
//
//  The amount a mesh glows can change every frame, at no cost: the tubes on
//  the back wall flicker, and one of them is failing.
//
//  It is each mesh which glows, not the whole world. To bloom everything
//  which is bright, give the World3D a Phaser filter instead.
//
//  G turns the glow on and off. 1, 2 and 3 change how far it spreads.
//  Drag to turn the camera, and use the wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('lava', 'assets/textures/lava.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', [ 'tech-floor.png', 'tech-floor-n.png' ]);
        this.load.image('wall', [ 'tech-wall.png', 'tech-wall-n.png' ]);
        this.load.image('metal', [ 'tech-metal.png', 'tech-metal-n.png' ]);
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x16161e);
        world.setBackgroundColor(0x000000);
        world.setFog(0x000000, 25, 70);

        //  The glow: its strength, how far it spreads, and the size of its texture, as a part of the world's.
        world.setGlow(3, 1.5, 0.25);

        //  The room, with a channel of lava down the middle of the floor.
        world.addPlane(-7, 0, 0, 10, 24, 'floor').setTextureRepeat(5, 12).setReflection(0.15);
        world.addPlane(7, 0, 0, 10, 24, 'floor').setTextureRepeat(5, 12).setReflection(0.15);
        world.addBox(0, 4, -12.25, 24, 8, 0.5, 'wall').setTextureRepeat(6, 2);
        world.addBox(-12.25, 4, 0, 0.5, 8, 24, 'wall').setTextureRepeat(6, 2);
        world.addBox(12.25, 4, 0, 0.5, 8, 24, 'wall').setTextureRepeat(6, 2);
        world.addBox(-2.1, -0.5, 0, 0.2, 1, 24, 'metal').setTextureRepeat(12, 1);
        world.addBox(2.1, -0.5, 0, 0.2, 1, 24, 'metal').setTextureRepeat(12, 1);

        //  The lava isn't lit, and glows. Its texture scrolls in update.
        this.lava = world.addPlane(0, -0.4, 0, 4, 24, 'lava').setTextureRepeat(1, 6).setLighting(false).setGlow(0.7);

        world.addLight(0, 0.6, -6, 9, 0xff5010, 1.6);
        world.addLight(0, 0.6, 6, 9, 0xff5010, 1.6);

        //  Neon tubes on the back wall. Each is a box which isn't lit, and glows, with a light in front of it.
        const colors = [ 0xff2080, 0x20c0ff, 0xffd020, 0x40ff80 ];

        this.tubes = colors.map((color, i) =>
        {
            const x = -9 + i * 6;
            const tube = world.addBox(x, 5.5, -11.9, 3.6, 0.22, 0.22).setLighting(false).setTint(color).setGlow(1);
            const light = world.addLight(x, 5.5, -10.4, 9, color, 2.4);

            return { tube: tube, light: light, color: color };
        });

        //  Columns, to pass in front of the glow.
        for (let i = 0; i < 4; i++)
        {
            world.addCylinder(-8 + (i % 2) * 16, 4, -5 + Math.floor(i / 2) * 8, 0.7, 8, 'metal', null, 16).setTextureRepeat(3, 4);
        }

        //  The orbs: a ball which glows, a flare on top of it, and a light which follows it.
        this.orbs = [ 0xb040ff, 0x40ffb0, 0xff6030 ].map(color =>
        {
            const orb = world.addSphere(0, 2, 0, 0.3, null, null, 12).setLighting(false).setTint(color).setGlow(1);

            world.addLight(0, 0, 0, 9, color, 2.2).startFollow(orb);

            return orb;
        });

        //  A fire on each side, from an emitter which glows.
        [ -5.5, 5.5 ].forEach(x =>
        {
            world.addCylinder(x, 0.5, 3, 0.8, 1, 'metal', null, 12);

            world.addParticles(x, 1.1, 3, 'flares', {
                frame: 'yellow',
                lifespan: { min: 500, max: 900 },
                frequency: 25,
                speed: { min: 1, max: 2.4 },
                spread: 16,
                zone: { x: 0.8, y: 0, z: 0.8 },
                size: { start: 0.9, end: 0.1 },
                alpha: { start: 0.9, end: 0 },
                tint: { start: 0xffe0a0, end: 0xff3000 },
                blendMode: 'ADD',
                glow: 0.8,
                maxParticles: 60
            });

            world.addLight(x, 2, 3, 8, 0xff8030, 1.8);
        });

        world.camera.setPosition(0, 5, 16);

        world.createOrbitControl({ target: { x: 0, y: 2.5, z: -2 }, minPitch: 0.02, minDistance: 4, maxDistance: 26, lerp: 0.12 });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.glowing = true;
        this.spread = 1.5;

        this.input.keyboard.on('keydown-G', () =>
        {
            this.glowing = !this.glowing;

            //  A strength of 0 turns the glow off, and keeps its textures.
            world.glowStrength = (this.glowing) ? 3 : 0;
        });

        [ 'ONE', 'TWO', 'THREE' ].forEach((key, i) =>
        {
            this.input.keyboard.on('keydown-' + key, () =>
            {
                this.spread = [ 0.5, 1.5, 2 ][i];

                world.glowSize = this.spread;
            });
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time)
    {
        this.lava.setTextureScroll(Math.sin(time / 4000) * 0.1, time / 9000);
        this.lava.setGlow(0.6 + Math.sin(time / 700) * 0.15);

        this.tubes.forEach((entry, i) =>
        {
            //  The last tube is failing: it cuts out. The others shimmer.
            let level = 0.9 + Math.sin(time / 90 + i * 2) * 0.1;

            if (i === 3 && Math.sin(time / 173) + Math.sin(time / 61) > 1.2)
            {
                level = 0.08;
            }

            const color = Phaser.Display.Color.IntegerToColor(entry.color).darken(Math.round((1 - level) * 60)).color;

            entry.tube.setGlow(level).setTint(color);
            entry.light.setIntensity(2.4 * level);
        });

        this.orbs.forEach((orb, i) =>
        {
            const t = time / (1500 + i * 420) + i * 2.1;

            orb.setPosition(Math.sin(t) * 9.5, 2.2 + Math.sin(t * 2.3) * 1.2, -2 + Math.cos(t * 0.8) * 7);
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Glow (G): ${(this.glowing) ? 'on' : 'off'}. Spread (1, 2, 3): ${this.spread}`,
            `Draw calls: ${this.world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
