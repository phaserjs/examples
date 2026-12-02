class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('missile', 'assets/sprites/shmup-ship2.png');
        this.load.image('target', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Homing Missiles (Angle.RotateTo + velocityFromRotation)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.target = this.physics.add.sprite(600, 300, 'target').setScale(1.8);
        this.missiles = this.physics.add.group();

        this.trail = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 340,
            speed: { min: 15, max: 45 },
            scale: { start: 0.32, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.boom = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            lifespan: 500,
            speed: { min: 90, max: 240 },
            scale: { start: 0.55, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.physics.add.overlap(this.missiles, this.target, (target, missile) =>
        {
            this.boom.explode(18, missile.x, missile.y);
            missile.destroy();
        });

        this.usePointer = false;
        this.input.on('pointermove', (p) =>
        {
            this.usePointer = true;
            this.target.setPosition(p.x, p.y);
        });

        this.input.on('pointerdown', () => this.spawnMissile());

        //  Launch initial salvo + periodic missiles
        this.spawnMissile();
        this.spawnMissile();
        this.time.addEvent({
            delay: 900,
            loop: true,
            callback: () =>
            {
                if (this.missiles.getLength() < 6)
                {
                    this.spawnMissile();
                }
            }
        });

        this.add.text(400, 560, 'Move pointer to steer the UFO — click anywhere to launch another homing missile', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffcc88'
        }).setOrigin(0.5);
    }

    spawnMissile ()
    {
        const side = Phaser.Math.Between(0, 3);
        const x = side === 0 ? 40 : (side === 1 ? 760 : Phaser.Math.Between(80, 720));
        const y = side === 2 ? 70 : (side === 3 ? 530 : Phaser.Math.Between(100, 500));

        const m = this.missiles.create(x, y, 'missile').setScale(1.2);
        m.rotation = Phaser.Math.Angle.Between(x, y, this.target.x, this.target.y) + Phaser.Math.FloatBetween(-1.2, 1.2);
    }

    update (time, delta)
    {
        if (!this.usePointer)
        {
            this.target.x = 400 + Math.cos(time * 0.0017) * 260;
            this.target.y = 300 + Math.sin(time * 0.0024) * 165;
        }

        const turnStep = 0.0032 * delta;

        this.missiles.children.forEach((m) =>
        {
            const desired = Phaser.Math.Angle.Between(m.x, m.y, this.target.x, this.target.y);
            m.rotation = Phaser.Math.Angle.RotateTo(m.rotation, desired, turnStep);
            this.physics.velocityFromRotation(m.rotation, 250, m.body.velocity);

            this.trail.emitParticleAt(
                m.x - Math.cos(m.rotation) * 22,
                m.y - Math.sin(m.rotation) * 22,
                1
            );
        });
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
