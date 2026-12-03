//  Phaser 4.3 PR check: #7338 TilemapGPULayer tile rotation.
//  Every combination of flipX, flipY and rotation (0, 90, 180, 270) is drawn by a CPU TilemapLayer
//  and a TilemapGPULayer, so the two can be compared pixel for pixel.

class Example extends Phaser.Scene
{
    create ()
    {
        const size = 32;
        const tex = this.textures.createCanvas('tiles', size * 2, size);
        const ctx = tex.context;

        //  Tile 0: an asymmetric marker, so every orientation looks different
        ctx.fillStyle = '#1e88e5';
        ctx.fillRect(0, 0, size, size);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, 2, 20, 6);
        ctx.fillRect(2, 2, 6, 26);
        ctx.fillStyle = '#e53935';
        ctx.fillRect(22, 22, 8, 8);
        ctx.fillStyle = '#fdd835';
        ctx.fillRect(24, 2, 6, 4);

        //  Tile 1: plain
        ctx.fillStyle = '#43a047';
        ctx.fillRect(size, 0, size, size);

        tex.refresh();

        //  4 columns of rotation, 4 rows of flip combinations
        const data = [];

        for (let r = 0; r < 4; r++)
        {
            data.push([ 0, 0, 0, 0 ]);
        }

        const orient = (layerData) =>
        {
            for (let row = 0; row < 4; row++)
            {
                for (let col = 0; col < 4; col++)
                {
                    const tile = layerData.data[row][col];

                    tile.flipX = (row === 1 || row === 3);
                    tile.flipY = (row === 2 || row === 3);
                    tile.rotation = col * Math.PI / 2;
                }
            }
        };

        const cpuMap = this.make.tilemap({ data: data, tileWidth: size, tileHeight: size });
        const cpuTiles = cpuMap.addTilesetImage('tiles', 'tiles', size, size, 0, 0);
        orient(cpuMap.layers[0]);
        cpuMap.createLayer(0, cpuTiles, 40, 60, false).setScale(2);

        const gpuMap = this.make.tilemap({ data: data, tileWidth: size, tileHeight: size });
        const gpuTiles = gpuMap.addTilesetImage('tiles', 'tiles', size, size, 0, 0);
        orient(gpuMap.layers[0]);
        this.gpuLayer = gpuMap.createLayer(0, gpuTiles, 420, 60, true).setScale(2);

        //  A GPU layer with no rotated tiles should not need the rotation shader feature
        const plainMap = this.make.tilemap({ data: [ [ 1, 0, 1, 0 ] ], tileWidth: size, tileHeight: size });
        const plainTiles = plainMap.addTilesetImage('tiles', 'tiles', size, size, 0, 0);
        plainMap.layers[0].data[0][1].flipX = true;
        plainMap.layers[0].data[0][3].rotation = Math.PI;
        this.plainLayer = plainMap.createLayer(0, plainTiles, 420, 400, true);

        this.add.text(40, 20, 'CPU TilemapLayer', { fontSize: '18px' });
        this.add.text(420, 20, 'GPU TilemapGPULayer', { fontSize: '18px' });
        this.add.text(40, 340, 'Columns: 0, 90, 180, 270 degrees\nRows: none, flipX, flipY, both', { fontSize: '16px' });
        this.add.text(420, 370, 'GPU layer with no 90/270 tiles', { fontSize: '14px' });

        this.frames = 0;
    }

    update ()
    {
        this.frames++;

        if (this.frames === 5)
        {
            const gpuLayer = this.gpuLayer;
            const plainLayer = this.plainLayer;

            this.game.renderer.snapshot(function (image)
            {
                const canvas = document.createElement('canvas');
                canvas.width = image.width;
                canvas.height = image.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(image, 0, 0);

                const cpu = ctx.getImageData(40, 60, 256, 256).data;
                const gpu = ctx.getImageData(420, 60, 256, 256).data;

                let different = 0;

                for (let i = 0; i < cpu.length; i += 4)
                {
                    if (cpu[i] !== gpu[i] || cpu[i + 1] !== gpu[i + 1] || cpu[i + 2] !== gpu[i + 2])
                    {
                        different++;
                    }
                }

                window.rotationResult = {
                    comparedPixels: cpu.length / 4,
                    differentPixels: different,
                    rotatedLayerUsesFeature: gpuLayer._hasSwappedAxes,
                    plainLayerUsesFeature: plainLayer._hasSwappedAxes
                };
            });
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
