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

        this.add.text(400, 28, 'Arcade Space Inertia: setDamping, velocityFromRotation & world.wrap', {
            fontFamily: 'Arial',
            fontSize: '19px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.ship = this.physics.add.sprite(400, 300, 'ship').setScale(1.8);
        //  Enable multiplicative damping (0.985 retains 98.5% speed per second -> smooth space drift)
        this.ship.setDamping(true);
        this.ship.setDrag(0.65);
        this.ship.setMaxVelocity(320);

        this.thruster = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 300,
            speed: { min: 60, max: 130 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.manual = false;

        this.hud = this.add.text(400, 560, 'LEFT/RIGHT to rotate, UP to thrust — ship wraps seamlessly around screen edges', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#88eeff'
        }).setOrigin(0.5);
    }

    update ()
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown)
        {
            this.manual = true;
        }

        let thrusting = false;

        if (this.manual)
        {
            if (this.cursors.left.isDown)
            {
                this.ship.setAngularVelocity(-220);
            }
            else if (this.cursors.right.isDown)
            {
                this.ship.setAngularVelocity(220);
            }
            else
            {
                this.ship.setAngularVelocity(0);
            }

            thrusting = this.cursors.up.isDown;
        }
        else
        {
            //  Auto-fly gentle curving arc with intermittent thrust so drift & wrap are immediately visible
            this.ship.setAngularVelocity(65);
            thrusting = true;
        }

        if (thrusting)
        {
            this.physics.velocityFromRotation(this.ship.rotation, 320, this.ship.body.acceleration);
            const tailX = this.ship.x - Math.cos(this.ship.rotation) * 30;
            const tailY = this.ship.y - Math.sin(this.ship.rotation) * 30;
            this.thruster.emitParticleAt(tailX, tailY, 1);
        }
        else
        {
            this.ship.setAcceleration(0);
        }

        //  Asteroids-style screen edge wrapping in one line!
        this.physics.world.wrap(this.ship, 24);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
