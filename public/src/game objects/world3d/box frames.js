//  World3D.addBox can show a different frame of a texture on each of its
//  faces. Give it an array of frames in place of one.
//
//  Six frames are the right, left, top, bottom, front and back faces. The
//  front faces along the positive z axis. Three frames are the top, the
//  bottom, and all four sides. So a crate, a computer, a door in its frame
//  or a die is one box, not six quads.
//
//  Every frame must be from the same texture, such as an atlas. The boxes
//  which share a set of frames are one draw call, however many there are:
//  the 60 server racks here are 4 draw calls, one for each kind.
//
//  Drag to turn the camera, and use the wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setAmbientColor(0x8088a0);
        world.setDirectionalLight(-0.4, -1, -0.6, 0xffffff, 0.9);
        world.setBackgroundColor(0x10141c);
        world.setFog(0x10141c, 20, 60);

        world.addPlane(0, 0, 0, 64, 64, 'retro', 'office-floor').setTextureRepeat(32);

        //  The die in the middle: six frames, in the order right, left, top, bottom, front, back.
        this.die = world.addBox(0, 2.2, 0, 2, 2, 2, 'retro', [
            'tech-door-red', 'tech-door-blue', 'tech-exit-pad', 'tech-hazard', 'tech-door-yellow', 'tech-switch'
        ]);

        world.addBox(0, 0.5, 0, 1.2, 1, 1.2, 'retro', 'office-stone-column');

        //  Server racks: three frames, which are the top, the bottom, and the four sides.
        for (let i = 0; i < 60; i++)
        {
            const column = i % 10;
            const row = Math.floor(i / 10);

            world.addBox(-9 + column * 2, 1.5, -6 - row * 3, 1.6, 3, 1.2, 'retro', [
                'office-brushed-steel', 'office-brushed-steel', 'office-server-rack-' + ((column + row) % 4)
            ]);
        }

        //  A computer: the screen is on the front, vents on the sides, steel on the rest.
        const computer = [ 'tech-vent', 'tech-vent', 'office-brushed-steel', 'office-brushed-steel', 'industrial-computer', 'tech-metal' ];

        world.addBox(-5, 1, 2, 2, 2, 1.4, 'retro', computer).setRotation(0, 0.5, 0);
        world.addBox(5, 1, 2, 2, 2, 1.4, 'retro', computer).setRotation(0, -0.5, 0);

        //  A door in its wall: the door is on the front and the back, and the jamb on the rest.
        const door = [ 'tech-door-jamb', 'tech-door-jamb', 'tech-door-jamb', 'tech-door-jamb', 'tech-door', 'tech-door' ];

        world.addBox(-9, 1.5, 4, 2.4, 3, 0.4, 'retro', door).setRotation(0, 0.9, 0);
        world.addBox(9, 1.5, 4, 2.4, 3, 0.4, 'retro', door).setRotation(0, -0.9, 0);

        //  Crates, with a lid: three frames again.
        const crate = [ 'tech-metal', 'tech-metal', 'tech-crate' ];
        const random = new Phaser.Math.RandomDataGenerator([ 'boxes' ]);

        for (let i = 0; i < 14; i++)
        {
            const angle = i / 14 * Math.PI * 2;
            const size = random.realInRange(0.8, 1.4);

            world.addBox(Math.cos(angle) * 4.2, size / 2, 6.5 + Math.sin(angle) * 2, size, size, size, 'retro', crate).setRotation(0, random.rotation(), 0);
        }

        world.addLight(0, 4, 2, 14, 0xffe0b0, 1.5);

        world.camera.setPosition(0, 6, 15);

        world.createOrbitControl({ target: { x: 0, y: 1.6, z: 0 }, minPitch: 0.05, minDistance: 4, maxDistance: 30, lerp: 0.12 });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time, delta)
    {
        this.die.rotationY += delta * 0.0008;
        this.die.rotationX += delta * 0.0005;

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `${this.world.meshes.length} boxes and a floor, from one atlas`,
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
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
