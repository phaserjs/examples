//  A World3D can have a sky: a panorama which is drawn behind everything, and
//  turns as the camera turns, but never gets nearer. World3D.setSky makes it.
//
//  The sky is a mesh, world.sky, so its texture can be changed, tinted,
//  scrolled and turned. Here it turns slowly, and the directional light turns
//  with it, so the stones stay lit from where the sun is.
//
//  Drag to look around, and use W, A, S and D to walk. Press 1, 2 or 3 for
//  the day, the dusk and the night, each with a light and a fog to match.
//  SPACE stops the sky turning.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/panorama-360/');

        this.load.image('day', 'sky-day.jpg');
        this.load.image('dusk', 'sky-dusk.jpg');
        this.load.image('night', 'sky-night.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('grass', 'castle-grass.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('rock', 'castle-rock.png');
        this.load.image('marble', 'castle-marble.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.addPlane(0, 0, 0, 400, 400, 'grass').setTextureRepeat(100);

        //  A ring of standing stones, with a stone across each pair.
        for (let i = 0; i < 12; i++)
        {
            const angle = i / 12 * Math.PI * 2;
            const x = Math.cos(angle) * 9;
            const z = Math.sin(angle) * 9;

            world.addBox(x, 2, z, 1.2, 4, 0.9, 'stone').setTextureRepeat(1, 3).setRotation(0, Math.PI / 2 - angle, 0);

            if (i % 2 === 0)
            {
                const next = angle + Math.PI / 12;

                world.addBox(Math.cos(next) * 9, 4.35, Math.sin(next) * 9, 6, 0.7, 1, 'rock').setTextureRepeat(4, 1).setRotation(0, Math.PI / 2 - next, 0);
            }
        }

        //  An orb, which reflects the sky.
        world.addCylinder(0, 0.5, 0, 1.2, 1, 'marble', null, 24).setTextureRepeat(4, 1);
        world.addSphere(0, 2.1, 0, 1.1, null, null, 32).setReflection(1);

        //  Each sky, the way its sun shines, and the colors which suit it.
        this.skies = [
            { key: 'day', light: [ -0.5, -1, -0.3 ], color: 0xfff4dc, intensity: 1.1, ambient: 0x8090a8, fog: 0xa8cce6, near: 40, far: 150 },
            { key: 'dusk', light: [ 0.35, -0.12, 1 ], color: 0xff9050, intensity: 1.1, ambient: 0x4a3a5a, fog: 0xbf5c38, near: 30, far: 130 },
            { key: 'night', light: [ -0.45, -0.6, 0.7 ], color: 0x8fa8ff, intensity: 0.5, ambient: 0x1a2238, fog: 0x0d172b, near: 20, far: 100 }
        ];

        this.world = world;
        this.turning = true;

        this.setSky(0);

        //  Start between two of the stones, looking at the orb.
        world.camera.setPosition(-4.2, 1.7, 15.5).lookAt(0, 2.4, 0).setPerspective(70, 0.1, 500);

        world.createFreeControl({ speed: 5, fly: false });

        this.input.keyboard.on('keydown-ONE', () => this.setSky(0));
        this.input.keyboard.on('keydown-TWO', () => this.setSky(1));
        this.input.keyboard.on('keydown-THREE', () => this.setSky(2));

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.turning = !this.turning;
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    setSky (index)
    {
        const world = this.world;
        const sky = this.skies[index];

        this.current = sky;

        world.setSky(sky.key);
        world.setAmbientColor(sky.ambient);
        world.setFog(sky.fog, sky.near, sky.far);
    }

    update (time, delta)
    {
        const world = this.world;
        const sky = this.current;

        if (this.turning)
        {
            world.sky.rotationY += delta * 0.00003;
        }

        //  Turn the light as far as the sky has turned.
        const angle = world.sky.rotationY;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const light = sky.light;

        world.setDirectionalLight(light[0] * cos + light[2] * sin, light[1], light[2] * cos - light[0] * sin, sky.color, sky.intensity);

        this.label.setText([
            'Drag to look, WASD to walk',
            `Sky (1, 2, 3): ${sky.key}`,
            `Turning (SPACE): ${(this.turning) ? 'on' : 'off'}`,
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
