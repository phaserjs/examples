class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Timeline Choreographed Boss Entrance Cutscene', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.boss = this.add.sprite(400, -140, 'monsters', 'magmagolem').setScale(1.1);

        this.bannerBg = this.add.rectangle(400, 300, 800, 86, 0xaa1122, 0.85).setScale(1, 0);
        this.bannerText = this.add.text(400, 300, 'WARNING: MAGMA GOLEM APPROACHES!', {
            fontFamily: 'Arial',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#ffee66'
        }).setOrigin(0.5).setAlpha(0);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 700,
            speed: { min: 140, max: 360 },
            scale: { start: 0.65, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 560, 'Click anywhere to replay the 4-stage Phaser Timeline sequence', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffcc99'
        }).setOrigin(0.5);

        this.playCutscene();

        this.input.on('pointerdown', () => this.playCutscene());
    }

    playCutscene ()
    {
        if (this.timeline)
        {
            this.timeline.stop();
            this.timeline.destroy();
        }

        this.boss.setPosition(400, -140).setScale(1.1);
        this.bannerBg.setScale(1, 0);
        this.bannerText.setAlpha(0);

        //  Declarative time-stamped cutscene sequence via this.add.timeline()
        this.timeline = this.add.timeline([
            {
                at: 100,
                tween: {
                    targets: this.bannerBg,
                    scaleY: 1,
                    duration: 240,
                    ease: 'Back.easeOut'
                }
            },
            {
                at: 260,
                tween: {
                    targets: this.bannerText,
                    alpha: 1,
                    duration: 200
                }
            },
            {
                at: 1100,
                tween: {
                    targets: [ this.bannerBg, this.bannerText ],
                    alpha: 0,
                    duration: 260
                }
            },
            {
                at: 1350,
                tween: {
                    targets: this.boss,
                    y: 315,
                    duration: 420,
                    ease: 'Bounce.easeOut'
                }
            },
            {
                at: 1580,
                run: () =>
                {
                    this.cameras.main.shake(260, 0.02);
                    this.sparks.explode(42, 400, 385);
                }
            }
        ]);

        this.timeline.play();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a0c08',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
