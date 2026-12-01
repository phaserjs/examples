//  Compares Matter's resting thresholds. Before Phaser 4.3 they defaulted to 4 and 6, but since
//  Matter 0.19 the thresholds are compared against velocity rather than velocity squared, so from
//  Phaser 4.3 they default to Matter's 2 and the square root of 6. Press space to switch between
//  them. The text shows, once things have settled, how much the bodies are still moving, how far
//  they overlap, how far the top of the tower has drifted, and how many times the bouncy ball on
//  the right has bounced.

const settings = [
    { label: 'Phaser 4.3 and Matter (2, 2.449)', thresh: 2, tangent: Math.sqrt(6) },
    { label: 'Before Phaser 4.3 (4, 6)', thresh: 4, tangent: 6 }
];

class Example extends Phaser.Scene
{
    init (data)
    {
        this.index = data.index || 0;

        const setting = settings[this.index];
        const Resolver = Phaser.Physics.Matter.Matter.Resolver;

        Resolver._restingThresh = setting.thresh;
        Resolver._restingThreshTangent = setting.tangent;

        this.frames = 0;
        this.motion = 0;
        this.depth = 0;
        this.samples = 0;
    }

    create ()
    {
        this.matter.world.setBounds(0, 0, 800, 600);

        //  A tower of boxes
        this.tower = [];

        for (let i = 0; i < 12; i++)
        {
            this.tower.push(this.matter.add.rectangle(200, 575 - i * 40, 40, 40, { friction: 0.5 }));
        }

        this.towerStartX = 200;

        //  A pyramid of circles
        for (let row = 0; row < 8; row++)
        {
            for (let i = 0; i <= 7 - row; i++)
            {
                this.matter.add.circle(450 + row * 15 + i * 30, 585 - row * 27, 15, { friction: 0.5 });
            }
        }

        //  A bouncy ball. Impacts slower than the resting threshold don't bounce.
        this.ball = this.matter.add.circle(700, 250, 15, { restitution: 0.9, friction: 0, frictionAir: 0 });
        this.bounces = 0;
        this.lastVelocityY = 0;

        this.text = this.add.text(10, 10, '', { backgroundColor: '#000000' });

        this.input.keyboard.on('keydown-SPACE', () => this.scene.restart({ index: 1 - this.index }));
    }

    update ()
    {
        this.frames++;

        const velocityY = this.ball.velocity.y;

        if (this.lastVelocityY > 0.05 && velocityY < -0.05)
        {
            this.bounces++;
        }

        this.lastVelocityY = velocityY;

        //  Measure once things have settled
        if (this.frames > 180)
        {
            const bodies = this.matter.world.getAllBodies();

            bodies.forEach(body =>
            {
                if (!body.isStatic)
                {
                    this.motion += body.speed + Math.abs(body.angularVelocity) * 20;
                }
            });

            this.matter.world.engine.pairs.list.forEach(pair =>
            {
                if (pair.isActive)
                {
                    this.depth = Math.max(this.depth, pair.collision.depth);
                }
            });

            this.samples++;
        }

        const top = this.tower[this.tower.length - 1];

        this.result = {
            setting: settings[this.index].label,
            meanMotion: (this.samples) ? +(this.motion / this.samples).toFixed(4) : 0,
            maxOverlap: +this.depth.toFixed(3),
            towerDrift: +Math.abs(top.position.x - this.towerStartX).toFixed(3),
            ballBounces: this.bounces
        };

        window.thresholdResult = this.result;

        this.text.setText([
            settings[this.index].label + ' (press space to switch)',
            `Mean motion: ${this.result.meanMotion}  Max overlap: ${this.result.maxOverlap}  Tower drift: ${this.result.towerDrift}`,
            `Ball bounces: ${this.result.ballBounces}`
        ]);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 },
            debug: true
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
