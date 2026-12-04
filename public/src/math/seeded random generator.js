class Example extends Phaser.Scene
{
    create ()
    {
        this.add.text(400, 26, 'Phaser.Math.RND — Seeded Procedural Map & weightedPick()', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.seeds = [ 'PHASER-4', 'ISLAND-42', 'DUNGEON-7', 'COSMOS-99' ];
        this.seedIdx = 0;

        this.mapGfx = this.add.graphics();

        this.seedInfo = this.add.text(400, 505, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.seeds.forEach((seed, i) =>
        {
            const btn = this.add.text(145 + i * 170, 555, `Seed: ${seed}`, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#1f4268',
                padding: { x: 12, y: 8 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', () => this.generateWorld(seed));
        });

        this.generateWorld(this.seeds[0]);
    }

    generateWorld (seed)
    {
        //  Re-seed Phaser's deterministic PRNG — same seed ALWAYS yields the exact same island!
        Phaser.Math.RND.sow([ seed ]);

        const cols = 28;
        const rows = 16;
        const tile = 24;
        const startX = 400 - (cols * tile) / 2;
        const startY = 74;

        //  weightedPick biases earlier elements to appear more frequently than later elements
        const biomes = [
            0x2d6a4f, // forest (most common)
            0x40916c, // meadow
            0x74c69d, // clearings
            0xe9c46a, // sand
            0x8d99ae, // stone
            0xf4a261  // rare gold shrine
        ];

        this.mapGfx.clear();

        let shrines = 0;
        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const dx = (c - cols / 2) / (cols / 2);
                const dy = (r - rows / 2) / (rows / 2);
                const dist = Math.hypot(dx, dy) + Phaser.Math.RND.realInRange(-0.18, 0.18);

                let color;
                if (dist > 0.88)
                {
                    color = 0x1d3557; // deep water
                }
                else if (dist > 0.72)
                {
                    color = 0x457b9d; // shallow water
                }
                else
                {
                    color = Phaser.Math.RND.weightedPick(biomes);
                    if (color === 0xf4a261) shrines++;
                }

                this.mapGfx.fillStyle(color, 1);
                this.mapGfx.fillRect(startX + c * tile, startY + r * tile, tile - 1, tile - 1);
            }
        }

        this.seedInfo.setText(
            `RND.sow(['${seed}'])  |  Rare Shrines: ${shrines}  —  Click a seed below`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1624',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
