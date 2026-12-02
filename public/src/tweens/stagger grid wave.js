class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Tween Stagger Grid Ripple (tweens.stagger)', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const cols = 10;
        const rows = 6;
        this.tiles = [];

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                const idx = r * cols + c;
                const x = 130 + c * 60;
                const y = 130 + r * 68;
                const color = Phaser.Display.Color.HSVToRGB((c / cols) * 0.6 + (r / rows) * 0.25, 0.75, 1).color;

                const tile = this.add.sprite(x, y, 'diamond')
                    .setScale(1.3)
                    .setTint(color)
                    .setInteractive({ useHandCursor: true });

                tile.on('pointerdown', () => this.rippleFrom(idx, cols, rows));
                this.tiles.push(tile);
            }
        }

        this.add.text(400, 560, 'Click any diamond to launch a cascading stagger wave from that exact grid cell!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#bbddff'
        }).setOrigin(0.5);

        //  Start with a center ripple immediately
        this.rippleFrom('center', cols, rows);
    }

    rippleFrom (from, cols, rows)
    {
        this.tweens.killTweensOf(this.tiles);

        for (const t of this.tiles)
        {
            t.setScale(1.3);
            t.setAngle(0);
        }

        this.tweens.add({
            targets: this.tiles,
            scale: 0.35,
            angle: 180,
            duration: 380,
            yoyo: true,
            repeat: -1,
            repeatDelay: 350,
            ease: 'Sine.easeInOut',
            delay: this.tweens.stagger(55, { grid: [ cols, rows ], from })
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
