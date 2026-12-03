//  The directional light of a World3D can cast shadows. World3D.setShadows
//  turns them on, and every solid mesh then casts one, on everything.
//
//  The shadows come from a shadow map: the world, drawn once more, from the
//  light. It covers a square of the world, which is its size. A small size
//  gives sharp shadows, and a large one reaches further. Here it stays around
//  the tower, as world.shadowTarget is the point the camera looks at.
//
//  A billboard casts no shadow unless you ask it to, with setCastShadow. The
//  trees have been asked.
//
//  The sun circles the world, and the sky turns with it.
//
//  Drag to turn the camera, and use the wheel to zoom. S turns the shadows on
//  and off. 1, 2 and 3 set the shadow map to 512, 1024 and 2048 texels. The
//  up and down cursor keys change its size. SPACE stops the sun.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');
        this.load.image('tree', 'assets/sprites/tree-european.png');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('brick', 'castle-brick.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('rock', 'castle-rock.png');
        this.load.image('roof', 'industrial-rust.png');
        this.load.image('crate', 'tech-crate.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x6a7690);
        world.setFog(0xa8cce6, 40, 120);
        world.setSky('sky');

        world.addPlane(0, 0, 0, 300, 300, 'grass').setTextureRepeat(75);

        //  A tower, on a mound, with a wall around it.
        world.addCylinder(0, 0.25, 0, 5, 0.5, 'rock', null, 32).setTextureRepeat(8, 1);
        world.addCylinder(0, 3, 0, 1.6, 5, 'stone', null, 24).setTextureRepeat(6, 3);
        world.addCylinder(0, 5.7, 0, 1.9, 0.4, 'brick', null, 24).setTextureRepeat(8, 1);
        world.addCone(0, 7.1, 0, 2.1, 2.4, 'roof', null, 24).setTextureRepeat(6, 2);
        world.addBox(0, 1.4, 1.62, 0.8, 1.8, 0.1, 'wood');

        for (let i = 0; i < 12; i++)
        {
            const angle = i / 12 * Math.PI * 2;
            const x = Math.cos(angle) * 4.2;
            const z = Math.sin(angle) * 4.2;

            if (i !== 3)
            {
                world.addBox(x, 1.1, z, 2.2, 1.2, 0.4, 'brick').setTextureRepeat(2, 1).setRotation(0, Math.PI / 2 - angle, 0);
            }

            world.addBox(x * 1.02, 1.95, z * 1.02, 0.5, 0.5, 0.5, 'stone').setRotation(0, Math.PI / 2 - angle, 0);
        }

        //  Crates which turn in the air, so their shadows move.
        this.crates = [];

        for (let i = 0; i < 5; i++)
        {
            const angle = i / 5 * Math.PI * 2 + 0.4;

            this.crates.push(world.addBox(Math.cos(angle) * 8, 1.6 + (i % 2) * 0.8, Math.sin(angle) * 8, 1.2, 1.2, 1.2, 'crate'));
        }

        //  Trees. A billboard only casts a shadow if it is asked to.
        const random = new Phaser.Math.RandomDataGenerator([ 'shadows' ]);

        for (let i = 0; i < 40; i++)
        {
            const angle = random.frac() * Math.PI * 2;
            const distance = random.between(11, 26);

            world.addBillboard(Math.cos(angle) * distance, 0, Math.sin(angle) * distance, 'tree').setSizeToFrame(0.035).setCastShadow(true);
        }

        world.camera.setPosition(11, 8, 15);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2, z: 0 },
            minPitch: 0.05,
            minDistance: 6,
            maxDistance: 45,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        //  The size of the part of the world which has shadows, and of the shadow map.
        this.size = 48;
        this.resolution = 1024;
        this.shadows = true;
        this.moving = true;
        this.angle = 0;

        world.setShadows(this.size, this.resolution);

        //  Keep the shadows around the point the camera looks at.
        world.shadowTarget = this.control.target;

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-S', () =>
        {
            this.shadows = !this.shadows;

            this.updateShadows();
        });

        [ [ 'ONE', 512 ], [ 'TWO', 1024 ], [ 'THREE', 2048 ] ].forEach(pair =>
        {
            keyboard.on('keydown-' + pair[0], () =>
            {
                this.resolution = pair[1];

                this.updateShadows();
            });
        });

        keyboard.on('keydown-UP', () =>
        {
            this.size = Math.min(this.size + 8, 128);

            this.updateShadows();
        });

        keyboard.on('keydown-DOWN', () =>
        {
            this.size = Math.max(this.size - 8, 16);

            this.updateShadows();
        });

        keyboard.on('keydown-SPACE', () =>
        {
            this.moving = !this.moving;
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    updateShadows ()
    {
        if (this.shadows)
        {
            this.world.setShadows(this.size, this.resolution);
        }
        else
        {
            //  This frees the shadow map, too.
            this.world.clearShadows();
        }
    }

    update (time, delta)
    {
        const world = this.world;

        if (this.moving)
        {
            this.angle += delta * 0.0002;
        }

        //  The way the sun of the sky texture shines, turned as far as the sky is.
        const cos = Math.cos(this.angle);
        const sin = Math.sin(this.angle);

        world.sky.rotationY = this.angle;
        world.setDirectionalLight(-0.5 * cos - 0.3 * sin, -1, -0.3 * cos + 0.5 * sin, 0xfff4dc, 1.2);

        this.crates.forEach((crate, i) =>
        {
            crate.setRotation(time / 1700 + i, time / 1300 + i, 0);
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Shadows (S): ${(this.shadows) ? 'on' : 'off'}`,
            `Shadow map (1, 2, 3): ${this.resolution} by ${this.resolution}`,
            `Size (up, down): ${this.size} units, ${(this.resolution / this.size).toFixed(0)} texels to a unit`,
            `Draw calls: ${world.drawCalls}`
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
