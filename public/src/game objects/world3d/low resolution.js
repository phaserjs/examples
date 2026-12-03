//  A World3D draws to a texture of its own, then is drawn to the Scene as an
//  Image is. So make it small, and scale it up, for the chunky pixels of a
//  32-bit console: this one is 320 by 240, shown at 800 by 600.
//
//  It is still a Game Object: it can be moved, scaled, rotated and tinted,
//  have filters, and sit above or below the rest of the Scene. The text here
//  is drawn by the Scene, at full resolution.
//
//  Click to switch between 320 by 240, 160 by 120 and 800 by 600.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
        this.load.image('ghost', 'assets/sprites/ghost.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 320, 240);

        //  Stretch it to fill the game, without smoothing.
        world.setDisplaySize(800, 600);
        world.texture.setFilter(Phaser.Textures.FilterMode.NEAREST);

        world.setBackgroundColor(0x1a1030);
        world.setAmbientColor(0x403858);
        world.setDirectionalLight(-0.3, -1, -0.4, 0xc0c0ff, 0.5);
        world.setFog(0x1a1030, 8, 28);

        world.addPlane(0, 0, 0, 40, 40, 'retro', 'crypt-floor').setTextureRepeat(20);

        //  A ring of standing stones, with lintels across them.
        for (let i = 0; i < 12; i++)
        {
            const angle = (i / 12) * Math.PI * 2;
            const x = Math.cos(angle) * 6;
            const z = Math.sin(angle) * 6;

            world.addBox(x, 1.5, z, 1, 3, 0.7, 'retro', 'crypt-stone').setTextureRepeat(1, 3).setRotation(0, -angle, 0);

            if (i % 2 === 0)
            {
                const next = ((i + 0.5) / 12) * Math.PI * 2;

                world.addBox(Math.cos(next) * 6, 3.25, Math.sin(next) * 6, 0.9, 0.5, 4, 'retro', 'crypt-stone').setTextureRepeat(4, 1).setRotation(0, -next, 0);
            }
        }

        world.addCylinder(0, 0.4, 0, 1.2, 0.8, 'retro', 'crypt-bone', 8).setTextureRepeat(4, 1);

        this.flame = world.addLight(0, 1.6, 0, 9, 0xff8030, 2);

        this.ghosts = [];

        for (let i = 0; i < 6; i++)
        {
            this.ghosts.push(world.addBillboard(0, 0, 0, 'ghost').setOrigin(0.5, 0.5).setSize(1.2, 1.2).setAlpha(0.7).setLighting(false));
        }

        this.sizes = [ [ 320, 240 ], [ 160, 120 ], [ 800, 600 ] ];
        this.size = 0;

        this.input.on('pointerdown', () =>
        {
            this.size = (this.size + 1) % this.sizes.length;

            world.resize(this.sizes[this.size][0], this.sizes[this.size][1]);

            //  The World3D takes the size of its texture, so stretch it again.
            world.setDisplaySize(800, 600);
        });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const t = time / 1000;
        const world = this.world;

        this.flame.intensity = 1.8 + Math.sin(t * 13) * 0.2 + Math.sin(t * 31) * 0.15;

        this.ghosts.forEach((ghost, i) =>
        {
            const angle = t * 0.5 + (i / 6) * Math.PI * 2;

            ghost.setPosition(Math.cos(angle) * 3.5, 1.4 + Math.sin(t * 1.5 + i) * 0.4, Math.sin(angle) * 3.5);
        });

        world.camera.setPosition(Math.cos(t * 0.2) * 11, 2.2, Math.sin(t * 0.2) * 11).lookAt(0, 1.4, 0);

        this.label.setText([
            `World3D: ${world.width} x ${world.height}, shown at ${world.displayWidth} x ${world.displayHeight} (click)`,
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
