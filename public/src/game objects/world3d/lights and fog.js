//  The lighting of a World3D: an ambient color, one directional light, and
//  point lights, worked out for each pixel. It draws the nearest of the point
//  lights to the camera, up to World3D.maxLights, which is 8 by default.
//
//  Fog fades the world to a color with distance.
//
//  Press F to turn the fog on and off, D for the directional light, and
//  the up and down arrow keys to change maxLights.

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
        world.setAmbientColor(0x181c28);
        world.setFog(0x05070c, 6, 26);

        world.addPlane(0, 0, 0, 16, 64, 'retro', 'office-marble').setTextureRepeat(8, 32);
        world.addPlane(0, 4, 0, 16, 64, 'retro', 'office-ceiling-tile').setTextureRepeat(8, 32).setRotation(Math.PI, 0, 0);

        //  The walls of the hall face inwards.
        world.addWall(-8, 32, -8, -32, 4, 0, 'retro', 'office-stone-panel').setTextureRepeat(32, 2);
        world.addWall(8, -32, 8, 32, 4, 0, 'retro', 'office-stone-panel').setTextureRepeat(32, 2);

        //  Two rows of columns.
        for (let z = -30; z <= 30; z += 4)
        {
            world.addCylinder(-4, 2, z, 0.6, 4, 'retro', 'office-stone-column', 12).setTextureRepeat(2, 2);
            world.addCylinder(4, 2, z, 0.6, 4, 'retro', 'office-stone-column', 12).setTextureRepeat(2, 2);
        }

        //  Point lights, each with an orb to show where it is.
        const colors = [ 0xff4040, 0x40ff60, 0x4080ff, 0xffd040, 0xff40ff, 0x40ffff ];

        this.lamps = [];

        for (let i = 0; i < 24; i++)
        {
            const color = colors[i % colors.length];
            const light = world.addLight(0, 0, 0, 7, color, 1.8);

            const orb = world.addBillboard(0, 0, 0, 'orb')
                .setUpright(false)
                .setOrigin(0.5, 0.5)
                .setSize(0.3, 0.3)
                .setTint(color)
                .setLighting(false)
                .setBlendMode(Phaser.BlendModes.ADD);

            this.lamps.push({ light, orb, phase: i * 1.7 });
        }

        world.camera.setPosition(0, 1.7, 30);

        this.world = world;
        this.fog = true;
        this.sun = false;

        this.input.keyboard.on('keydown-F', () =>
        {
            this.fog = !this.fog;

            if (this.fog)
            {
                world.setFog(0x05070c, 6, 26);
            }
            else
            {
                world.clearFog();
            }
        });

        this.input.keyboard.on('keydown-D', () =>
        {
            this.sun = !this.sun;

            world.setDirectionalLight(-0.5, -1, -0.4, 0xffffff, (this.sun) ? 0.7 : 0);
        });

        this.input.keyboard.on('keydown-UP', () =>
        {
            world.maxLights = Math.min(32, world.maxLights * 2);
        });

        this.input.keyboard.on('keydown-DOWN', () =>
        {
            world.maxLights = Math.max(1, world.maxLights / 2);
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const t = time / 1000;
        const world = this.world;

        this.lamps.forEach((lamp, i) =>
        {
            const z = -30 + ((i * 2.6 + t * 1.5) % 60);
            const x = Math.sin(t * 0.7 + lamp.phase) * 6;
            const y = 1.5 + Math.sin(t + lamp.phase) * 0.8;

            lamp.light.setPosition(x, y, z);
            lamp.orb.setPosition(x, y, z);
        });

        //  Walk slowly up and down the hall.
        world.camera.setPosition(Math.sin(t * 0.25) * 2, 1.7, Math.cos(t * 0.1) * 26);
        world.camera.lookAt(0, 1.6, world.camera.z - 10);

        this.label.setText([
            `Point lights: ${world.lights.length}, drawing the nearest ${Math.min(world.maxLights, world.lights.length)} (up and down)`,
            `Fog: ${(this.fog) ? 'on' : 'off'} (F)   Directional light: ${(this.sun) ? 'on' : 'off'} (D)`,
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
