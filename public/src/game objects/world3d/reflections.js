//  A mesh can reflect. Mesh3D.setReflection takes how much, from 0, for not
//  at all, to 1, for a mirror. What it shows is the sky of the world, or a
//  texture given to World3D.setEnvironment. It reflects a picture, not the
//  world, so one ball isn't seen in another, which keeps it very cheap.
//
//  The reflection takes the color of the mesh, as it does on metal: the white
//  ball is chrome, the yellow one gold. A mesh which reflects also catches a
//  highlight from each light. Watch the one which circles the balls.
//
//  The front row goes from 0 to 1. The floor is at 0.3.
//
//  Drag to turn the camera, and use the wheel to zoom. Press 1, 2 or 3 to
//  change the sky. Press E to reflect a photograph instead of the sky.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/panorama-360/');

        this.load.image('day', 'sky-day.jpg');
        this.load.image('dusk', 'sky-dusk.jpg');
        this.load.image('night', 'sky-night.jpg');
        this.load.image('photo', 'KPNO-Drone-360-2-CC2-by-NOIRLab.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'office-marble.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('stone', 'castle-marble.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x8088a0);
        world.setDirectionalLight(-0.5, -1, -0.3, 0xfff4dc, 1);
        world.setSky('day');

        //  A polished floor.
        world.addCylinder(0, -0.25, 0, 11, 0.5, 'floor', null, 48).setTextureRepeat(10, 1).setReflection(0.3);

        //  The front row: the same white ball, reflecting more each time.
        this.amounts = [ 0, 0.25, 0.5, 0.75, 1 ];

        this.balls = this.amounts.map((amount, i) =>
        {
            return world.addSphere((i - 2) * 2.4, 1, 3.5, 1, null, null, 32).setReflection(amount);
        });

        //  Gold, copper and blue steel, from a tint.
        world.addSphere(-4.2, 1.5, -1.5, 1.5, null, null, 32).setTint(0xffc65a).setReflection(0.9);
        world.addCylinder(0, 1.75, -2.5, 0.9, 3.5, null, null, 32).setTint(0xe08a5a).setReflection(0.8);
        world.addCone(4.2, 1.5, -1.5, 1.3, 3, null, null, 32).setTint(0x7090d0).setReflection(0.8);

        //  A texture shows through a reflection which isn't a full one.
        this.crate = world.addBox(-2.3, 0.9, -5.5, 1.8, 1.8, 1.8, 'crate').setReflection(0.35);

        world.addSphere(2.3, 1.1, -5.5, 1.1, 'metal', null, 32).setTextureRepeat(2, 1).setReflection(0.6);

        //  A light which circles them, to show the highlights, and a ball to mark where it is.
        this.light = world.addLight(0, 2.5, 0, 14, 0xffffff, 1.4);
        this.lamp = world.addSphere(0, 2.5, 0, 0.15).setLighting(false);

        world.camera.setPosition(0, 5, 13);

        world.createOrbitControl({
            target: { x: 0, y: 1, z: 0 },
            minPitch: 0.03,
            minDistance: 5,
            maxDistance: 30,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.sky = 'day';
        this.photo = false;

        const skies = { ONE: 'day', TWO: 'dusk', THREE: 'night' };

        const lights = {
            day: [ -0.5, -1, -0.3, 0xfff4dc, 1, 0x8088a0 ],
            dusk: [ 0.35, -0.12, 1, 0xff9050, 1, 0x4a3a5a ],
            night: [ -0.45, -0.6, 0.7, 0x8fa8ff, 0.5, 0x1a2238 ]
        };

        Object.keys(skies).forEach(key =>
        {
            this.input.keyboard.on('keydown-' + key, () =>
            {
                const light = lights[skies[key]];

                this.sky = skies[key];

                world.setSky(this.sky);
                world.setDirectionalLight(light[0], light[1], light[2], light[3], light[4]);
                world.setAmbientColor(light[5]);
            });
        });

        this.input.keyboard.on('keydown-E', () =>
        {
            this.photo = !this.photo;

            //  With no arguments, it goes back to reflecting the sky.
            if (this.photo)
            {
                world.setEnvironment('photo');
            }
            else
            {
                world.setEnvironment();
            }
        });

        //  A label over each ball of the front row, placed by the 3D camera.
        this.labels = this.amounts.map(amount =>
        {
            return this.add.text(0, 0, amount.toFixed(2), { font: '14px Courier', fill: '#ffffff' }).setOrigin(0.5, 1).setShadow(1, 1, '#000000', 2);
        });

        this.point = new Phaser.Math.Vector3();

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    update (time)
    {
        const world = this.world;
        const angle = time / 1500;

        this.light.setPosition(Math.cos(angle) * 6, 2.5, Math.sin(angle) * 6);
        this.lamp.setPosition(this.light.x, this.light.y, this.light.z);

        this.crate.rotationY = time / 3000;

        this.balls.forEach((ball, i) =>
        {
            //  The point is in the pixels of the world, which is drawn at twice the size of the game.
            const point = world.camera.project(ball.x, ball.y + 1.15, ball.z, this.point);

            this.labels[i].setPosition(point.x / 2, point.y / 2).setVisible(point.z > 0);
        });

        this.label.setText([
            'Drag to turn, wheel to zoom',
            `Sky (1, 2, 3): ${this.sky}`,
            `Reflecting (E): ${(this.photo) ? 'a photograph' : 'the sky'}`,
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
