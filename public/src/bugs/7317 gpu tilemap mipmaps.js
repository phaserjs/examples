//  #7317: A TilemapGPULayer should not draw lines between its tiles when mipmaps are enabled.
//  The game uses mipmapFilter LINEAR_MIPMAP_LINEAR. The tileset is a 256 x 256 (power of two)
//  texture of solid colored tiles, and every tile in the layer is the red one, so the layer
//  should be solid red at any zoom. The pixels are checked after rendering and any that are
//  not red, such as lines between the tiles, are counted. Click to change the zoom.

class Example extends Phaser.Scene
{
    zooms = [ 1, 0.75, 0.6, 0.45, 0.3 ];
    zoomIndex = 0;

    create ()
    {
        //  Create a 4 x 4 tileset of solid colored 64 x 64 tiles
        const colors = [ '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#00ffff', '#ff00ff', '#ffffff', '#888888' ];

        const canvas = this.textures.createCanvas('tiles', 256, 256);
        const ctx = canvas.getContext();

        for (let i = 0; i < 16; i++)
        {
            ctx.fillStyle = colors[i % colors.length];
            ctx.fillRect((i % 4) * 64, Math.floor(i / 4) * 64, 64, 64);
        }

        canvas.refresh();

        //  Every tile is index 0, the red tile
        const data = [];

        for (let y = 0; y < 40; y++)
        {
            data.push(new Array(40).fill(0));
        }

        const map = this.make.tilemap({ data, tileWidth: 64, tileHeight: 64 });
        const tileset = map.addTilesetImage('tiles');

        map.createLayer(0, tileset, 0, 0, true);

        this.cameras.main.setOrigin(0, 0);

        this.text = this.add.text(10, 10, '', { backgroundColor: '#000000' }).setScrollFactor(0);

        this.input.on('pointerdown', () =>
        {
            this.zoomIndex = (this.zoomIndex + 1) % this.zooms.length;
            this.measure();
        });

        this.measure();
    }

    measure ()
    {
        const zoom = this.zooms[this.zoomIndex];

        this.cameras.main.setZoom(zoom);

        this.game.events.once('postrender', () =>
        {
            const gl = this.game.renderer.gl;
            const width = 800;
            const height = 500;
            const pixels = new Uint8Array(width * height * 4);

            //  Read the area below the text
            gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);

            let bad = 0;

            for (let i = 0; i < pixels.length; i += 4)
            {
                if (pixels[i] < 250 || pixels[i + 1] > 5 || pixels[i + 2] > 5)
                {
                    bad++;
                }
            }

            const result = `zoom ${zoom}: ${bad} pixels that aren't red`;

            this.text.setText(result + '\nClick to change the zoom');

            window.mipmapResults = window.mipmapResults || {};
            window.mipmapResults[zoom] = bad;
        });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
