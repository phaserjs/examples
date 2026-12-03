//  A foundry, built over a lake of lava, in code, from the shapes of a World3D.
//
//  - The lava is a plane which isn't lit, and glows. Its texture scrolls.
//  - The rock around it is a terrain, from World3D.addTerrain, made from rows
//    of heights which are worked out here: a bowl, with some noise.
//  - The crucible and the pylons were turned with createLathe. The crucible
//    hangs from a parent mesh which swings, so its chains swing with it.
//  - The metal it pours is an emitter which glows, and follows its lip.
//  - The bolt which jumps between the pylons is a ball which glows, with a
//    light and a trail which follow it.
//  - The girders are I-beams, made with createExtrude, with flat shading.
//  - The lamps on the walls glow, and each has a spot light under it.
//  - The walkway, the walls and the rock have normal maps.
//
//  The camera turns by itself. Drag to turn it, and use the wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('lava', 'assets/textures/lava.png');
        this.load.image('smoke', 'assets/particles/smoke-puff.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('rock', [ 'castle-rock.png', 'castle-rock-n.png' ]);
        this.load.image('wall', [ 'industrial-wall.png', 'industrial-wall-n.png' ]);
        this.load.image('floor', [ 'industrial-floor.png', 'industrial-floor-n.png' ]);
        this.load.image('girder', [ 'industrial-girder.png', 'industrial-girder-n.png' ]);
        this.load.image('rust', [ 'industrial-rust.png', 'industrial-rust-n.png' ]);
        this.load.image('hazard', [ 'tech-hazard.png', 'tech-hazard-n.png' ]);
        this.load.image('metal', [ 'tech-metal.png', 'tech-metal-n.png' ]);
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x2a1410);
        world.setBackgroundColor(0x080202);
        world.setFog(0x200804, 24, 70);
        world.setGlow(2.2, 1.5);

        this.world = world;

        //  The lava: one plane, which isn't lit, and glows.
        this.lava = world.addPlane(0, 0, 0, 44, 44, 'lava').setTextureRepeat(5).setLighting(false).setGlow(0.55);

        //  The rock is a terrain, from 41 rows of 41 heights: low in the middle, so the lava covers it, and high at the walls.
        const random = new Phaser.Math.RandomDataGenerator([ 'foundry' ]);
        const heights = [];

        for (let row = 0; row < 41; row++)
        {
            heights[row] = [];

            for (let column = 0; column < 41; column++)
            {
                const x = column / 20 - 1;
                const z = row / 20 - 1;
                const distance = Math.sqrt(x * x + z * z);

                heights[row][column] = Phaser.Math.Clamp((distance - 0.6) * 2 + random.realInRange(-0.08, 0.08), 0, 1);
            }
        }

        //  It is 44 by 44, starts 1.2 under the lava, and is 9 high at its highest.
        this.rock = world.addTerrain(0, -1.2, 0, 44, 9, 44, heights, 'rock').setTextureRepeat(8);

        //  The walls of the hall, and its roof.
        world.addBox(0, 9, -22, 44, 18, 0.5, 'wall').setTextureRepeat(8, 3);
        world.addBox(0, 9, 22, 44, 18, 0.5, 'wall').setTextureRepeat(8, 3);
        world.addBox(-22, 9, 0, 0.5, 18, 44, 'wall').setTextureRepeat(8, 3);
        world.addBox(22, 9, 0, 0.5, 18, 44, 'wall').setTextureRepeat(8, 3);
        world.addBox(0, 18.2, 0, 44, 0.4, 44, 'rust').setTextureRepeat(8);

        //  The walkway: a bridge across the lava, with a round platform in the middle, and stripes along its edges.
        world.addBox(0, 2, 0, 3, 0.3, 40, 'floor').setTextureRepeat(1, 14);
        world.addBox(-1.6, 2.1, 0, 0.2, 0.5, 40, 'hazard').setTextureRepeat(40, 1);
        world.addBox(1.6, 2.1, 0, 0.2, 0.5, 40, 'hazard').setTextureRepeat(40, 1);
        world.addCylinder(0, 2, 0, 4, 0.4, 'floor', null, 24).setTextureRepeat(6, 1);
        world.addCylinder(0, 1.75, 0, 4.2, 0.2, 'hazard', null, 24).setTextureRepeat(24, 1);

        //  The legs of the bridge, down into the lava.
        for (let z = -16; z <= 16; z += 8)
        {
            world.addCylinder(0, 0.6, z, 0.5, 2.8, 'rust', null, 10).setTextureRepeat(2, 2);
        }

        //  The girders: the outline of an I-beam, given a depth, with flat shading.
        world.createExtrude('beam', [
            -0.4, -0.5, 0.4, -0.5, 0.4, -0.38, 0.08, -0.38, 0.08, 0.38, 0.4, 0.38, 0.4, 0.5, -0.4, 0.5, -0.4, 0.38, -0.08, 0.38, -0.08, -0.38, -0.4, -0.38
        ], 1, null, false);

        for (let i = -1; i <= 1; i++)
        {
            //  Across the hall, along it, and a pair of braces under each.
            world.addMesh(i * 12, 13, 0, 'beam', 'girder').setScale(1.2, 1.2, 44).setTextureRepeat(1, 30);
            world.addMesh(0, 14.2, i * 12, 'beam', 'girder').setRotation(0, Math.PI / 2, 0).setScale(1.2, 1.2, 44).setTextureRepeat(1, 30);
        }

        //  The lamps on the walls. Each glows, and has a spot light which shines down the wall, on to the rock.
        const lamps = [ [ -21.4, 0 ], [ 21.4, 0 ], [ 0, -21.4 ], [ 0, 21.4 ] ];

        lamps.forEach(position =>
        {
            const along = (position[0] === 0);

            world.addBox(position[0], 9, position[1], (along) ? 3 : 0.3, 0.5, (along) ? 0.3 : 3).setLighting(false).setTint(0xfff0c0).setGlow(0.9);

            world.addSpotLight(position[0] * 0.95, 8.6, position[1] * 0.95, 20, 0xffe0a0, 2.6, 1.5, 0.8).lookAt(position[0] * 0.8, 0, position[1] * 0.8);
        });

        //  The crucible, turned on a lathe: the outside, the lip, and back down the inside.
        world.createLathe('crucible', [ 0, 0, 1.1, 0, 1.5, 0.5, 1.6, 2, 1.45, 2, 1.3, 0.6, 0, 0.45 ], 16);

        //  It hangs from a container up at the girders, which swings, so the chains and the metal in it swing too.
        this.hanger = world.addContainer(7, 13, 5);

        this.hanger.add(world.addMesh(0, -7.5, 0, 'crucible', 'rust').setTextureRepeat(4, 1));
        this.hanger.add(world.addCylinder(0, -5.7, 0, 1.35, 0.1, null, null, 16).setLighting(false).setTint(0xffb040).setGlow(1));

        [ [ -1.4, 0 ], [ 1.4, 0 ], [ 0, -1.4 ], [ 0, 1.4 ] ].forEach(position =>
        {
            this.hanger.add(world.addCylinder(position[0] / 2, -2.75, position[1] / 2, 0.05, 5.6, 'metal', null, 6).setRotation(position[1] * 0.09, 0, -position[0] * 0.09));
        });

        //  The metal it pours: an emitter which follows the lip of the crucible, and glows. Gravity does the rest.
        world.addParticles(0, 0, 0, 'flares', {
            frame: 'yellow',
            lifespan: 1100,
            frequency: 12,
            speed: { min: 0.2, max: 0.9 },
            direction: { x: 1, y: 0, z: 0 },
            spread: 20,
            gravityY: -9,
            size: { start: 0.7, end: 0.3 },
            alpha: { start: 1, end: 0.4 },
            tint: { start: 0xfff0a0, end: 0xff5000 },
            blendMode: 'ADD',
            glow: 0.9,
            maxParticles: 110
        }).startFollow(this.hanger, 1.5, -5.5, 0);

        world.addLight(0, 0, 0, 12, 0xff8020, 2.4).startFollow(this.hanger, 0, -4.6, 0);

        //  Smoke, rising from the lava.
        world.addParticles(0, 0.3, 0, 'smoke', {
            lifespan: { min: 3000, max: 5000 },
            frequency: 90,
            speed: { min: 0.6, max: 1.4 },
            spread: 12,
            zone: { x: 30, y: 0, z: 30 },
            size: { start: 1, end: 5 },
            alpha: { start: 0.25, end: 0 },
            tint: { start: 0xa06040, end: 0x302020 },
            maxParticles: 70
        });

        //  The pylons, and the bolt which jumps between them.
        world.createLathe('pylon', [ 0, 0, 0.7, 0, 0.7, 0.3, 0.3, 0.6, 0.22, 3.2, 0.5, 3.5, 0.5, 3.7, 0, 3.7 ], 12);

        this.pylons = [ [ -9, -8 ], [ -3, 12 ], [ 11, -6 ] ].map(position =>
        {
            const y = this.rock.getHeightAt(position[0], position[1]);

            world.addCylinder(position[0], Math.max(y, 0) / 2, position[1], 1, Math.max(y, 0) + 1.6, 'rust', null, 10);
            world.addMesh(position[0], Math.max(y, 0) + 0.8, position[1], 'pylon', 'metal').setTextureRepeat(3, 3);

            const tip = world.addSphere(position[0], Math.max(y, 0) + 4.9, position[1], 0.35, null, null, 10).setLighting(false).setTint(0xc060ff).setGlow(0.8);

            return tip;
        });

        this.bolt = world.addSphere(0, 0, 0, 0.3, null, null, 10).setLighting(false).setTint(0xd070ff).setGlow(1);

        world.addLight(0, 0, 0, 14, 0xb040ff, 3.2).startFollow(this.bolt);

        world.addParticles(0, 0, 0, 'flares', {
            frame: 'white',
            lifespan: 450,
            frequency: 10,
            speed: { min: 0, max: 0.6 },
            size: { start: 0.7, end: 0.05 },
            alpha: { start: 0.9, end: 0 },
            tint: 0xb050ff,
            blendMode: 'ADD',
            glow: 0.7,
            maxParticles: 60
        }).startFollow(this.bolt);

        //  The lava lights the hall from below.
        world.addLight(-8, 2.5, 8, 22, 0xff4a10, 1.7);
        world.addLight(9, 2.5, -9, 22, 0xff4a10, 1.7);

        world.camera.setPosition(0, 9, 19);

        world.createOrbitControl({
            target: { x: 0, y: 4, z: 0 }, minPitch: 0.08, maxPitch: 1.1, minDistance: 6, maxDistance: 20, autoRotate: 0.08, lerp: 0.1
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time)
    {
        this.lava.setTextureScroll(time / 26000, time / 40000);
        this.lava.setGlow(0.5 + Math.sin(time / 900) * 0.08);

        //  The crucible swings on its chains.
        this.hanger.setRotation(Math.sin(time / 1900) * 0.07, 0, Math.sin(time / 1400) * 0.1);

        //  The bolt takes a second and a half to jump from one pylon to the next, in an arc.
        const leg = time / 1500;
        const from = this.pylons[Math.floor(leg) % 3];
        const to = this.pylons[(Math.floor(leg) + 1) % 3];
        const t = Phaser.Math.Easing.Sine.InOut(leg % 1);

        this.bolt.setPosition(
            Phaser.Math.Linear(from.x, to.x, t),
            Phaser.Math.Linear(from.y, to.y, t) + Math.sin(t * Math.PI) * 4,
            Phaser.Math.Linear(from.z, to.z, t)
        );

        this.pylons.forEach((tip, i) =>
        {
            tip.setGlow(0.6 + Math.sin(time / 200 + i * 2) * 0.3);
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Meshes: ${this.world.meshes.length}  Lights: ${this.world.lights.length}  Draw calls: ${this.world.drawCalls}`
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
