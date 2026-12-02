class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setDisplaySize(800, 600);

        this.add.text(400, 28, 'Continuous Top-Down Y-Sorting (setDepth(y))', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(2000);

        //  Static crates whose depth equals their bottom Y edge
        const crates = [
            [ 200, 240 ], [ 400, 240 ], [ 600, 240 ],
            [ 300, 370 ], [ 500, 370 ],
            [ 200, 480 ], [ 600, 480 ]
        ];

        for (const [ x, y ] of crates)
        {
            this.add.image(x, y, 'crate').setOrigin(0.5, 1).setScale(1.15).setDepth(y);
        }

        //  Multiple patrolling monsters weaving seamlessly in front of and behind crates & each other
        const frames = [ 'hero-warrior', 'hero-mage', 'slime', 'icegolem', 'troll', 'ghost' ];
        this.walkers = frames.map((frame, i) =>
        {
            const s = this.add.sprite(160 + i * 100, 340, 'monsters', frame)
                .setOrigin(0.5, 1)
                .setScale(0.58);

            s.setData({
                cx: 400,
                cy: 345,
                rx: 180 + (i % 3) * 70,
                ry: 120 + (i % 2) * 55,
                speed: (i % 2 === 0 ? 1 : -1) * (0.001 + i * 0.0002),
                phase: i * 1.1
            });
            return s;
        });

        this.add.text(400, 566, 'Setting origin(0.5, 1) and setDepth(sprite.y) makes characters overlap naturally', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(2000);
    }

    update (time)
    {
        for (const w of this.walkers)
        {
            const a = time * w.getData('speed') + w.getData('phase');
            const nextX = w.getData('cx') + Math.cos(a) * w.getData('rx');
            w.setFlipX(nextX < w.x);
            w.x = nextX;
            w.y = w.getData('cy') + Math.sin(a * 1.4) * w.getData('ry');
            w.setDepth(w.y);
        }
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
