class GameplayScene extends Phaser.Scene
{
    constructor ()
    {
        super('GameplayScene');
    }

    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Scene Pause & Resume Modal Overlay', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.stars = [];
        for (let i = 0; i < 12; i++)
        {
            const a = (i / 12) * Math.PI * 2;
            const s = this.add.sprite(400 + Math.cos(a) * 185, 310 + Math.sin(a) * 145, 'star').setScale(0.55);
            this.stars.push({ sprite: s, angle: a });
        }

        this.ship = this.add.sprite(400, 310, 'ship').setScale(2.2);

        const pauseBtn = this.add.text(710, 32, 'PAUSE (P)', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#aa3344',
            padding: { x: 14, y: 8 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const openPause = () =>
        {
            this.scene.pause();
            this.scene.launch('PauseOverlay');
        };

        pauseBtn.on('pointerdown', openPause);
        this.input.keyboard.on('keydown-P', openPause);

        this.add.text(400, 560, 'Click PAUSE (or press P) — GameplayScene freezes cleanly while PauseOverlay runs on top', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#99ddff'
        }).setOrigin(0.5);

        //  Open the pause overlay after 600ms so the modal UI is showcased cleanly
        this.time.delayedCall(600, openPause);
    }

    update (time, delta)
    {
        this.ship.rotation += 0.002 * delta;
        for (const item of this.stars)
        {
            item.angle += 0.0012 * delta;
            item.sprite.x = 400 + Math.cos(item.angle) * 185;
            item.sprite.y = 310 + Math.sin(item.angle) * 145;
            item.sprite.rotation += 0.003 * delta;
        }
    }
}

class PauseOverlay extends Phaser.Scene
{
    constructor ()
    {
        super('PauseOverlay');
    }

    create ()
    {
        //  Dimmed backdrop over the frozen GameplayScene
        this.add.rectangle(400, 300, 800, 600, 0x050a14, 0.65);

        this.add.rectangle(400, 300, 380, 240, 0x132238, 0.96).setStrokeStyle(3, 0x66ccff);

        this.add.text(400, 232, 'GAME PAUSED', {
            fontFamily: 'Arial',
            fontSize: '32px',
            fontStyle: 'bold',
            color: '#ffee66'
        }).setOrigin(0.5);

        this.add.text(400, 282, 'GameplayScene update() & timers are frozen', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);

        const resumeBtn = this.add.text(400, 352, 'RESUME GAME', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#257a4c',
            padding: { x: 26, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        const doResume = () =>
        {
            this.scene.resume('GameplayScene');
            this.scene.stop();
        };

        resumeBtn.on('pointerdown', doResume);
        this.input.keyboard.on('keydown-P', doResume);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: [ GameplayScene, PauseOverlay ]
};

const game = new Phaser.Game(config);
