class GameScene extends Phaser.Scene
{
    constructor ()
    {
        super('GameScene');
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.score = 0;
        this.combo = 0;

        //  Launch the independent HUD Scene in parallel
        this.scene.launch('HudScene');

        //  Spawn clickable stars that emit game events instead of touching HUD objects directly
        for (let i = 0; i < 9; i++)
        {
            const x = 150 + (i % 3) * 250;
            const y = 185 + Math.floor(i / 3) * 140;

            const star = this.add.sprite(x, y, 'star')
                .setScale(0.75)
                .setInteractive({ useHandCursor: true });

            star.on('pointerdown', () =>
            {
                this.score += 100;
                this.combo++;

                //  Emit decoupled event on this Scene's EventEmitter
                this.events.emit('score-updated', this.score, this.combo);

                this.tweens.add({
                    targets: star,
                    scale: { from: 1.05, to: 0.75 },
                    angle: star.angle + 72,
                    duration: 240,
                    ease: 'Back.easeOut'
                });
            });
        }

        this.add.text(400, 560, 'Click any star — GameScene emits "score-updated" and HudScene reacts independently', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff'
        }).setOrigin(0.5);

        //  Emit an initial event so the HUD starts with a live score readout
        this.time.delayedCall(150, () =>
        {
            this.score = 300;
            this.combo = 3;
            this.events.emit('score-updated', this.score, this.combo);
        });
    }
}

class HudScene extends Phaser.Scene
{
    constructor ()
    {
        super('HudScene');
    }

    create ()
    {
        this.add.rectangle(400, 34, 780, 52, 0x0c1a30, 0.88).setStrokeStyle(2, 0x66ccff);

        this.scoreText = this.add.text(36, 34, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffee66'
        }).setOrigin(0, 0.5);

        this.comboText = this.add.text(764, 34, 'COMBO x0', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#66ffaa'
        }).setOrigin(1, 0.5);

        //  Subscribe to GameScene's events and clean up automatically on shutdown
        const gameScene = this.scene.get('GameScene');

        const onScore = (score, combo) =>
        {
            this.scoreText.setText(`SCORE: ${score}`);
            this.comboText.setText(`COMBO x${combo}`);
            this.tweens.add({ targets: this.scoreText, scale: { from: 1.2, to: 1 }, duration: 150 });
        };

        gameScene.events.on('score-updated', onScore);

        this.events.once('shutdown', () =>
        {
            gameScene.events.off('score-updated', onScore);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: [ GameScene, HudScene ]
};

const game = new Phaser.Game(config);
