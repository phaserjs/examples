//  A Free Control moves the camera of a World3D with the keyboard, and turns
//  it with the pointer, so you can fly around a world. World3D.createFreeControl
//  makes one, and the world updates it, so there is nothing else to do.
//
//  W, A, S and D, or the cursor keys, to move. E and Q to go up and down.
//  Hold shift to go faster. Drag to look around.
//
//  Press L for the mouse look of a first person game: click the world to lock
//  the pointer, and the escape key frees it. Press F to walk instead of fly.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('marble', 'castle-marble.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('rock', 'castle-rock.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x9ec7e8);
        world.setAmbientColor(0x7a8296);
        world.setDirectionalLight(-0.5, -1, -0.35, 0xfff4e0, 1);
        world.setFog(0x9ec7e8, 25, 90);

        world.addPlane(0, 0, 0, 240, 240, 'grass').setTextureRepeat(60);

        const random = new Phaser.Math.RandomDataGenerator([ 'free' ]);

        //  Two rows of columns, with a beam across each pair.
        for (let i = 0; i < 10; i++)
        {
            const z = -i * 8;

            world.addCylinder(-4, 3, z, 0.7, 6, 'marble', null, 24).setTextureRepeat(2, 3);
            world.addCylinder(4, 3, z, 0.7, 6, 'marble', null, 24).setTextureRepeat(2, 3);
            world.addBox(0, 6.4, z, 10, 0.8, 1.6, 'stone').setTextureRepeat(5, 1);
        }

        //  Rocks scattered around, and crates which hang in the air and turn.
        for (let i = 0; i < 60; i++)
        {
            const size = random.realInRange(1, 5);

            world.addSphere(random.realInRange(-100, 100), size * 0.2, random.realInRange(-110, 30), size, 'rock', null, 10).setScale(1, 0.6, 1);
        }

        this.crates = [];

        for (let i = 0; i < 40; i++)
        {
            const size = random.realInRange(0.8, 2);

            this.crates.push(world.addBox(random.realInRange(-30, 30), random.realInRange(3, 18), random.realInRange(-90, 10), size, size, size, 'crate'));
        }

        world.camera.setPosition(0, 2, 12);

        this.control = world.createFreeControl({ speed: 6 });

        this.input.keyboard.on('keydown-L', () =>
        {
            this.control.pointerLock = !this.control.pointerLock;

            if (!this.control.pointerLock)
            {
                this.input.mouse.releasePointerLock();
            }
        });

        this.input.keyboard.on('keydown-F', () =>
        {
            this.control.fly = !this.control.fly;
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time)
    {
        const camera = this.world.camera;
        const control = this.control;

        this.crates.forEach((crate, i) =>
        {
            crate.setRotation(time / 2000 + i, time / 1500 + i, 0);
        });

        //  The control has moved the camera by now. Keep it above the ground, and on it when walking.
        camera.y = (control.fly) ? Math.max(camera.y, 0.5) : 1.7;

        this.label.setText([
            'WASD or cursors to move, E and Q up and down, shift is faster, drag to look',
            `Position: ${camera.x.toFixed(1)}, ${camera.y.toFixed(1)}, ${camera.z.toFixed(1)}`,
            `Mouse look (L): ${(control.pointerLock) ? 'on, click to lock the pointer' : 'off'}`,
            `Mode (F): ${(control.fly) ? 'fly' : 'walk'}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
