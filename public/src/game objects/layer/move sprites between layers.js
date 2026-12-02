class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Move Sprites Dynamically Between Layers', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Background Layer (dimmed & slightly blurred via Phaser 4 filter)
        this.backLayer = this.add.layer();
        this.backLayer.setAlpha(0.55);

        //  Divider wall sitting between Back Layer and Front Layer!
        this.add.rectangle(400, 320, 660, 72, 0x1a3a5c, 0.92).setStrokeStyle(4, 0x77ccff);
        this.add.text(400, 320, 'MIDDLE WALL (Between Back & Front Layers)', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#aaddff'
        }).setOrigin(0.5);

        //  Foreground Layer rendered cleanly in front of the divider wall
        this.frontLayer = this.add.layer();

        this.jellies = [];

        for (let i = 0; i < 5; i++)
        {
            const startFront = i % 2 === 0;
            const sprite = this.add.sprite(160 + i * 120, startFront ? 320 : 275, 'jellies', `WithShadow/Jelly${i + 1}`)
                .setScale(0.42)
                .setInteractive({ useHandCursor: true });

            //  Alternate starting layers so some peek behind the wall and others sit in front
            sprite.setData('inFront', startFront);
            (startFront ? this.frontLayer : this.backLayer).add(sprite);

            sprite.on('pointerdown', () =>
            {
                const nextFront = !sprite.getData('inFront');
                sprite.setData('inFront', nextFront);

                //  Adding a sprite to a new Layer automatically removes it from its previous Layer!
                (nextFront ? this.frontLayer : this.backLayer).add(sprite);

                this.tweens.add({
                    targets: sprite,
                    scale: { from: 0.52, to: 0.42 },
                    duration: 180,
                    ease: 'Back.easeOut'
                });
                this.refreshCount();
            });

            this.jellies.push(sprite);
        }

        this.status = this.add.text(400, 540, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.refreshCount();
    }

    refreshCount ()
    {
        this.status.setText(
            `Click any jelly to move between layers  |  Back Layer: ${this.backLayer.length}  |  Front Layer: ${this.frontLayer.length}`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
