class Example extends Phaser.Scene
{
    mapW = 180;
    mapH = 120;
    seedOffset = 1;
    seaLevel = 0.02;
    canvasTex;
    statusText;

    create ()
    {
        this.add.text(400, 16, 'Phaser.Math.HashSimplex — Procedural Biome Island Map', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 42, 'Multi-octave HashSimplex noise shaped by a radial island falloff into 6 elevation biomes', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.canvasTex = this.textures.createCanvas('islandMap', this.mapW, this.mapH);
        this.add.image(400, 294, 'islandMap').setDisplaySize(648, 432);

        const border = this.add.graphics();
        border.lineStyle(2, 0x38bdf8, 0.8);
        border.strokeRect(76, 78, 648, 432);

        this.statusText = this.add.text(400, 536, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 566, 'Click / SPACE: new island seed  |  UP / DOWN: adjust sea level', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.generateIsland();

        const reseed = () =>
        {
            this.seedOffset += 17;
            this.generateIsland();
        };

        this.input.on('pointerdown', reseed);
        this.input.keyboard.on('keydown-SPACE', reseed);
        this.input.keyboard.on('keydown-UP', () =>
        {
            this.seaLevel = Phaser.Math.Clamp(this.seaLevel + 0.06, -0.35, 0.45);
            this.generateIsland();
        });
        this.input.keyboard.on('keydown-DOWN', () =>
        {
            this.seaLevel = Phaser.Math.Clamp(this.seaLevel - 0.06, -0.35, 0.45);
            this.generateIsland();
        });
    }

    generateIsland ()
    {
        const ctx = this.canvasTex.getContext();
        const img = ctx.createImageData(this.mapW, this.mapH);
        const data = img.data;

        const noiseCfg = {
            noiseCells: [ 4, 4 ],
            noiseSeed: [ this.seedOffset, this.seedOffset + 11 ],
            noiseIterations: 4,
            noiseContributionPower: 2
        };

        for (let y = 0; y < this.mapH; y++)
        {
            const ny = (y / (this.mapH - 1)) * 2 - 1;
            for (let x = 0; x < this.mapW; x++)
            {
                const nx = (x / (this.mapW - 1)) * 2 - 1;
                const dist = Math.sqrt(nx * nx + ny * ny);
                const falloff = Math.max(0, 1 - dist * 1.15);

                const n = Phaser.Math.HashSimplex([ x / this.mapW, y / this.mapH ], noiseCfg);
                const h = (n * 0.65 + 0.25) * falloff - (1 - falloff) * 0.45 - this.seaLevel;

                let r, g, b;
                if (h < -0.14)
                {
                    r = 14; g = 48; b = 96;      //  Deep ocean
                }
                else if (h < 0.0)
                {
                    r = 28; g = 98; b = 152;     //  Shallow coast
                }
                else if (h < 0.07)
                {
                    r = 226; g = 204; b = 142;   //  Sandy beach
                }
                else if (h < 0.24)
                {
                    r = 58; g = 148; b = 78;     //  Grassland
                }
                else if (h < 0.40)
                {
                    r = 34; g = 104; b = 58;     //  Forest
                }
                else if (h < 0.54)
                {
                    r = 114; g = 118; b = 126;   //  Mountain rock
                }
                else
                {
                    r = 236; g = 242; b = 248;   //  Snow peak
                }

                const idx = (y * this.mapW + x) * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = 255;
            }
        }

        ctx.putImageData(img, 0, 0);
        this.canvasTex.refresh();

        this.statusText.setText(
            `Seed: #${this.seedOffset}   |   Sea Level: ${this.seaLevel.toFixed(2)}   |   Biomes: Ocean / Coast / Sand / Grass / Forest / Rock / Snow`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1320',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
