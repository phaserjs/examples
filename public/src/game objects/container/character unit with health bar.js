class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);

        this.add.text(400, 30, 'RPG Unit Container (Shadow + Sprite + Name + Health Bar)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Build three complete RPG character units as self-contained Containers
        this.units = [
            this.createUnit(200, 330, 'hero-warrior', 'Sir Aldric', 0x44ee66, 0.92),
            this.createUnit(400, 310, 'hero-mage', 'Lyra', 0x44ccff, 0.65),
            this.createUnit(600, 340, 'troll', 'Bog Troll', 0xff5544, 0.45)
        ];

        this.add.text(400, 560, 'Click any unit to make the entire Container hop together (shadow, sprite, HP bar & name)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
    }

    createUnit (x, y, frame, name, barColor, hpRatio)
    {
        const shadow = this.add.ellipse(0, 64, 90, 26, 0x000000, 0.35);
        const sprite = this.add.sprite(0, 0, 'monsters', frame).setScale(0.75);
        const barBg = this.add.rectangle(0, -82, 104, 14, 0x111111, 0.9).setStrokeStyle(2, 0xffffff);
        const barFill = this.add.rectangle(-50, -82, 100 * hpRatio, 10, barColor).setOrigin(0, 0.5);
        const label = this.add.text(0, -104, name, {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Combine all 5 parts into one Container at (x, y)
        const unit = this.add.container(x, y, [ shadow, sprite, barBg, barFill, label ]);
        unit.setSize(120, 160);
        unit.setInteractive({ useHandCursor: true });

        unit.on('pointerdown', () =>
        {
            this.tweens.add({
                targets: unit,
                y: y - 48,
                duration: 180,
                yoyo: true,
                ease: 'Quad.easeOut'
            });
        });

        return unit;
    }

    update (time)
    {
        //  Gently bob all Containers — every child moves in lockstep
        this.units.forEach((unit, i) =>
        {
            unit.x = 200 + i * 200 + Math.sin(time * 0.0018 + i * 1.4) * 28;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d5a27',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
