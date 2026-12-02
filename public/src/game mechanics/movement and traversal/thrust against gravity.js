class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/space2.png');
        this.load.image('lander', 'assets/sprites/thrust_ship2.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'space');

        //  Rocky lunar terrain silhouette with flat central landing pad
        const terrain = this.add.graphics();
        terrain.fillStyle(0x2b3145, 1);
        terrain.lineStyle(3, 0x64748b, 1);
        const pts = [
            { x: 0, y: 600 }, { x: 0, y: 455 }, { x: 95, y: 410 },
            { x: 185, y: 465 }, { x: 265, y: 420 }, { x: 325, y: 492 },
            { x: 475, y: 492 }, { x: 545, y: 415 }, { x: 635, y: 460 },
            { x: 720, y: 395 }, { x: 800, y: 440 }, { x: 800, y: 600 }
        ];
        terrain.fillPoints(pts, true);
        terrain.strokePoints(pts, false);

        //  Glowing green landing pad
        this.padY = 490;
        this.padRect = this.add.rectangle(400, this.padY, 146, 10, 0x22ee88).setStrokeStyle(2, 0xa7f3d0);
        this.add.circle(330, this.padY - 4, 4, 0x66ffaa);
        this.add.circle(470, this.padY - 4, 4, 0x66ffaa);
        this.add.text(400, 514, 'LANDING PAD (TOUCHDOWN VY < 95)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#66ffaa'
        }).setOrigin(0.5);

        //  Animated thruster cone graphic + flame particles
        this.flameGfx = this.add.graphics();
        this.flames = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            speed: { min: 60, max: 140 },
            scale: { start: 0.45, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        });

        //  Lander with constant downward lunar gravity
        this.lander = this.physics.add.sprite(400, 250, 'lander').setScale(1.95);
        this.lander.body.setGravityY(125);
        this.lander.setCollideWorldBounds(true);

        //  Header & Flight Telemetry HUD
        this.add.text(400, 28, 'Thrust Against Gravity', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(135, 108, 224, 92, 0x0b1426, 0.85).setStrokeStyle(2, 0x475569);
        this.add.text(38, 76, 'FUEL', { fontFamily: 'monospace', fontSize: '13px', color: '#ffd166' });
        this.add.rectangle(92, 84, 138, 12, 0x1e293b).setOrigin(0, 0.5);
        this.fuelBar = this.add.rectangle(92, 84, 138, 12, 0xffd166).setOrigin(0, 0.5);

        this.telemetryText = this.add.text(38, 102, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e2e8f0',
            lineSpacing: 4
        });

        this.resultText = this.add.text(400, 150, '', {
            fontFamily: 'Arial',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#66ffaa',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 566, 'LEFT / RIGHT to rotate  •  UP / SPACE / Hold Click to fire thruster against gravity  •  R to reset', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls & state
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);

        this.fuel = 100;
        this.landed = false;
        this.manual = false;
        this.pointerDown = false;
        this.resetLander();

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

    resetLander ()
    {
        this.lander.setPosition(385, 245).setVelocity(18, 68).setAngle(6).clearTint();
        this.lander.body.setAllowGravity(true);
        this.fuel = 100;
        this.landed = false;
        this.resultText.setText('');
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (Phaser.Input.Keyboard.JustDown(this.rKey))
        {
            this.resetLander();
        }

        if (this.landed)
        {
            return;
        }

        let thrusting = false;

        if (!this.manual)
        {
            //  Auto-demo autopilot: gently aligns above the landing pad & fires braking burns
            const targetAngle = Phaser.Math.Clamp((400 - this.lander.x) * 0.25 - this.lander.body.velocity.x * 0.3, -24, 24);
            this.lander.angle = Phaser.Math.Linear(this.lander.angle, targetAngle, 0.08);

            const alt = this.padY - this.lander.y;
            const desiredVy = alt > 140 ? 55 : 36;
            thrusting = this.lander.body.velocity.y > desiredVy && this.fuel > 0;
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.lander.angle -= 125 * dt;
            }
            else if (this.cursors.right.isDown)
            {
                this.lander.angle += 125 * dt;
            }

            thrusting = (this.cursors.up.isDown || this.spaceKey.isDown || this.pointerDown) && this.fuel > 0;
        }

        this.flameGfx.clear();

        if (thrusting)
        {
            //  Ship art faces UP, so thrust angle is rotation - 90 deg
            const thrustAngle = this.lander.rotation - Math.PI / 2;
            const bx = -Math.cos(thrustAngle);
            const by = -Math.sin(thrustAngle);
            const px = -by;
            const py = bx;

            this.lander.body.setAcceleration(
                Math.cos(thrustAngle) * 285,
                Math.sin(thrustAngle) * 285
            );
            this.fuel = Math.max(0, this.fuel - 16 * dt);

            const nozX = this.lander.x + bx * 26;
            const nozY = this.lander.y + by * 26;
            const tipLen = 34 + Math.sin(time * 0.05) * 9;

            //  Vivid animated thruster cone
            this.flameGfx.fillStyle(0xff5500, 0.9);
            this.flameGfx.fillTriangle(
                nozX + px * 11, nozY + py * 11,
                nozX - px * 11, nozY - py * 11,
                nozX + bx * tipLen, nozY + by * tipLen
            );
            this.flameGfx.fillStyle(0xfff3a0, 0.95);
            this.flameGfx.fillTriangle(
                nozX + px * 6, nozY + py * 6,
                nozX - px * 6, nozY - py * 6,
                nozX + bx * (tipLen * 0.65), nozY + by * (tipLen * 0.65)
            );
            this.flames.emitParticleAt(nozX, nozY, 3);
        }
        else
        {
            this.lander.body.setAcceleration(0, 0);
        }

        //  Check landing / ground impact
        const alt = Math.max(0, Math.round(this.padY - (this.lander.y + 22)));
        const vy = Math.round(this.lander.body.velocity.y);
        this.fuelBar.width = 138 * (this.fuel / 100);
        this.telemetryText.setText(
            `ALTITUDE: ${alt} m\nV-SPEED:  ${vy} ${vy > 95 ? '(FAST!)' : '(SAFE)'}`
        ).setColor(vy > 95 ? '#ff7b7b' : '#a7f3d0');

        if (this.lander.y + 22 >= this.padY)
        {
            this.landed = true;
            this.lander.body.setAllowGravity(false);
            this.lander.setVelocity(0, 0).setAcceleration(0, 0);

            const onPad = Math.abs(this.lander.x - 400) < 66;
            const upright = Math.abs(this.lander.angle) < 18;
            const gentle = vy <= 95;

            if (onPad && upright && gentle)
            {
                this.resultText.setText('SAFE LANDING!').setColor('#66ffaa');
                this.lander.setAngle(0);
            }
            else
            {
                this.resultText.setText('HARD IMPACT!').setColor('#ff6b6b');
                this.lander.setTint(0xff5555).setTintMode(Phaser.TintModes.FILL);
                this.flames.explode(20, this.lander.x, this.lander.y);
            }

            this.time.delayedCall(1500, () =>
            {
                this.resetLander();
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1020',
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
