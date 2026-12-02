class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('elephant', 'assets/sprites/elephant.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Sprite Flip X & Flip Y', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#1b2838'
        }).setOrigin(0.5);

        const states = [
            { x: 160, y: 210, fx: false, fy: false, label: 'Normal\n(false, false)' },
            { x: 320, y: 210, fx: true, fy: false, label: 'setFlipX(true)\nMirrored' },
            { x: 480, y: 210, fx: false, fy: true, label: 'setFlipY(true)\nUpside Down' },
            { x: 640, y: 210, fx: true, fy: true, label: 'setFlip(true, true)\nBoth Flipped' }
        ];

        for (const state of states)
        {
            const sprite = this.add.sprite(state.x, state.y, 'elephant')
                .setFlip(state.fx, state.fy)
                .setInteractive({ useHandCursor: true });

            const label = this.add.text(state.x, state.y + 84, state.label, {
                fontFamily: 'Arial',
                fontSize: '14px',
                color: '#1b2838',
                align: 'center'
            }).setOrigin(0.5);

            //  Click any static sprite to toggle its horizontal flip
            sprite.on('pointerdown', () =>
            {
                sprite.toggleFlipX();
                label.setText(`flipX: ${sprite.flipX}\nflipY: ${sprite.flipY}`);
            });
        }

        //  Patrolling sprite that automatically flips when reversing direction
        this.patrol = this.add.sprite(200, 460, 'elephant');
        this.patrolSpeed = 160;

        this.add.text(400, 555, 'Click any sprite above to toggleFlipX() — bottom sprite auto-flips on bounce', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#1b2838'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        this.patrol.x += this.patrolSpeed * (delta / 1000);

        if (this.patrol.x > 680)
        {
            this.patrol.x = 680;
            this.patrolSpeed = -Math.abs(this.patrolSpeed);
            this.patrol.setFlipX(true);
        }
        else if (this.patrol.x < 120)
        {
            this.patrol.x = 120;
            this.patrolSpeed = Math.abs(this.patrolSpeed);
            this.patrol.setFlipX(false);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
