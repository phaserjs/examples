class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.image('car', 'assets/sprites/car-yellow.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Grass infield & dark asphalt racing oval
        this.add.image(400, 300, 'grass').setDisplaySize(800, 600).setTint(0x7cb342);
        this.drawRaceTrack();

        this.skidGfx = this.add.graphics();
        this.vecGfx = this.add.graphics();
        this.skidMarks = [];

        this.smoke = this.add.particles(0, 0, 'flares', {
            frame: 'white',
            speed: { min: 10, max: 45 },
            scale: { start: 0.34, end: 0.02 },
            alpha: { start: 0.45, end: 0 },
            lifespan: 480,
            emitting: false
        });

        //  Sports car entering the top-right hairpin so it holds a deep drift through the curve
        this.car = this.add.image(505, 166, 'car').setScale(0.54);
        this.carState = {
            x: 505,
            y: 166,
            vx: 270,
            vy: 65,
            heading: 0.72
        };

        this.driftMode = true;
        this.manual = false;
        this.smokeTimer = 0;

        //  Pre-seed a smooth entry skid arc along the top-right hairpin
        for (let i = 0; i < 16; i++)
        {
            const a = -1.7 + i * 0.042;
            const px = 400 + Math.cos(a) * 265;
            const py = 314 + Math.sin(a) * 164;
            const nx = Math.cos(a);
            const ny = Math.sin(a);
            this.skidMarks.push({
                x1: px - nx * 12,
                y1: py - ny * 12,
                x2: px + nx * 12,
                y2: py + ny * 12
            });
        }

        //  Header & telemetry HUD inside infield island
        this.add.text(400, 28, 'Vehicle Handling', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 304, 240, 114, 0x0f172a, 0.84).setStrokeStyle(2, 0xfacc15, 0.85);
        this.modeTitle = this.add.text(400, 270, 'DRIFTING!', {
            fontFamily: 'Arial',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#facc15'
        }).setOrigin(0.5);

        this.telemetryText = this.add.text(400, 304, 'Speed: 290  •  Slip: 28°', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e2e8f0'
        }).setOrigin(0.5);

        this.toggleBtn = this.add.rectangle(400, 338, 170, 30, 0xd97706, 0.95)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });

        this.toggleLabel = this.add.text(400, 338, 'Tires: DRIFT (Toggle)', {
            fontFamily: 'Arial',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.toggleBtn.on('pointerdown', () =>
        {
            this.driftMode = !this.driftMode;
            this.toggleBtn.setFillStyle(this.driftMode ? 0xd97706 : 0x2563eb, 0.95);
            this.toggleLabel.setText(this.driftMode ? 'Tires: DRIFT (Toggle)' : 'Tires: HIGH GRIP (Toggle)');
        });

        this.add.text(400, 568, 'UP / DOWN: Gas & Brake  •  LEFT / RIGHT: Steer  •  Hold SPACE: Handbrake Drift  •  Green = Heading, Cyan = Velocity', {
            fontFamily: 'Arial',
            fontSize: '13px',
            color: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });
    }

    drawRaceTrack ()
    {
        const g = this.add.graphics();
        const cx = 400;
        const cy = 314;
        const rx = 265;
        const ry = 164;

        //  Outer red/white apex curb & asphalt oval
        g.lineStyle(114, 0xdc2626, 1);
        g.strokeEllipse(cx, cy, rx * 2, ry * 2);

        g.lineStyle(102, 0x272b36, 1);
        g.strokeEllipse(cx, cy, rx * 2, ry * 2);

        g.lineStyle(3, 0xffffff, 0.75);
        g.strokeEllipse(cx, cy, (rx + 46) * 2, (ry + 46) * 2);
        g.strokeEllipse(cx, cy, (rx - 46) * 2, (ry - 46) * 2);

        //  Dashed center racing line
        g.lineStyle(2, 0xfef08a, 0.45);
        for (let i = 0; i < 48; i += 2)
        {
            const a1 = (i / 48) * Math.PI * 2;
            const a2 = ((i + 1) / 48) * Math.PI * 2;
            g.lineBetween(cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry, cx + Math.cos(a2) * rx, cy + Math.sin(a2) * ry);
        }

        //  Start/finish checkered strip at bottom straight
        for (let r = 0; r < 6; r++)
        {
            for (let c = 0; c < 2; c++)
            {
                g.fillStyle((r + c) % 2 === 0 ? 0xffffff : 0x0f172a, 0.9);
                g.fillRect(392 + c * 8, 434 + r * 14, 8, 14);
            }
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.05);
        const s = this.carState;

        let throttle = 0;
        let steer = 0;
        let handbrake = this.driftMode;

        if (this.manual)
        {
            if (this.cursors.up.isDown)
            {
                throttle = 1;
            }
            else if (this.cursors.down.isDown)
            {
                throttle = -0.65;
            }

            if (this.cursors.left.isDown)
            {
                steer = -1;
            }
            else if (this.cursors.right.isDown)
            {
                steer = 1;
            }

            handbrake = this.spaceKey.isDown || this.driftMode;
        }
        else
        {
            //  Auto-demo follows the oval tangent with intentional inward oversteer for crisp drifting
            const orbitAngle = Math.atan2((s.y - 314) / 164, (s.x - 400) / 265);
            const lookAhead = orbitAngle + 0.36;
            const tx = 400 + Math.cos(lookAhead) * 265;
            const ty = 314 + Math.sin(lookAhead) * 164;
            const desiredHeading = Math.atan2(ty - s.y, tx - s.x) + (this.driftMode ? 0.58 : 0.05);
            const diff = Phaser.Math.Angle.Wrap(desiredHeading - s.heading);
            steer = Phaser.Math.Clamp(diff * 3.2, -1, 1);
            throttle = 0.92;
        }

        //  Decompose velocity into forward & lateral components (real 2D lateral-grip model)
        const fx = Math.cos(s.heading);
        const fy = Math.sin(s.heading);
        const rx = -fy;
        const ry = fx;

        let forwardVel = s.vx * fx + s.vy * fy;
        let lateralVel = s.vx * rx + s.vy * ry;

        //  Apply engine thrust & aerodynamic drag
        forwardVel += throttle * 370 * dt;
        forwardVel *= Math.pow(0.42, dt);

        //  Steer scales with speed; drifting lets the rear step out faster
        const speedFactor = Phaser.Math.Clamp(Math.abs(forwardVel) / 120, 0, 1);
        const turnRate = (handbrake ? 4.1 : 2.7) * speedFactor * Math.sign(forwardVel || 1);
        s.heading += steer * turnRate * dt;

        //  Lateral grip kills sideways slip quickly in GRIP mode, slowly in DRIFT mode
        const lateralRetention = handbrake ? 0.968 : 0.78;
        lateralVel *= Math.pow(lateralRetention, dt * 60);

        //  Reconstruct world velocity from new heading basis
        const nfx = Math.cos(s.heading);
        const nfy = Math.sin(s.heading);
        const nrx = -nfy;
        const nry = nfx;

        s.vx = nfx * forwardVel + nrx * lateralVel;
        s.vy = nfy * forwardVel + nry * lateralVel;

        s.x = Phaser.Math.Clamp(s.x + s.vx * dt, 44, 756);
        s.y = Phaser.Math.Clamp(s.y + s.vy * dt, 78, 536);

        this.car.setPosition(s.x, s.y).setRotation(s.heading);

        //  Compute slip angle between car heading and velocity direction
        const speed = Math.hypot(s.vx, s.vy);
        const velAngle = Math.atan2(s.vy, s.vx);
        const slipRad = speed > 25 ? Math.abs(Phaser.Math.Angle.Wrap(velAngle - s.heading)) : 0;
        const slipDeg = Math.round(Phaser.Math.RadToDeg(slipRad));
        const isDrifting = speed > 110 && slipDeg >= 13;

        //  Paint twin rear-wheel skid marks & smoke puffs while drifting
        if (isDrifting)
        {
            const rearX = s.x - nfx * 22;
            const rearY = s.y - nfy * 22;
            this.skidMarks.push({
                x1: rearX - nrx * 11,
                y1: rearY - nry * 11,
                x2: rearX + nrx * 11,
                y2: rearY + nry * 11
            });
            if (this.skidMarks.length > 90)
            {
                this.skidMarks.shift();
            }

            this.smokeTimer += delta;
            if (this.smokeTimer > 55)
            {
                this.smokeTimer = 0;
                this.smoke.emitParticleAt(rearX, rearY, 2);
            }
        }

        //  Render skid marks
        const sg = this.skidGfx;
        sg.clear();
        for (let i = 1; i < this.skidMarks.length; i++)
        {
            const prev = this.skidMarks[i - 1];
            const curr = this.skidMarks[i];
            if (Math.hypot(curr.x1 - prev.x1, curr.y1 - prev.y1) > 40)
            {
                continue;
            }
            const alpha = (i / this.skidMarks.length) * 0.65;
            sg.lineStyle(4, 0x090b10, alpha);
            sg.lineBetween(prev.x1, prev.y1, curr.x1, curr.y1);
            sg.lineBetween(prev.x2, prev.y2, curr.x2, curr.y2);
        }

        //  Draw heading (green) vs velocity (cyan) vectors to visualize slip angle
        const vg = this.vecGfx;
        vg.clear();
        if (speed > 20)
        {
            vg.lineStyle(3, 0x4ade80, 0.9);
            vg.lineBetween(s.x, s.y, s.x + nfx * 54, s.y + nfy * 54);
            vg.lineStyle(3, 0x38bdf8, 0.9);
            vg.lineBetween(s.x, s.y, s.x + (s.vx / speed) * 54, s.y + (s.vy / speed) * 54);
        }

        this.modeTitle.setText(isDrifting ? 'DRIFTING!' : 'GRIPPING').setColor(isDrifting ? '#facc15' : '#4ade80');
        this.telemetryText.setText(`Speed: ${Math.round(speed)}  •  Slip: ${slipDeg}°`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d4c24',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
