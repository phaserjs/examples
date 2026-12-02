class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Matter.js Slingshot Constraint & Crate Tower', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#1b2838'
        }).setOrigin(0.5);

        //  Ground
        const floor = this.add.rectangle(400, 570, 800, 60, 0x3a7d44);
        this.matter.add.gameObject(floor, { isStatic: true });

        //  Stack a pyramid of physics crates on the right
        for (let row = 0; row < 4; row++)
        {
            const cols = 4 - row;
            for (let col = 0; col < cols; col++)
            {
                const x = 510 + row * 28 + col * 58;
                const y = 508 - row * 56;
                this.matter.add.image(x, y, 'crate', null, { restitution: 0.2, friction: 0.6 })
                    .setDisplaySize(54, 54);
            }
        }

        //  Slingshot anchor post on the left
        this.anchor = new Phaser.Math.Vector2(180, 415);
        this.add.rectangle(this.anchor.x, 495, 14, 150, 0x6b4423);
        this.add.circle(this.anchor.x, this.anchor.y, 8, 0xffcc44);

        this.bandGfx = this.add.graphics();
        this.spawnProjectile();

        //  Enable Matter mouse spring so player can pull back the projectile naturally
        this.matter.add.mouseSpring();

        this.firing = false;
        this.input.on('pointerup', () =>
        {
            if (this.elastic && this.ball && Phaser.Math.Distance.Between(this.anchor.x, this.anchor.y, this.ball.x, this.ball.y) > 30)
            {
                this.firing = true;
            }
        });

        this.add.text(400, 570, 'Drag the red ball back & release to smash the crate tower — click R to reload', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-R', () => this.spawnProjectile());
    }

    spawnProjectile ()
    {
        if (this.elastic)
        {
            this.matter.world.removeConstraint(this.elastic);
            this.elastic = null;
        }

        const circle = this.add.circle(this.anchor.x - 55, this.anchor.y + 20, 22, 0xe63946)
            .setStrokeStyle(3, 0xffffff);

        this.ball = this.matter.add.gameObject(circle, {
            shape: { type: 'circle', radius: 22 },
            density: 0.008,
            restitution: 0.5
        });

        this.elastic = this.matter.add.worldConstraint(this.ball.body, 0, 0.055, {
            pointA: { x: this.anchor.x, y: this.anchor.y }
        });
        this.firing = false;
    }

    update ()
    {
        this.bandGfx.clear();

        if (this.elastic && this.ball)
        {
            this.bandGfx.lineStyle(5, 0x3d2412, 1);
            this.bandGfx.lineBetween(this.anchor.x, this.anchor.y, this.ball.x, this.ball.y);

            //  Release the elastic once the ball zips past the anchor point!
            if (this.firing && this.ball.x > this.anchor.x + 12)
            {
                this.matter.world.removeConstraint(this.elastic);
                this.elastic = null;
                this.firing = false;

                this.time.delayedCall(2200, () => this.spawnProjectile());
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 1 },
            setBounds: true
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
