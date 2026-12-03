//  An Orbit Control moves the camera of a World3D around a point, which it
//  always looks at. World3D.createOrbitControl makes one, and the world
//  updates it, so there is nothing else to do.
//
//  Drag to turn the camera around the tower. Turn the mouse wheel, or pinch,
//  to zoom. Drag with the right mouse button, or with shift held, to move
//  the point the camera looks at.
//
//  Press SPACE to turn the slow spin on and off, and R to go back to the start.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('brick', 'castle-brick.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('rock', 'castle-rock.png');
        this.load.image('roof', 'industrial-rust.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x6fa8dc);
        world.setAmbientColor(0x70788a);
        world.setDirectionalLight(-0.6, -1, -0.4, 0xfff2d8, 1);
        world.setFog(0x6fa8dc, 30, 70);

        world.addPlane(0, 0, 0, 80, 80, 'grass').setTextureRepeat(20);

        //  A tower, on a mound, with a wall around it.
        world.addCylinder(0, 0.25, 0, 5, 0.5, 'rock').setTextureRepeat(8, 1);
        world.addCylinder(0, 3, 0, 1.6, 5, 'stone').setTextureRepeat(6, 3);
        world.addCylinder(0, 5.7, 0, 1.9, 0.4, 'brick').setTextureRepeat(8, 1);
        world.addCone(0, 7.1, 0, 2.1, 2.4, 'roof').setTextureRepeat(6, 2);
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

        world.camera.setPosition(9, 6, 12);

        //  The pitch is kept above 0.05, so the camera can't go under the ground.
        this.control = world.createOrbitControl({
            target: { x: 0, y: 3, z: 0 },
            minPitch: 0.05,
            minDistance: 5,
            maxDistance: 40,
            autoRotate: 0.2,
            lerp: 0.12
        });

        //  The right button moves the target, so stop it opening the menu of the browser.
        this.input.mouse.disableContextMenu();

        //  A second touch pointer, for the pinch.
        this.input.addPointer(1);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.control.autoRotate = (this.control.autoRotate) ? 0 : 0.2;
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            this.control.setTarget(0, 3, 0).setDistance(16).setRotation(0.64, 0.19);
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update ()
    {
        const control = this.control;
        const target = control.target;

        this.label.setText([
            'Drag to turn, wheel to zoom, right button or shift to move',
            `Yaw: ${control.yaw.toFixed(2)}  Pitch: ${control.pitch.toFixed(2)}  Distance: ${control.distance.toFixed(1)}`,
            `Target: ${target.x.toFixed(1)}, ${target.y.toFixed(1)}, ${target.z.toFixed(1)}`,
            `Spin (SPACE): ${(control.autoRotate) ? 'on' : 'off'}`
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
