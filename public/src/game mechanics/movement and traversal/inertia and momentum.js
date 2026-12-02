class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('buoy', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'space');

        //  Space reference markers so drifting motion stands out clearly
        const coords = [ [ 150, 175 ], [ 650, 185 ], [ 210, 445 ], [ 610, 435 ], [ 400, 300 ] ];
        for (const [ bx, by ] of coords)
        {
            this.add.circle(bx, by, 18, 0x38bdf8, 0.1).setStrokeStyle(1, 0x38bdf8, 0.45);
            this.add.image(bx, by, 'buoy').setScale(0.55).setAlpha(0.7);
        }

        //  Vector & drift trail overlay
        this.gfx = this.add.graphics();
        this.trail = [];

        //  Thruster particles
        this.exhaust = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            speed: { min: 40, max: 110 },
            scale: { start: 0.35, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        });

        //  Ship with low-friction Arcade damping so momentum carries over
        this.ship = this.physics.add.sprite(290, 315, 'ship').setScale(1.45);
        this.ship.setDamping(true);
        this.ship.setDrag(0.992);
        this.ship.setMaxVelocity(320);
        this.ship.setVelocity(195, 70);
        this.ship.setRotation(-0.65);

        //  Header & Velocity HUD
        this.add.text(400, 28, 'Inertia & Momentum', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 78, 440, 40, 0x0b1426, 0.85).setStrokeStyle(2, 0x38bdf8);
        this.stateText = this.add.text(196, 78, 'THRUSTING', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ff9f1c'
        }).setOrigin(0, 0.5);

        this.add.text(320, 78, 'SPEED:', { fontFamily: 'monospace', fontSize: '13px', color: '#cbd5e1' }).setOrigin(0, 0.5);
        this.add.rectangle(376, 78, 165, 14, 0x1e293b).setOrigin(0, 0.5);
        this.speedBar = this.add.rectangle(376, 78, 100, 14, 0x38bdf8).setOrigin(0, 0.5);

        //  Legend for velocity vs thrust vectors
        this.add.text(24, 526, '■ Cyan arrow = Velocity (Momentum)    ■ Orange arrow = Ship Facing / Thrust', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e2e8f0',
            backgroundColor: '#0b1426aa',
            padding: { x: 8, y: 4 }
        });

        this.add.text(400, 570, 'LEFT / RIGHT to rotate  •  UP / SPACE / Hold Click to thrust  •  Release to drift with inertia!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.manual = false;
        this.pointerDown = false;
        this.demoTimer = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.pointerDown = true;
        });

        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });
    }

    drawArrow (x1, y1, x2, y2, color)
    {
        this.gfx.lineStyle(3, color, 0.95);
        this.gfx.lineBetween(x1, y1, x2, y2);
        const angle = Math.atan2(y2 - y1, x2 - x1);
        const head = 10;
        this.gfx.lineBetween(x2, y2, x2 - Math.cos(angle - 0.5) * head, y2 - Math.sin(angle - 0.5) * head);
        this.gfx.lineBetween(x2, y2, x2 - Math.cos(angle + 0.5) * head, y2 - Math.sin(angle + 0.5) * head);
    }

    update (time, delta)
    {
        let thrusting = false;

        if (!this.manual)
        {
            //  Auto-demo: pulses thrust while turning so Velocity and Facing vectors visibly diverge!
            this.demoTimer = (this.demoTimer + delta) % 3400;
            this.ship.setAngularVelocity(this.demoTimer < 1800 ? 68 : -52);
            thrusting = (this.demoTimer > 280 && this.demoTimer < 1100) || (this.demoTimer > 2100 && this.demoTimer < 2650);
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.ship.setAngularVelocity(-210);
            }
            else if (this.cursors.right.isDown)
            {
                this.ship.setAngularVelocity(210);
            }
            else
            {
                this.ship.setAngularVelocity(0);
            }

            thrusting = this.cursors.up.isDown || this.spaceKey.isDown || this.pointerDown;

            if (this.cursors.down.isDown)
            {
                this.ship.setVelocity(this.ship.body.velocity.x * 0.94, this.ship.body.velocity.y * 0.94);
            }
        }

        if (thrusting)
        {
            this.physics.velocityFromRotation(this.ship.rotation, 290, this.ship.body.acceleration);
            const tailX = this.ship.x - Math.cos(this.ship.rotation) * 28;
            const tailY = this.ship.y - Math.sin(this.ship.rotation) * 28;
            this.exhaust.emitParticleAt(tailX, tailY, 2);
            this.stateText.setText('THRUSTING').setColor('#ff9f1c');
        }
        else
        {
            this.ship.setAcceleration(0);
            this.stateText.setText('DRIFTING').setColor('#38bdf8');
        }

        this.physics.world.wrap(this.ship, 24);

        const vx = this.ship.body.velocity.x;
        const vy = this.ship.body.velocity.y;
        const speed = Math.hypot(vx, vy);
        this.speedBar.width = 165 * Phaser.Math.Clamp(speed / 320, 0, 1);

        //  Drift trail
        const last = this.trail[this.trail.length - 1];
        if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.ship.x, this.ship.y) > 10)
        {
            this.trail.push({ x: this.ship.x, y: this.ship.y });
            if (this.trail.length > 35)
            {
                this.trail.shift();
            }
        }

        this.gfx.clear();
        for (let i = 1; i < this.trail.length; i++)
        {
            const a = this.trail[i - 1];
            const b = this.trail[i];
            if (Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) < 80)
            {
                this.gfx.lineStyle(2.5, 0x38bdf8, (i / this.trail.length) * 0.65);
                this.gfx.lineBetween(a.x, a.y, b.x, b.y);
            }
        }

        //  Draw Velocity (cyan) and Facing / Thrust (orange) arrows from ship center
        if (speed > 12)
        {
            this.drawArrow(this.ship.x, this.ship.y, this.ship.x + vx * 0.42, this.ship.y + vy * 0.42, 0x38bdf8);
        }
        const fLen = thrusting ? 82 : 52;
        this.drawArrow(
            this.ship.x,
            this.ship.y,
            this.ship.x + Math.cos(this.ship.rotation) * fLen,
            this.ship.y + Math.sin(this.ship.rotation) * fLen,
            0xff9f1c
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0e1a',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
