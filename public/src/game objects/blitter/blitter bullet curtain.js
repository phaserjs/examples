class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Blitter High-Speed Spiral Bullet Curtain (500 Bobs)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(10);

        //  A single Blitter batches hundreds of lightweight Bob sprites in one ultra-fast WebGL draw pass!
        this.blitter = this.add.blitter(0, 0, 'orb');
        this.bobs = [];
        this.emitAngle = 0;

        for (let i = 0; i < 420; i++)
        {
            const bob = this.blitter.create(-100, -100);
            bob.data = { active: false, vx: 0, vy: 0 };
            this.bobs.push(bob);
        }

        //  Pre-simulate 60 steps so the swirling spiral curtain is already filled on frame 1!
        for (let step = 0; step < 75; step++)
        {
            this.stepCurtain(16.666);
        }

        this.add.text(400, 565, 'Blitter renders hundreds of flat Bob objects with minimal CPU overhead', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#88ddff'
        }).setOrigin(0.5).setDepth(10);
    }

    spawnBob (angle, speed)
    {
        for (const bob of this.bobs)
        {
            if (!bob.data.active)
            {
                bob.x = 389;
                bob.y = 289;
                bob.alpha = 1;
                bob.data.active = true;
                bob.data.vx = Math.cos(angle) * speed;
                bob.data.vy = Math.sin(angle) * speed;
                return;
            }
        }
    }

    stepCurtain (delta)
    {
        const dt = delta / 1000;
        this.emitAngle += 0.14;

        //  Emit 4 spiral arms each tick
        for (let arm = 0; arm < 4; arm++)
        {
            this.spawnBob(this.emitAngle + (arm * Math.PI) / 2, 185);
        }

        for (const bob of this.bobs)
        {
            if (!bob.data.active)
            {
                continue;
            }

            bob.x += bob.data.vx * dt;
            bob.y += bob.data.vy * dt;

            if (bob.x < -30 || bob.x > 830 || bob.y < -30 || bob.y > 630)
            {
                bob.data.active = false;
                bob.x = -100;
                bob.y = -100;
            }
        }
    }

    update (time, delta)
    {
        this.stepCurtain(delta);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
