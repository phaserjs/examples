//  How sharp a World3D looks is up to you. It draws at the size it is given,
//  which needn't be the size it is shown at, and its textures are filtered
//  as the rest of your game's are.
//
//  Press 1, 2 or 3 to see the same hall three ways:
//
//  1. At a quarter of the size of the game, scaled up, with nothing smoothed:
//     the chunky pixels of a 32-bit console.
//  2. At the size of the game, which is what you get by default.
//  3. At twice the size of the game, scaled down to half. Each pixel on
//     screen is the average of four, which smooths the edges of everything.
//
//  The textures are 256 by 256. As that is a power of two, they have mipmaps,
//  from the mipmapFilter in the game config, so they don't shimmer in the distance.
//  For the look of the other examples, set pixelArt in the game config instead.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'office-marble.png');
        this.load.image('wall', 'castle-brick.png');
        this.load.image('column', 'castle-marble.png');
        this.load.image('ceiling', 'castle-ceiling.png');
        this.load.image('wood', 'office-wood-panel.png');
        this.load.image('tiles', 'office-tiles.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x101018);
        world.setAmbientColor(0x505868);
        world.setDirectionalLight(-0.3, -1, -0.5, 0xfff0d8, 0.6);
        world.setFog(0x101018, 16, 46);

        //  A long hall, with a row of columns down each side.
        world.addPlane(0, 0, -20, 12, 60, 'floor').setTextureRepeat(6, 30);
        world.addPlane(0, 6, -20, 12, 60, 'ceiling').setTextureRepeat(6, 30).setRotation(Math.PI, 0, 0);
        world.addWall(-6, 10, -6, -50, 6, 0, 'wall').setTextureRepeat(30, 3);
        world.addWall(6, -50, 6, 10, 6, 0, 'wall').setTextureRepeat(30, 3);
        world.addWall(-6, -50, 6, -50, 6, 0, 'wood').setTextureRepeat(6, 3);
        world.addPlane(0, 0.01, -20, 3, 60, 'tiles').setTextureRepeat(3, 60);

        for (let i = 0; i < 12; i++)
        {
            const z = 4 - i * 5;

            world.addCylinder(-4, 3, z, 0.5, 6, 'column', null, 24).setTextureRepeat(2, 4);
            world.addCylinder(4, 3, z, 0.5, 6, 'column', null, 24).setTextureRepeat(2, 4);

            if (i % 2 === 0)
            {
                world.addLight(0, 4.5, z - 2.5, 9, (i % 4 === 0) ? 0xffb060 : 0x60a0ff, 1.4);
            }
        }

        world.camera.setPosition(0, 1.7, 8).setPerspective(65, 0.1, 100);

        this.world = world;
        this.mode = 2;

        this.input.keyboard.on('keydown-ONE', () => this.setMode(1));
        this.input.keyboard.on('keydown-TWO', () => this.setMode(2));
        this.input.keyboard.on('keydown-THREE', () => this.setMode(3));

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);

        this.setMode(3);
    }

    setMode (mode)
    {
        const world = this.world;
        const sizes = { 1: 0.25, 2: 1, 3: 2 };
        const size = sizes[mode];

        this.mode = mode;

        //  The size the world is drawn at, and the scale which shows it at 800 by 600.
        world.resize(800 * size, 600 * size);
        world.setScale(1 / size);

        //  Scaled up, the low resolution is left as sharp squares. Scaled down, it is averaged.
        world.texture.setFilter((mode === 1) ? Phaser.Textures.FilterMode.NEAREST : Phaser.Textures.FilterMode.LINEAR);
    }

    update (time)
    {
        const world = this.world;

        //  Walk up and down the hall.
        world.camera.z = -14 + Math.cos(time / 6000) * 20;
        world.camera.rotationY = Math.sin(time / 3000) * 0.35;

        this.label.setText([
            'Press 1, 2 or 3 for the resolution',
            `Drawn at: ${world.width} by ${world.height}, shown at 800 by 600`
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
