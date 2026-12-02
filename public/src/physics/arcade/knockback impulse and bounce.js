class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Radial Explosion Knockback Impulse', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.bodies = this.physics.add.group();

        for (let i = 0; i < 28; i++)
        {
            const x = Phaser.Math.Between(120, 680);
            const y = Phaser.Math.Between(120, 480);
            const obj = this.bodies.create(x, y, i % 2 === 0 ? 'crate' : 'orb')
                .setScale(1.3)
                .setCollideWorldBounds(true)
                .setBounce(0.75)
                .setDrag(120);
            obj.body.setMass(i % 2 === 0 ? 1.4 : 0.8);
        }

        this.physics.add.collider(this.bodies, this.bodies);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 450,
            speed: { min: 140, max: 360 },
            scale: { start: 0.55, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.detonate(pointer.x, pointer.y);
        });

        //  Fire an initial center blast so crates & shockwave ring are mid-flight
        this.time.delayedCall(250, () => this.detonate(400, 300));

        this.add.text(400, 562, 'Click anywhere to detonate a radial shockwave pushing nearby Arcade bodies outward', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffdd88'
        }).setOrigin(0.5);
    }

    detonate (x, y)
    {
        const blastRadius = 260;
        const maxForce = 560;

        //  Visual shockwave ring
        const ring = this.add.circle(x, y, 16).setStrokeStyle(5, 0xffcc44, 0.95);
        this.tweens.add({
            targets: ring,
            scale: blastRadius / 16,
            alpha: 0,
            duration: 380,
            ease: 'Quad.easeOut',
            onComplete: () => ring.destroy()
        });

        this.sparks.explode(26, x, y);
        this.cameras.main.shake(120, 0.008);

        //  Apply inverse-distance radial velocity impulse to every body within blastRadius
        this.bodies.children.forEach((obj) =>
        {
            const dist = Phaser.Math.Distance.Between(x, y, obj.x, obj.y);
            if (dist < blastRadius)
            {
                const angle = Phaser.Math.Angle.Between(x, y, obj.x, obj.y);
                const strength = (1 - dist / blastRadius) * maxForce;
                obj.body.velocity.x += Math.cos(angle) * strength;
                obj.body.velocity.y += Math.sin(angle) * strength;
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
