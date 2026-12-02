class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 32, 'Particle Emitter Following a Moving Sprite', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.ship = this.add.sprite(400, 300, 'ship').setScale(1.8).setDepth(5);

        //  Attach the particle emitter directly to the ship using follow + dynamic onEmit angle
        this.exhaust = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'white' ],
            follow: this.ship,
            lifespan: 480,
            frequency: 18,
            quantity: 2,
            speed: { min: 60, max: 140 },
            scale: { start: 0.48, end: 0 },
            alpha: { start: 0.9, end: 0 },
            blendMode: 'ADD',
            angle: {
                onEmit: () => Phaser.Math.RadToDeg(this.ship.rotation + Math.PI) + Phaser.Math.Between(-18, 18)
            }
        });

        this.target = new Phaser.Math.Vector2(400, 300);
        this.manual = false;

        this.input.on('pointermove', (pointer) =>
        {
            this.manual = true;
            this.target.set(pointer.x, pointer.y);
        });

        this.add.text(400, 560, 'Move pointer to steer — exhaust particles emit opposite the ship heading via onEmit()', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffcc88'
        }).setOrigin(0.5);
    }

    update (time)
    {
        if (!this.manual)
        {
            this.target.x = 400 + Math.cos(time * 0.0018) * 260;
            this.target.y = 310 + Math.sin(time * 0.0036) * 145;
        }

        const prevX = this.ship.x;
        const prevY = this.ship.y;

        this.ship.x = Phaser.Math.Linear(this.ship.x, this.target.x, 0.08);
        this.ship.y = Phaser.Math.Linear(this.ship.y, this.target.y, 0.08);

        if (Phaser.Math.Distance.Between(prevX, prevY, this.ship.x, this.ship.y) > 0.5)
        {
            this.ship.rotation = Phaser.Math.Angle.Between(prevX, prevY, this.ship.x, this.ship.y);
        }

        //  Position emitter tail just behind the ship thruster
        this.exhaust.followOffset.set(
            -Math.cos(this.ship.rotation) * 28,
            -Math.sin(this.ship.rotation) * 28
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
