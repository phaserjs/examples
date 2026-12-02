class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('tiles', 'assets/tilemaps/tiles/drawtiles-spaced.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        const map = this.make.tilemap({ tileWidth: 32, tileHeight: 32, width: 25, height: 19 });
        const tileset = map.addTilesetImage('tiles', null, 32, 32, 1, 2);
        this.layer = map.createBlankLayer('dungeon', tileset, 0, 0);

        //  Create a tiled stone dungeon floor with walls and pillars
        this.layer.weightedRandomize([
            { index: 1, weight: 8 },
            { index: 2, weight: 2 },
            { index: 4, weight: 1 }
        ]);
        this.layer.fill(3, 6, 4, 1, 10);
        this.layer.fill(3, 18, 4, 1, 10);

        //  Glowing torch sprite following the pointer
        this.torch = this.add.sprite(400, 300, 'flares', 'yellow')
            .setScale(0.7)
            .setBlendMode(Phaser.BlendModes.ADD);

        this.lightRadius = 210;
        this.manual = false;

        this.input.on('pointermove', (p) =>
        {
            this.manual = true;
            this.torch.setPosition(p.x, p.y);
        });

        this.add.text(400, 26, 'Tilemap Dynamic Torch Lighting via layer.forEachTile()', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 570, 'Move pointer to carry the lantern — each tile computes distance-based tint brightness', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffdd88',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
    }

    update (time)
    {
        if (!this.manual)
        {
            this.torch.x = 400 + Math.cos(time * 0.0014) * 210;
            this.torch.y = 300 + Math.sin(time * 0.002) * 140;
        }

        //  Subtle warm torch flicker
        const radius = this.lightRadius + Math.sin(time * 0.015) * 12;

        this.layer.forEachTile((tile) =>
        {
            const tx = tile.getCenterX();
            const ty = tile.getCenterY();
            const dist = Phaser.Math.Distance.Between(this.torch.x, this.torch.y, tx, ty);
            const lit = Phaser.Math.Clamp(1 - dist / radius, 0.14, 1);

            //  Warm amber-gold falloff toward deep blue shadows
            const r = Math.round(Phaser.Math.Linear(24, 255, lit));
            const g = Math.round(Phaser.Math.Linear(34, 235, lit));
            const b = Math.round(Phaser.Math.Linear(64, 195, lit));

            tile.tint = Phaser.Display.Color.GetColor(r, g, b);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090d16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
