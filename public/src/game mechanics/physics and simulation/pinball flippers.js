class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('ball', 'assets/sprites/shinyball.png');
        this.load.image('orb-red', 'assets/sprites/orb-red.png');
        this.load.image('orb-blue', 'assets/sprites/orb-blue.png');
        this.load.image('orb-green', 'assets/sprites/orb-green.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        const MatterBody = Phaser.Physics.Matter.Matter.Body;
        this.MatterBody = MatterBody;

        //  Pinball playfield cabinet backdrop
        const tableGfx = this.add.graphics();
        tableGfx.fillStyle(0x11152c, 0.88);
        tableGfx.fillRoundedRect(176, 66, 448, 476, 28);
        tableGfx.lineStyle(4, 0x38bdf8, 0.85);
        tableGfx.strokeRoundedRect(176, 66, 448, 476, 28);

        //  Cabinet walls & angled corners
        const wallOpts = { isStatic: true, restitution: 0.6, friction: 0.02 };
        this.matter.add.rectangle(174, 304, 18, 480, wallOpts);
        this.matter.add.rectangle(626, 304, 18, 480, wallOpts);
        this.matter.add.rectangle(400, 64, 460, 18, wallOpts);
        this.matter.add.rectangle(214, 96, 110, 18, { ...wallOpts, angle: -0.68 });
        this.matter.add.rectangle(586, 96, 110, 18, { ...wallOpts, angle: 0.68 });

        //  Funnel guide rails leading straight onto flippers
        this.matter.add.rectangle(236, 424, 152, 16, { ...wallOpts, angle: 0.54 });
        this.matter.add.rectangle(564, 424, 152, 16, { ...wallOpts, angle: -0.54 });

        tableGfx.lineStyle(10, 0x94a3b8, 0.95);
        tableGfx.lineBetween(182, 384, 294, 462);
        tableGfx.lineBetween(618, 384, 506, 462);
        tableGfx.lineBetween(180, 134, 254, 70);
        tableGfx.lineBetween(620, 134, 546, 70);

        //  Three high-restitution glowing bumpers
        const bumperSpecs = [
            { x: 318, y: 195, key: 'orb-red', color: 0xf87171, r: 28 },
            { x: 482, y: 195, key: 'orb-blue', color: 0x38bdf8, r: 28 },
            { x: 400, y: 280, key: 'orb-green', color: 0x4ade80, r: 24 }
        ];

        this.bumpers = [];
        for (const spec of bumperSpecs)
        {
            const body = this.matter.add.circle(spec.x, spec.y, spec.r, {
                isStatic: true,
                restitution: 1.45,
                label: 'bumper'
            });
            const ring = this.add.circle(spec.x, spec.y, spec.r + 5, spec.color, 0.22).setStrokeStyle(3, spec.color, 0.95);
            const sprite = this.add.image(spec.x, spec.y, spec.key).setDisplaySize(spec.r * 2, spec.r * 2);
            body.bumperMeta = { ring, sprite, color: spec.color, flash: 0 };
            this.bumpers.push(body);
        }

        //  Left & Right pivoting flippers using real Matter.js bodies + worldConstraints
        const flipGroup = this.matter.world.nextGroup(true);
        const flipOpts = {
            chamfer: { radius: 8 },
            density: 0.04,
            friction: 0.02,
            restitution: 0.5,
            collisionFilter: { group: flipGroup }
        };

        this.leftPivot = { x: 298, y: 472 };
        this.rightPivot = { x: 502, y: 472 };

        this.leftFlipper = this.matter.add.rectangle(this.leftPivot.x + 42, this.leftPivot.y, 98, 18, { ...flipOpts, label: 'leftFlipper' });
        this.matter.add.worldConstraint(this.leftFlipper, 0, 1, {
            pointA: this.leftPivot,
            pointB: { x: -42, y: 0 }
        });

        this.rightFlipper = this.matter.add.rectangle(this.rightPivot.x - 42, this.rightPivot.y, 98, 18, { ...flipOpts, label: 'rightFlipper' });
        this.matter.add.worldConstraint(this.rightFlipper, 0, 1, {
            pointA: this.rightPivot,
            pointB: { x: 42, y: 0 }
        });

        MatterBody.setAngle(this.leftFlipper, -0.46);
        MatterBody.setAngle(this.rightFlipper, -0.44);

        this.leftUp = true;
        this.rightUp = false;

        //  Pinball silver sphere launching off left flipper straight toward bumpers
        this.ball = this.matter.add.image(356, 412, 'ball', null, {
            shape: 'circle',
            restitution: 0.72,
            friction: 0.005,
            frictionAir: 0.003,
            density: 0.008,
            label: 'ball'
        }).setScale(0.88);

        this.fxGfx = this.add.graphics();
        this.ballTrail = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.3, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        //  Score, header & controls
        this.score = 0;
        this.manual = false;
        this.autoLeftPulse = 650;
        this.autoRightPulse = 0;

        this.add.text(400, 28, 'Pinball Flippers', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0d1a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.scoreText = this.add.text(92, 128, 'SCORE\n0000', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fde047',
            align: 'center'
        }).setOrigin(0.5);

        this.tiltText = this.add.text(708, 128, 'TABLE\nREADY', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#4ade80',
            align: 'center'
        }).setOrigin(0.5);

        this.add.text(400, 568, 'LEFT / RIGHT (or Z / M / Click left & right) for Flippers  •  SPACE: Nudge / Tilt table', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#0a0d1a',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Bumper & flipper impact callbacks
        this.matter.world.on('collisionstart', (event) =>
        {
            for (const pair of event.pairs)
            {
                const { bodyA, bodyB } = pair;
                const hitBumper = bodyA.label === 'bumper' ? bodyA : (bodyB.label === 'bumper' ? bodyB : null);
                const hitBall = bodyA.label === 'ball' ? bodyA : (bodyB.label === 'ball' ? bodyB : null);

                if (hitBumper && hitBall)
                {
                    this.score += 100;
                    this.scoreText.setText(`SCORE\n${String(this.score).padStart(4, '0')}`);
                    hitBumper.bumperMeta.flash = 1;
                    this.sparks.explode(14, hitBumper.position.x, hitBumper.position.y);

                    //  Crisp radial bumper kick
                    const dx = hitBall.position.x - hitBumper.position.x;
                    const dy = hitBall.position.y - hitBumper.position.y;
                    const len = Math.hypot(dx, dy) || 1;
                    MatterBody.setVelocity(hitBall, { x: (dx / len) * 11.5, y: (dy / len) * 11.5 });
                }

                const hitLeft = bodyA.label === 'leftFlipper' || bodyB.label === 'leftFlipper';
                const hitRight = bodyA.label === 'rightFlipper' || bodyB.label === 'rightFlipper';

                if (hitBall && hitLeft && this.leftUp)
                {
                    MatterBody.setVelocity(hitBall, { x: Phaser.Math.Clamp(hitBall.velocity.x + 3.5, -6, 9), y: -15.5 });
                    this.sparks.explode(8, hitBall.position.x, hitBall.position.y);
                }
                else if (hitBall && hitRight && this.rightUp)
                {
                    MatterBody.setVelocity(hitBall, { x: Phaser.Math.Clamp(hitBall.velocity.x - 3.5, -9, 6), y: -15.5 });
                    this.sparks.explode(8, hitBall.position.x, hitBall.position.y);
                }
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.zKey = this.input.keyboard.addKey('Z');
        this.mKey = this.input.keyboard.addKey('M');

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.cameras.main.shake(120, 0.008);
            MatterBody.setVelocity(this.ball.body, {
                x: this.ball.body.velocity.x + Phaser.Math.FloatBetween(-2.5, 2.5),
                y: this.ball.body.velocity.y - 5
            });
            this.tiltText.setText('TABLE\nNUDGE!').setColor('#fb923c');
            this.time.delayedCall(600, () => this.tiltText.setText('TABLE\nREADY').setColor('#4ade80'));
        });

        this.pointerSide = 0;
        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            this.pointerSide = p.x < 400 ? -1 : 1;
        });
        this.input.on('pointerup', () =>
        {
            this.pointerSide = 0;
        });

        //  Launch opening ball upward off the left flipper straight into the bumpers
        this.ball.setVelocity(3.6, -15.5);
    }

    update (time, delta)
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.zKey.isDown || this.mKey.isDown)
        {
            this.manual = true;
        }

        const bx = this.ball.x;
        const by = this.ball.y;

        if (this.manual)
        {
            this.leftUp = this.cursors.left.isDown || this.zKey.isDown || this.pointerSide === -1;
            this.rightUp = this.cursors.right.isDown || this.mKey.isDown || this.pointerSide === 1;
        }
        else
        {
            //  Auto-flipper snaps upward when ball rolls into the strike zone
            if (by > 425 && bx > 275 && bx < 402 && this.autoLeftPulse <= 0)
            {
                this.autoLeftPulse = 240;
            }
            if (by > 425 && bx >= 402 && bx < 525 && this.autoRightPulse <= 0)
            {
                this.autoRightPulse = 240;
            }

            this.autoLeftPulse = Math.max(0, this.autoLeftPulse - delta);
            this.autoRightPulse = Math.max(0, this.autoRightPulse - delta);
            this.leftUp = this.autoLeftPulse > 0;
            this.rightUp = this.autoRightPulse > 0;
        }

        //  Drive flippers smoothly between rest and active angles
        this.driveFlipper(this.leftFlipper, this.leftUp ? -0.52 : 0.44);
        this.driveFlipper(this.rightFlipper, this.rightUp ? 0.52 : -0.44);

        //  Clamp max ball velocity to prevent tunneling
        const v = this.ball.body.velocity;
        const speed = Math.hypot(v.x, v.y);
        if (speed > 17)
        {
            const scale = 17 / speed;
            this.MatterBody.setVelocity(this.ball.body, { x: v.x * scale, y: v.y * scale });
        }

        //  Relaunch ball if drained between flippers
        if (by > 565)
        {
            this.ball.setPosition(Phaser.Math.Between(310, 490), 115);
            this.ball.setVelocity(Phaser.Math.FloatBetween(-3, 3), 2);
            this.ballTrail = [];
        }

        this.ballTrail.push({ x: bx, y: by });
        if (this.ballTrail.length > 18)
        {
            this.ballTrail.shift();
        }

        this.renderDynamicParts(delta);
    }

    driveFlipper (body, targetAngle)
    {
        const diff = targetAngle - body.angle;
        const nextAngle = body.angle + Phaser.Math.Clamp(diff, -0.26, 0.26);
        this.MatterBody.setAngularVelocity(body, nextAngle - body.angle);
        this.MatterBody.setAngle(body, nextAngle);
    }

    renderDynamicParts (delta)
    {
        const g = this.fxGfx;
        g.clear();

        //  Update bumper glow rings
        for (const b of this.bumpers)
        {
            const m = b.bumperMeta;
            m.flash = Math.max(0, m.flash - delta * 0.003);
            const s = 1 + m.flash * 0.35;
            m.ring.setScale(s).setAlpha(0.25 + m.flash * 0.75);
        }

        //  Silver ball motion trail
        for (let i = 0; i < this.ballTrail.length; i++)
        {
            const pt = this.ballTrail[i];
            const ratio = (i + 1) / this.ballTrail.length;
            g.fillStyle(0xe0f2fe, ratio * 0.5);
            g.fillCircle(pt.x, pt.y, 2 + ratio * 7);
        }

        //  Draw crisp rounded flippers anchored at pivots
        this.drawFlipper(g, this.leftPivot, this.leftFlipper.angle, 1, this.leftUp);
        this.drawFlipper(g, this.rightPivot, this.rightFlipper.angle, -1, this.rightUp);
    }

    drawFlipper (g, pivot, angle, dir, active)
    {
        const tipX = pivot.x + Math.cos(angle) * 86 * dir;
        const tipY = pivot.y + Math.sin(angle) * 86 * dir;

        g.lineStyle(18, active ? 0xfde047 : 0xf97316, 1);
        g.lineBetween(pivot.x, pivot.y, tipX, tipY);
        g.lineStyle(8, 0xffffff, 0.55);
        g.lineBetween(pivot.x, pivot.y, tipX, tipY);

        g.fillStyle(0xffffff, 1);
        g.fillCircle(pivot.x, pivot.y, 9);
        g.fillStyle(0x1e293b, 1);
        g.fillCircle(pivot.x, pivot.y, 4);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1026',
    parent: 'phaser-example',
    physics: {
        default: 'matter',
        matter: {
            gravity: { y: 0.95 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
