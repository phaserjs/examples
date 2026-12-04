//  The camera of a World3D can be orthographic, which has no perspective:
//  things don't get smaller with distance. Looking down at an angle, it gives
//  the isometric view of a strategy game.
//
//  Camera3D.setOrthographic takes the height of the view, in the units of the
//  world. Press SPACE to switch between orthographic and perspective.
//
//  The yellow box follows the pointer: Camera3D.getRay works for both kinds of camera.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('dirt', 'assets/textures/retro-256/industrial-dirt.png');
        this.load.image('grass', 'assets/textures/retro-256/castle-grass.png');
        this.load.image('stone', 'assets/textures/retro-256/castle-wall.png');
        this.load.image('tree', 'assets/sprites/tree-european.png');
    }

    create ()
    {
        //  Drawn at twice the size of the game, and scaled down, which smooths the edges.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x2b3a4a);
        world.setAmbientColor(0x8088a0);
        world.setDirectionalLight(-0.7, -1, -0.3, 0xfff0d8, 0.8);

        //  A board of square columns, of different heights.
        const size = 14;

        this.tiles = [];

        for (let z = 0; z < size; z++)
        {
            for (let x = 0; x < size; x++)
            {
                const level = Math.max(0, Math.round(Math.sin(x * 0.55) * Math.cos(z * 0.45) * 2.2 + 0.6));
                const height = 0.5 + level * 0.5;
                const texture = (level === 0) ? 'dirt' : (level < 3) ? 'grass' : 'stone';

                const tile = world.addBox(x - size / 2 + 0.5, height / 2, z - size / 2 + 0.5, 1, height, 1, texture);

                tile.data = { top: height };

                this.tiles.push(tile);

                if (level === 1 && (x * 7 + z * 13) % 5 === 0)
                {
                    world.addBillboard(tile.x, height, tile.z, 'tree').setSizeToFrame(1.4 / 124);
                }
            }
        }

        this.cursor = world.addBox(0, 0, 0, 1.04, 0.1, 1.04).setTint(0xffe040).setLighting(false).setVisible(false);

        this.world = world;
        this.orthographic = true;

        world.camera.setOrthographic(14, 0.1, 100);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.orthographic = !this.orthographic;

            if (this.orthographic)
            {
                world.camera.setOrthographic(14, 0.1, 100);
            }
            else
            {
                world.camera.setPerspective(40, 0.1, 100);
            }
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const world = this.world;
        const angle = Math.PI / 4 + Math.sin(time / 4000) * 0.4;

        world.camera.setPosition(Math.cos(angle) * 20, 16, Math.sin(angle) * 20).lookAt(0, 0.5, 0);

        const hit = world.hitTestPointer(this.input.activePointer, undefined, this.tiles);

        if (hit)
        {
            this.cursor.setPosition(hit.mesh.x, hit.mesh.data.top + 0.05, hit.mesh.z).setVisible(true);
        }
        else
        {
            this.cursor.setVisible(false);
        }

        this.label.setText([
            `Camera: ${(this.orthographic) ? 'orthographic, 14 units high' : 'perspective, with a field of view of 40 degrees'} (SPACE)`,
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
