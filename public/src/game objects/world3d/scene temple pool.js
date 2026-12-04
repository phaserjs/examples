//  A temple, with a pool of water down the middle of it, lit by torches.
//  It is built in code from the shapes of a World3D.
//
//  - The water is a plane with an alpha, so the floor of the pool shows
//    through it. Its texture scrolls, and it reflects the room, with
//    Mesh3D.setReflection. A light under the water colors the pool.
//  - The columns and the vases were turned with createLathe, and the steps
//    down into the pool are an outline given a depth, with createExtrude.
//  - Every stone surface has a normal map, which is what makes the light of
//    the torches crawl over the walls.
//  - Each torch is a parent mesh with a bracket and a bowl as its children,
//    an emitter which glows, a light which flickers, and a corona.
//  - The vase at the far end stands under a spot light.
//  - The cracks in the floor are decals.
//
//  The camera turns by itself. Drag to turn it, and use the wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('env', 'assets/panorama-360/sky-night.jpg');
        this.load.image('water', 'assets/textures/water.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
        this.load.atlas('decals', 'assets/atlas/decals.png', 'assets/atlas/decals.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', [ 'castle-floor.png', 'castle-floor-n.png' ]);
        this.load.image('wall', [ 'castle-wall.png', 'castle-wall-n.png' ]);
        this.load.image('marble', [ 'castle-marble.png', 'castle-marble-n.png' ]);
        this.load.image('stone', [ 'crypt-stone.png', 'crypt-stone-n.png' ]);
        this.load.image('tiles', 'office-tiles.png');
        this.load.image('ceiling', 'castle-ceiling.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x2a2430);
        world.setBackgroundColor(0x000000);
        world.setEnvironment('env');
        world.setGlow(2.4, 1.5);

        this.world = world;

        //  The room is 24 wide and 36 long. The pool is 10 by 20, and 1.6 deep.
        //  The floor is four planes around the pool.
        world.addPlane(-8.5, 0, 0, 7, 36, 'floor').setTextureRepeat(2, 9);
        world.addPlane(8.5, 0, 0, 7, 36, 'floor').setTextureRepeat(2, 9);
        world.addPlane(0, 0, -14, 10, 8, 'floor').setTextureRepeat(3, 2);
        world.addPlane(0, 0, 14, 10, 8, 'floor').setTextureRepeat(3, 2);

        //  The pool: a floor of tiles, and four sides. The sides stop just under the floor of the room.
        //  Two faces which lie in the same place flicker, as the GPU can't tell which is in front,
        //  so nothing here shares a face with the floor.
        world.addPlane(0, -1.6, 0, 10, 20, 'tiles').setTextureRepeat(5, 10);
        world.addBox(-5.15, -0.81, 0, 0.3, 1.58, 20, 'tiles').setTextureRepeat(10, 1);
        world.addBox(5.15, -0.81, 0, 0.3, 1.58, 20, 'tiles').setTextureRepeat(10, 1);
        world.addBox(0, -0.81, -10.15, 10.6, 1.58, 0.3, 'tiles').setTextureRepeat(5, 1);
        world.addBox(0, -0.81, 10.15, 10.6, 1.58, 0.3, 'tiles').setTextureRepeat(5, 1);

        //  The rim of the pool: two long sides, the far end between them, and a piece each side of the steps.
        world.addBox(-5.3, 0.1, 0, 0.6, 0.2, 21.2, 'marble').setTextureRepeat(1, 10);
        world.addBox(5.3, 0.1, 0, 0.6, 0.2, 21.2, 'marble').setTextureRepeat(1, 10);
        world.addBox(0, 0.1, -10.3, 10, 0.2, 0.6, 'marble').setTextureRepeat(5, 1);
        world.addBox(-4, 0.1, 10.3, 2, 0.2, 0.6, 'marble');
        world.addBox(4, 0.1, 10.3, 2, 0.2, 0.6, 'marble');

        //  The steps down into the near end of the pool: the side of a staircase, given a depth of 6.
        //  It is made facing along the z axis, so it is turned to run across the pool. The depth of
        //  an extrude is half to each side of its position, so this is in the middle of the pool.
        world.createExtrude('steps', [ 0, 0, 0, -1.6, 2, -1.6, 2, -1.2, 1.5, -1.2, 1.5, -0.8, 1, -0.8, 1, -0.4, 0.5, -0.4, 0.5, 0 ], 6);

        world.addMesh(0, 0, 10, 'steps', 'marble').setRotation(0, Math.PI / 2, 0).setTextureRepeat(2, 2);

        //  The water isn't lit, as the only light near it is under it. It reflects, and lets the pool show through.
        this.water = world.addPlane(0, -0.35, 0, 10, 20, 'water')
            .setTextureRepeat(2, 4).setLighting(false).setAlpha(0.72).setTint(0x58b8b4).setReflection(0.3);

        //  The light under the water.
        this.poolLight = world.addLight(0, -0.9, 0, 13, 0x20d0b0, 1.8);

        //  The walls and the ceiling.
        world.addBox(0, 4.5, -18.25, 24, 9, 0.5, 'wall').setTextureRepeat(6, 2);
        world.addBox(0, 4.5, 18.25, 24, 9, 0.5, 'wall').setTextureRepeat(6, 2);
        world.addBox(-12.25, 4.5, 0, 0.5, 9, 36, 'wall').setTextureRepeat(9, 2);
        world.addBox(12.25, 4.5, 0, 0.5, 9, 36, 'wall').setTextureRepeat(9, 2);
        world.addBox(0, 9.1, 0, 24, 0.2, 36, 'ceiling').setTextureRepeat(6, 9);

        //  The columns: one outline, turned on a lathe, and used ten times. They are one draw call.
        world.createLathe('column', [
            0, 0, 0.85, 0, 0.85, 0.3, 0.6, 0.45, 0.5, 0.7, 0.44, 7.6, 0.55, 8.1, 0.8, 8.3, 0.8, 8.6, 0, 8.6
        ], 20);

        for (let i = 0; i < 5; i++)
        {
            world.addMesh(-6.6, 0, -8 + i * 4, 'column', 'marble').setTextureRepeat(3, 6);
            world.addMesh(6.6, 0, -8 + i * 4, 'column', 'marble').setTextureRepeat(3, 6);
        }

        //  Beams across the room, on top of the columns.
        for (let i = 0; i < 5; i++)
        {
            world.addBox(0, 8.8, -8 + i * 4, 14.8, 0.4, 0.9, 'stone').setTextureRepeat(8, 1);
        }

        //  The vases: one outline again. The large one stands on a plinth at the far end, under a spot light.
        world.createLathe('vase', [ 0, 0, 0.3, 0, 0.55, 0.4, 0.6, 0.8, 0.4, 1.25, 0.24, 1.5, 0.34, 1.75, 0.28, 1.75, 0.18, 1.5, 0, 1.45 ], 20);

        world.addBox(0, 0.5, -15, 2.4, 1, 2.4, 'marble');
        world.addMesh(0, 1, -15, 'vase', 'marble').setScale(1.8).setTint(0xffc860).setReflection(0.5);

        world.addSpotLight(0, 8, -9.5, 16, 0xfff0d0, 4, 0.45, 0.6).lookAt(0, 2, -15);

        [ [ -10, -16 ], [ 10, -16 ], [ -10, 16 ], [ 10, 16 ], [ -3.6, 11.5 ], [ 3.6, 11.5 ] ].forEach((position, i) =>
        {
            world.addMesh(position[0], 0, position[1], 'vase', 'stone').setScale((i < 4) ? 1.2 : 0.8).setTextureRepeat(3, 2);
        });

        //  The torches, on the side walls.
        world.createLathe('bowl', [ 0, 0, 0.12, 0, 0.3, 0.25, 0.34, 0.4, 0.26, 0.4, 0.1, 0.12, 0, 0.12 ], 10);

        this.torches = [];

        for (let i = 0; i < 3; i++)
        {
            this.torches.push(this.createTorch(-11.6, -10 + i * 10, 1, i * 2.1));
            this.torches.push(this.createTorch(11.6, -10 + i * 10, -1, i * 2.1 + 1));
        }

        //  Cracks in the floor: decals, which lie on it. One call for each, and they are one draw call.
        const random = new Phaser.Math.RandomDataGenerator([ 'temple' ]);

        for (let i = 0; i < 14; i++)
        {
            const side = (i % 2) ? -1 : 1;

            world.addDecal(side * random.realInRange(6.2, 11.4), 0, random.realInRange(-16, 16), 0, 1, 0, random.realInRange(1.4, 2.6), 'decals', 'crack', random.rotation());
        }

        world.camera.setPosition(0, 4.2, 17);

        world.createOrbitControl({
            target: { x: 0, y: 2.2, z: -1 }, minPitch: 0.03, maxPitch: 0.8, minDistance: 5, maxDistance: 17.5, autoRotate: 0.06, lerp: 0.1
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    createTorch (x, z, side, phase)
    {
        const world = this.world;

        //  A container on the wall, with the bracket and the bowl as its children.
        const torch = world.addContainer(x, 3.4, z);

        torch.add(world.addBox(0, 0, 0, 0.5, 0.12, 0.12, 'stone').setTint(0x504038));
        torch.add(world.addMesh(side * 0.35, 0, 0, 'bowl', 'stone').setTint(0x705040));

        world.addParticles(x + side * 0.35, 3.85, z, 'flares', {
            frame: 'yellow',
            lifespan: { min: 350, max: 700 },
            frequency: 28,
            speed: { min: 0.7, max: 1.6 },
            spread: 14,
            zone: { x: 0.25, y: 0, z: 0.25 },
            size: { start: 0.6, end: 0.08 },
            alpha: { start: 0.9, end: 0 },
            tint: { start: 0xfff0b0, end: 0xff2800 },
            blendMode: 'ADD',
            glow: 0.7,
            maxParticles: 40
        });

        const corona = world.addBillboard(x + side * 0.35, 4, z, 'flares', 'white').setOrigin(0.5, 0.5).setLighting(false).setBlendMode('ADD').setTint(0xff9030).setGlow(0.5);

        return { light: world.addLight(x + side * 1.2, 4.2, z, 14, 0xff7a28, 3.2), corona: corona, phase: phase };
    }

    update (time)
    {
        this.water.setTextureScroll(time / 30000, time / 22000);

        //  The light in the pool sways, as if it came through the water.
        this.poolLight.setPosition(Math.sin(time / 1700) * 2, -0.9, Math.sin(time / 2300) * 6);
        this.poolLight.setIntensity(1.8 + Math.sin(time / 400) * 0.25);

        this.torches.forEach(torch =>
        {
            const flicker = 0.8 + Math.sin(time / 53 + torch.phase) * 0.12 + Math.sin(time / 131 + torch.phase * 3) * 0.1;

            torch.light.setIntensity(3.2 * flicker);
            torch.corona.setSize(1.5 * flicker, 1.5 * flicker);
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
