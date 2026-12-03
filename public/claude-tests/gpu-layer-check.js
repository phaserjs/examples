//  Phaser 4.3 PR check: TilemapGPULayer vs TilemapLayer
//  Covers #7433 (position applied twice), #7339 (margin != spacing stride), #7337 (second animation),
//  #7336 (empty cells transparent), #7360 (flip bleed), #7349 (precision), #7403 (CPU flipY offset)

class Example extends Phaser.Scene
{
    create ()
    {
        const tw = 32;
        const th = 32;
        const margin = 2;
        const spacing = 6;
        const cols = 4;
        const rows = 2;
        const w = margin * 2 + cols * tw + (cols - 1) * spacing;
        const h = margin * 2 + rows * th + (rows - 1) * spacing;

        const tex = this.textures.createCanvas('tiles', w, h);
        const ctx = tex.context;
        const colors = [ '#e53935', '#43a047', '#1e88e5', '#fdd835', '#8e24aa', '#00acc1', '#fb8c00', '#6d4c41' ];

        //  Magenta gutters: any wrong stride or bleed shows up as magenta
        ctx.fillStyle = '#ff00ff';
        ctx.fillRect(0, 0, w, h);

        for (let i = 0; i < cols * rows; i++)
        {
            const x = margin + (i % cols) * (tw + spacing);
            const y = margin + Math.floor(i / cols) * (th + spacing);

            ctx.fillStyle = colors[i];
            ctx.fillRect(x, y, tw, th);

            //  White L in the top-left corner shows orientation
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x + 2, y + 2, 12, 4);
            ctx.fillRect(x + 2, y + 2, 4, 16);

            ctx.fillStyle = '#000000';
            ctx.font = 'bold 14px sans-serif';
            ctx.fillText(String(i), x + 16, y + 26);
        }

        tex.refresh();

        const baseData = [
            [ 0, 1, 2, 3, 0, 1 ],
            [ 4, 5, 6, 7, 4, 5 ],
            [ 0, 1, 2, 3, 0, 1 ],
            [ 4, 5, 6, 7, 4, 5 ]
        ];

        const topData = [
            [ -1, -1, -1, -1, -1, -1 ],
            [ -1, -1, -1, -1, -1,  7 ],
            [ -1, -1, -1, -1, -1, -1 ],
            [  6, -1, -1, -1, -1, -1 ]
        ];

        const makeLayers = (x, y, gpu) =>
        {
            const base = this.make.tilemap({ data: baseData, tileWidth: tw, tileHeight: th });
            const baseTiles = base.addTilesetImage('tiles', 'tiles', tw, th, margin, spacing);

            //  Row 0: unflipped, flipX, flipY, flipX + flipY
            base.layers[0].data[0][1].flipX = true;
            base.layers[0].data[0][2].flipY = true;
            base.layers[0].data[0][3].flipX = true;
            base.layers[0].data[0][3].flipY = true;

            base.createLayer(0, baseTiles, x, y, gpu).setScale(1.25);

            const top = this.make.tilemap({ data: topData, tileWidth: tw, tileHeight: th });
            const topTiles = top.addTilesetImage('tiles', 'tiles', tw, th, margin, spacing);

            top.createLayer(0, topTiles, x, y, gpu).setScale(1.25).setAlpha(1);
        };

        this.add.text(40, 20, 'CPU TilemapLayer', { fontSize: '18px' });
        this.add.text(420, 20, 'GPU TilemapGPULayer', { fontSize: '18px' });

        makeLayers(40, 60, false);
        makeLayers(420, 60, true);

        //  Animation check: two different animated tiles on a GPU layer
        const animMap = this.make.tilemap({ data: [ [ 0, 4, 0, 4 ] ], tileWidth: tw, tileHeight: th });
        const animTiles = animMap.addTilesetImage('tiles', 'tiles', tw, th, margin, spacing);

        animTiles.tileData = {
            0: { animation: [ { tileid: 0, duration: 500 }, { tileid: 1, duration: 500 } ], animationDuration: 1000 },
            4: { animation: [ { tileid: 4, duration: 500 }, { tileid: 7, duration: 500 } ], animationDuration: 1000 }
        };

        animMap.createLayer(0, animTiles, 420, 340, true).setScale(1.25);

        this.add.text(420, 300, 'GPU anims: 0/1 cycle, 4/7 cycle', { fontSize: '16px' });
        this.add.text(40, 300, 'Expect: no magenta anywhere,\nGPU matches CPU, empty top-layer\ncells transparent.', { fontSize: '16px' });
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
