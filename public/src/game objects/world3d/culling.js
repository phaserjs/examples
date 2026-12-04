//  World3D.setCulling stops the world drawing what the camera can't see.
//
//  It lays a grid of cubes over the world, of the size you give. The meshes
//  in each cube are batched together, and a cube which is outside the view of
//  the camera isn't drawn, and isn't sent to the GPU. The test is one sphere
//  for each cube, not one for each mesh, so it costs almost nothing.
//
//  This yard holds 24,000 meshes, of 6 kinds. Without culling, all of them
//  are sent down to the GPU in 6 draw calls, and the GPU throws away the ones
//  which are off screen, after working out where each vertex is. With it,
//  the yard is cut into cubes of 120 units, and only the cubes in view are
//  drawn: more draw calls, but a quarter of the vertices.
//
//  It is a trade, so it is off by default. A small world is faster in fewer
//  batches, and so is a large one if the cubes are too small: on the Mac this
//  was written on, a frame of this yard took 2.9 ms without culling, 2.6 ms
//  with cubes of 120 units, and 3.8 ms with cubes of 50. Use a cell the size
//  of a large room or more, and measure. It helps most on a slow GPU, and
//  with meshes of many vertices.
//
//  C turns culling on and off. The camera turns by itself: drag to turn it.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('ground', 'industrial-concrete.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('rust', 'industrial-rust.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('hazard', 'tech-hazard.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x60607a);
        world.setDirectionalLight(0.5, -1, 0.3, 0xffd0a0, 1);
        world.setFog(0x6a4a6a, 60, 260);

        world.addPlane(0, 0, 0, 800, 800, 'ground').setTextureRepeat(200);

        const random = new Phaser.Math.RandomDataGenerator([ 'yard' ]);

        //  Stacks of crates, drums, columns and barriers, across a yard of 600 by 600.
        for (let i = 0; i < 6000; i++)
        {
            const x = random.realInRange(-300, 300);
            const z = random.realInRange(-300, 300);
            const kind = i % 4;

            if (kind === 0)
            {
                //  A stack of three crates.
                for (let c = 0; c < 3; c++)
                {
                    world.addBox(x + random.realInRange(-0.2, 0.2), 0.75 + c * 1.5, z, 1.5, 1.5, 1.5, 'crate').setRotation(0, random.rotation(), 0);
                }

                world.addBox(x + 2, 0.5, z, 1, 1, 1, 'crate').setRotation(0, random.rotation(), 0);
            }
            else if (kind === 1)
            {
                //  Drums.
                for (let c = 0; c < 4; c++)
                {
                    world.addCylinder(x + (c % 2) * 1.3, 0.8, z + Math.floor(c / 2) * 1.3, 0.6, 1.6, 'rust', null, 12);
                }
            }
            else if (kind === 2)
            {
                //  A column, with a ball on top.
                world.addCylinder(x, 3, z, 0.7, 6, 'stone', null, 12).setTextureRepeat(2, 3);
                world.addSphere(x, 6.8, z, 0.9, 'stone', null, 12);
                world.addBox(x, 0.3, z, 2.2, 0.6, 2.2, 'stone');
                world.addCone(x, 8.3, z, 0.5, 1.4, 'rust', null, 8);
            }
            else
            {
                //  Barriers.
                for (let c = 0; c < 4; c++)
                {
                    world.addBox(x + c * 2.6, 0.6, z, 2.4, 1.2, 0.5, 'hazard').setTextureRepeat(2, 1);
                }
            }
        }

        world.camera.setPosition(0, 9, 0);
        world.camera.far = 400;

        this.control = world.createOrbitControl({ target: { x: 0, y: 6, z: -0.01 }, distance: 14, pitch: 0.2, minPitch: 0.02, maxDistance: 80, autoRotate: 0.25, lerp: 0.12 });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.cellSize = 120;

        world.setCulling(this.cellSize);

        this.input.keyboard.on('keydown-C', () =>
        {
            this.cellSize = (this.cellSize) ? 0 : 120;

            world.setCulling(this.cellSize);
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update ()
    {
        const world = this.world;

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Culling (C): ${(this.cellSize) ? 'cubes of ' + this.cellSize + ' units' : 'off'}`,
            `Meshes in the world: ${world.meshes.length}`,
            `Batches not drawn: ${world.culledBatches}`,
            `Draw calls: ${world.drawCalls}`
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
