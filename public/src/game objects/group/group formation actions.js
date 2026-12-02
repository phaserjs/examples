class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('baddie', 'assets/sprites/space-baddie.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Group Batch Helpers (rotateAround, incXY, propertyValueInc)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.fleet = this.add.group({
            key: 'baddie',
            repeat: 19
        });

        Phaser.Actions.PlaceOnCircle(this.fleet.getChildren(), new Phaser.Geom.Circle(400, 310, 170));

        //  Apply stepped properties across the entire Group in single batch calls
        this.fleet.propertyValueSet('scaleX', 2.4);
        this.fleet.propertyValueSet('scaleY', 2.4);
        this.fleet.propertyValueInc('alpha', 0.35, 0.032);

        this.center = new Phaser.Math.Vector2(400, 310);

        const buttons = [
            { x: 185, label: 'toggleVisible()', fn: () => this.fleet.toggleVisible() },
            { x: 400, label: 'incXY(0, -15)', fn: () => this.fleet.incXY(0, -15) },
            { x: 615, label: 'Reset Circle', fn: () => Phaser.Actions.PlaceOnCircle(this.fleet.getChildren(), new Phaser.Geom.Circle(400, 310, 170)) }
        ];

        for (const b of buttons)
        {
            const btn = this.add.text(b.x, 545, b.label, {
                fontFamily: 'monospace',
                fontSize: '15px',
                color: '#ffffff',
                backgroundColor: '#2a2252',
                padding: { x: 14, y: 8 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#483b88'));
            btn.on('pointerout', () => btn.setBackgroundColor('#2a2252'));
            btn.on('pointerdown', b.fn);
        }
    }

    update (time, delta)
    {
        //  Rotate every member of the Group around the center in one call
        this.fleet.rotateAround(this.center, 0.0012 * delta);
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
