//  Many point lights in a World3D, drawn from tiles.
//
//  As it starts, a world draws the nearest lights to the camera, up to
//  World3D.maxLights, which is 8, and every pixel works out every one of them.
//
//  After World3D.setTiledLights, the screen is split into a grid of tiles, and
//  each pixel works out only the lights which reach its tile, at its depth.
//  So every light in view is drawn: here, 100 of them, one on each rocket.
//
//  Press T to switch between the two, and the up and down arrow keys to change
//  the number of rockets.
//
//  The text shows how many lights were drawn, of those in the world. With
//  tiled lights it should be all those in view, and none left out. Without, it
//  should be 8, and you can see the lights go on and off as the camera moves.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
        this.load.image('orb', 'assets/sprites/orb-red.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x05070c);
        world.setAmbientColor(0x141824);
        world.setFog(0x05070c, 30, 90);

        world.addPlane(0, 0, 0, 80, 80, 'retro', 'office-marble').setTextureRepeat(40, 40);

        //  The walls of the arena face inwards.
        world.addWall(-40, 40, -40, -40, 6, 0, 'retro', 'office-stone-panel').setTextureRepeat(40, 3);
        world.addWall(40, -40, 40, 40, 6, 0, 'retro', 'office-stone-panel').setTextureRepeat(40, 3);
        world.addWall(-40, -40, 40, -40, 6, 0, 'retro', 'office-stone-panel').setTextureRepeat(40, 3);
        world.addWall(40, 40, -40, 40, 6, 0, 'retro', 'office-stone-panel').setTextureRepeat(40, 3);

        //  A grid of columns, to catch the lights.
        for (let z = -32; z <= 32; z += 8)
        {
            for (let x = -32; x <= 32; x += 8)
            {
                world.addCylinder(x, 3, z, 0.7, 6, 'retro', 'office-stone-column', 12).setTextureRepeat(2, 3);
            }
        }

        //  Every light in view is drawn, with up to 16 in one tile.
        world.setTiledLights(16);

        this.world = world;
        this.rockets = [];

        this.setRockets(100);

        this.input.keyboard.on('keydown-T', () =>
        {
            if (world.tiledLights)
            {
                world.clearTiledLights();
            }
            else
            {
                world.setTiledLights(16);
            }
        });

        this.input.keyboard.on('keydown-UP', () => this.setRockets(this.rockets.length + 25));
        this.input.keyboard.on('keydown-DOWN', () => this.setRockets(this.rockets.length - 25));

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    //  Adds or removes rockets: each a point light, with an orb to show where it is.
    setRockets (count)
    {
        const world = this.world;
        const rockets = this.rockets;
        const colors = [ 0xff4040, 0x40ff60, 0x4080ff, 0xffd040, 0xff40ff, 0x40ffff ];

        count = Phaser.Math.Clamp(count, 25, 250);

        while (rockets.length > count)
        {
            const rocket = rockets.pop();

            world.removeLight(rocket.light);
            world.remove(rocket.orb);
        }

        while (rockets.length < count)
        {
            const i = rockets.length;
            const color = colors[i % colors.length];
            const light = world.addLight(0, 0, 0, 7, color, 1.8);

            const orb = world.addBillboard(0, 0, 0, 'orb')
                .setUpright(false)
                .setOrigin(0.5, 0.5)
                .setSize(0.4, 0.4)
                .setTint(color)
                .setLighting(false)
                .setBlendMode(Phaser.BlendModes.ADD);

            //  Each flies along a line across the arena, at its own height and speed.
            rockets.push({
                light,
                orb,
                angle: i * 2.399963,
                offset: ((i * 37) % 70) - 35,
                speed: 6 + (i % 7) * 2,
                phase: i * 11.3,
                height: 1 + (i % 5) * 0.8
            });
        }
    }

    update (time)
    {
        const t = time / 1000;
        const world = this.world;

        this.rockets.forEach(rocket =>
        {
            //  Back and forth along its line.
            const along = (rocket.phase + t * rocket.speed) % 152;
            const d = (along < 76) ? along - 38 : 114 - along;

            const x = Math.cos(rocket.angle) * d - Math.sin(rocket.angle) * rocket.offset;
            const z = Math.sin(rocket.angle) * d + Math.cos(rocket.angle) * rocket.offset;

            rocket.light.setPosition(x, rocket.height, z);
            rocket.orb.setPosition(x, rocket.height, z);
        });

        //  Circle the arena, looking across it.
        world.camera.setPosition(Math.sin(t * 0.1) * 34, 5, Math.cos(t * 0.1) * 34);
        world.camera.lookAt(0, 1, 0);

        this.label.setText([
            `Rockets, each with a light: ${world.lights.length} (up and down)`,
            (world.tiledLights)
                ? `Tiled lights: on (T). Up to ${world.maxTileLights} in a tile`
                : `Tiled lights: off (T). The nearest ${world.maxLights} are drawn`,
            `Lights drawn: ${world.lightsDrawn}   Left out: ${world.lightsDropped}`,
            `Draw calls: ${world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
