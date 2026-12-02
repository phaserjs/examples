class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('breakout', 'assets/games/breakout/breakout.png', 'assets/games/breakout/breakout.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Keep bottom open so missed balls reset cleanly
        this.physics.world.setBounds(20, 68, 760, 520, true, true, true, false);

        //  Playfield frame
        const frameGfx = this.add.graphics();
        frameGfx.lineStyle(2, 0x6366f1, 0.55);
        frameGfx.strokeRect(20, 68, 760, 470);

        //  Breakout brick rows
        this.bricks = this.physics.add.staticGroup();
        this.buildBricks();

        //  Visual guides (fan of angle zones + last bounce ray + ball trail)
        this.guideGfx = this.add.graphics();

        //  Paddle & ball
        this.paddle = this.physics.add.image(400, 492, 'breakout', 'paddle1').setScale(1.45, 1.15);
        this.paddle.setImmovable(true).setCollideWorldBounds(true);

        this.ball = this.physics.add.image(465, 330, 'breakout', 'ball1').setScale(1.05);
        this.ball.setCircle(11).setBounce(1, 1).setCollideWorldBounds(true);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red' ],
            speed: { min: 60, max: 190 },
            scale: { start: 0.28, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        this.ballSpeed = 490;
        this.ballTrail = [];
        this.lastBounce = null;
        this.manual = false;
        this.demoOffset = -0.78;

        this.physics.add.collider(this.ball, this.paddle, this.hitPaddle, null, this);
        this.physics.add.collider(this.ball, this.bricks, this.hitBrick, null, this);

        //  Header & angle telemetry HUD
        this.add.text(400, 28, 'Ball Angles', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0a1a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.angleReadout = this.add.text(400, 92, 'Hit offset: -0.78  →  Steep edge bounce!', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fde047',
            stroke: '#0a0a1a',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(650, 472, 'RED EDGE = STEEP', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#f87171',
            stroke: '#0a0a1a',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.add.text(400, 566, 'Move Mouse or LEFT / RIGHT to position paddle  •  Center = Straight, Red Edges = Steep Angle!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#0a0a1a',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 0 && pointer.y > 0)
            {
                this.manual = true;
                this.paddle.x = Phaser.Math.Clamp(pointer.x, 96, 704);
            }
        });

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        //  Aim first drop straight at the paddle's left red edge so it pops steeply right around t=420ms
        this.launchOpeningShot();
    }

    buildBricks ()
    {
        this.bricks.clear(true, true);
        const colors = [ 'red1', 'yellow1', 'green1', 'blue1' ];
        for (let row = 0; row < colors.length; row++)
        {
            for (let col = 0; col < 10; col++)
            {
                const bx = 94 + col * 68;
                const by = 132 + row * 34;
                this.bricks.create(bx, by, 'breakout', colors[row]).setScale(0.95).refreshBody();
            }
        }
    }

    launchOpeningShot ()
    {
        this.paddle.x = 400;
        const bounceAngle = -Math.PI / 2 - Phaser.Math.DegToRad(51);
        this.ball.setPosition(344, 462);
        this.ball.setVelocity(Math.cos(bounceAngle) * this.ballSpeed, Math.sin(bounceAngle) * this.ballSpeed);
        this.lastBounce = { x: 344, y: 478, angle: bounceAngle, offset: -0.78 };
        this.angleReadout.setText('Hit offset: -0.78  →  Angle: -51°  (STEEP EDGE!)');
        this.ballTrail = [ { x: 344, y: 478 }, { x: 344, y: 462 } ];
    }

    hitBrick (ball, brick)
    {
        this.sparks.explode(10, brick.x, brick.y);
        brick.destroy();

        if (this.bricks.countActive() === 0)
        {
            this.buildBricks();
        }
    }

    hitPaddle (ball, paddle)
    {
        //  Normalized hit offset from -1 (left edge) to +1 (right edge)
        const halfW = paddle.displayWidth * 0.5;
        const offset = Phaser.Math.Clamp((ball.x - paddle.x) / halfW, -1, 1);

        //  Map offset to bounce angle (-90 deg +/- 66 deg)
        const maxSpread = Phaser.Math.DegToRad(66);
        const bounceAngle = -Math.PI / 2 + offset * maxSpread;

        ball.setVelocity(
            Math.cos(bounceAngle) * this.ballSpeed,
            Math.sin(bounceAngle) * this.ballSpeed
        );

        this.lastBounce = {
            x: ball.x,
            y: paddle.y - 14,
            angle: bounceAngle,
            offset
        };

        const deg = Math.round(Phaser.Math.RadToDeg(bounceAngle + Math.PI / 2));
        const zone = Math.abs(offset) > 0.58 ? 'STEEP EDGE!' : (Math.abs(offset) < 0.22 ? 'STRAIGHT CENTER' : 'MID ANGLE');
        this.angleReadout.setText(`Hit offset: ${offset.toFixed(2)}  →  Angle: ${deg > 0 ? '+' : ''}${deg}°  (${zone})`);
        this.sparks.explode(12, ball.x, paddle.y - 12);

        //  Alternate edge/center targets during auto-demo
        this.demoOffset = this.demoOffset < -0.5 ? 0.78 : (this.demoOffset > 0.5 ? 0.05 : -0.78);
    }

    update (time, delta)
    {
        if (this.manual)
        {
            if (this.cursors.left.isDown)
            {
                this.paddle.x = Phaser.Math.Clamp(this.paddle.x - 520 * (delta / 1000), 96, 704);
            }
            else if (this.cursors.right.isDown)
            {
                this.paddle.x = Phaser.Math.Clamp(this.paddle.x + 520 * (delta / 1000), 96, 704);
            }
        }
        else if (this.ball.body.velocity.y > 0 && this.lastBounce)
        {
            //  Auto-demo smoothly positions paddle to showcase edge vs center hits
            const desiredX = Phaser.Math.Clamp(this.ball.x - this.demoOffset * (this.paddle.displayWidth * 0.48), 96, 704);
            this.paddle.x = Phaser.Math.Linear(this.paddle.x, desiredX, 0.09);
        }

        //  Respawn ball if it drops off bottom
        if (this.ball.y > 555)
        {
            this.launchOpeningShot();
        }

        //  Record ball trail
        this.ballTrail.push({ x: this.ball.x, y: this.ball.y });
        if (this.ballTrail.length > 22)
        {
            this.ballTrail.shift();
        }

        this.drawGuides();
    }

    drawGuides ()
    {
        const g = this.guideGfx;
        g.clear();

        const px = this.paddle.x;
        const py = this.paddle.y;
        const halfW = this.paddle.displayWidth * 0.5;

        //  Color-coded edge & center strips underneath paddle
        g.fillStyle(0xef4444, 0.9);
        g.fillRect(px - halfW, py + 14, halfW * 0.42, 6);
        g.fillRect(px + halfW * 0.58, py + 14, halfW * 0.42, 6);

        g.fillStyle(0xfacc15, 0.85);
        g.fillRect(px - halfW * 0.58, py + 14, halfW * 0.36, 6);
        g.fillRect(px + halfW * 0.22, py + 14, halfW * 0.36, 6);

        g.fillStyle(0x38bdf8, 0.9);
        g.fillRect(px - halfW * 0.22, py + 14, halfW * 0.44, 6);

        //  Subtle bounce-angle fan preview above paddle
        const samples = [ -0.85, -0.45, 0, 0.45, 0.85 ];
        for (const s of samples)
        {
            const a = -Math.PI / 2 + s * Phaser.Math.DegToRad(66);
            const sx = px + s * halfW;
            const sy = py - 15;
            const col = Math.abs(s) > 0.6 ? 0xf87171 : (s === 0 ? 0x38bdf8 : 0xfacc15);
            g.lineStyle(2, col, 0.35);
            g.lineBetween(sx, sy, sx + Math.cos(a) * 62, sy + Math.sin(a) * 62);
        }

        //  Dashed highlight ray for the most recent paddle reflection
        if (this.lastBounce)
        {
            const { x, y, angle } = this.lastBounce;
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);
            g.lineStyle(2, 0xfde047, 0.78);
            for (let d = 10; d < 250; d += 18)
            {
                g.lineBetween(x + dx * d, y + dy * d, x + dx * (d + 9), y + dy * (d + 9));
            }
        }

        //  Glowing ball trail
        for (let i = 0; i < this.ballTrail.length; i++)
        {
            const pt = this.ballTrail[i];
            const ratio = (i + 1) / this.ballTrail.length;
            g.fillStyle(0xfde047, ratio * 0.65);
            g.fillCircle(pt.x, pt.y, 2 + ratio * 6);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120d26',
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
