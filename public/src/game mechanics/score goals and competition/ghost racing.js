class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stone', 'assets/skies/darkstone.png');
        this.load.image('car', 'assets/sprites/car90.png');
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'stone').setTint(0x334155);

        //  Title
        this.add.text(400, 26, 'Ghost Racing', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Time Trial Comparison HUD
        this.add.rectangle(400, 84, 740, 58, 0x0b1120, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.text(58, 64, 'YOUR LAP', { font: 'bold 12px Arial', fill: '#fde047' });
        this.yourTimeTxt = this.add.bitmapText(58, 84, 'atari', '01.20s', 18).setTint(0xfde047);

        this.add.text(255, 64, 'GHOST RECORD', { font: 'bold 12px Arial', fill: '#38bdf8' });
        this.ghostTimeTxt = this.add.bitmapText(255, 84, 'atari', '05.40s', 18).setTint(0x38bdf8);

        this.gapText = this.add.text(516, 84, 'GAP: -0.14s AHEAD', {
            font: 'bold 17px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);

        const resetBtn = this.add.rectangle(700, 84, 114, 34, 0x1e293b)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(700, 84, 'NEW LAP (R)', { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () => this.startLap());

        //  Sweeping race circuit
        this.cx = 400;
        this.cy = 336;
        this.rx = 270;
        this.ry = 148;
        this.drawTrack();

        //  Ghost breadcrumb ribbon graphics
        this.ghostRibbon = this.add.graphics();

        //  Build initial recorded Ghost lap (5.40s baseline with slight curve variation)
        this.ghostDuration = 5.4;
        this.ghostTrack = this.buildBaselineGhost(this.ghostDuration);
        this.drawGhostRibbon();

        //  Ghost car (glowing translucent cyan hologram) & Player car (opaque)
        this.ghostGlow = this.add.circle(400, 188, 28, 0x38bdf8, 0.22);
        this.ghostCar = this.add.image(400, 188, 'car')
            .setScale(1.45)
            .setTint(0x38bdf8)
            .setTintMode(Phaser.TintModes.FILL)
            .setAlpha(0.6);
        this.ghostTag = this.add.text(400, 160, 'GHOST', {
            font: 'bold 12px Arial',
            fill: '#38bdf8',
            backgroundColor: '#0f172a',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5);

        this.playerCar = this.add.image(400, 188, 'car').setScale(1.45);
        this.playerTag = this.add.text(400, 214, 'YOU', {
            font: 'bold 12px Arial',
            fill: '#fde047',
            backgroundColor: '#0f172a',
            padding: { x: 5, y: 2 }
        }).setOrigin(0.5);

        //  Center infield legend
        this.add.rectangle(400, 336, 276, 108, 0x0b1120, 0.88).setStrokeStyle(2, 0x1e3a5f);
        this.statusText = this.add.text(400, 314, 'RACING RECORDED GHOST', {
            font: 'bold 14px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);
        this.add.text(400, 348, 'Beat the Ghost to overwrite\nthe recording with your run!', {
            font: '13px Arial',
            fill: '#cbd5e1',
            align: 'center'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 40, max: 120 },
            lifespan: 320,
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.boosting = false;
        this.autoDemo = true;
        this.startLap();

        //  Offset start into the lap with clean separation so Ghost & Player stand out immediately
        this.lapTime = 0.72;
        this.progress = 0.23;
        this.currentRecording = [];

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Hold SPACE or Hold Mouse to Boost Ahead of the Ghost  |  Finish Faster to Save a New Ghost', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 125)
            {
                this.autoDemo = false;
                this.boosting = true;
            }
        });
        this.input.on('pointerup', () =>
        {
            this.boosting = false;
        });
    }

    drawTrack ()
    {
        const g = this.add.graphics();
        g.lineStyle(88, 0x0284c7, 0.45);
        g.strokeEllipse(this.cx, this.cy, this.rx * 2, this.ry * 2);
        g.lineStyle(76, 0x1e293b, 1);
        g.strokeEllipse(this.cx, this.cy, this.rx * 2, this.ry * 2);

        //  Checkered finish gate at top center
        const fx = this.cx;
        const fy = this.cy - this.ry;
        for (let r = 0; r < 6; r++)
        {
            for (let c = 0; c < 2; c++)
            {
                g.fillStyle((r + c) % 2 === 0 ? 0xffffff : 0x0f172a, 1);
                g.fillRect(fx - 8 + c * 8, fy - 36 + r * 12, 8, 12);
            }
        }
    }

    sampleTrack (prog, laneOffset)
    {
        const theta = -Math.PI / 2 + prog * Math.PI * 2;
        const rx = this.rx + laneOffset;
        const ry = this.ry + laneOffset;
        const x = this.cx + Math.cos(theta) * rx;
        const y = this.cy + Math.sin(theta) * ry;
        const rot = Math.atan2(Math.cos(theta) * ry, -Math.sin(theta) * rx);
        return { x, y, rot };
    }

    buildBaselineGhost (duration)
    {
        const samples = [];
        const steps = 180;
        for (let i = 0; i <= steps; i++)
        {
            const frac = i / steps;
            const lane = -14 + Math.sin(frac * Math.PI * 4) * 8;
            const pose = this.sampleTrack(frac, lane);
            samples.push({ t: frac * duration, prog: frac, x: pose.x, y: pose.y, rot: pose.rot });
        }
        return samples;
    }

    drawGhostRibbon ()
    {
        this.ghostRibbon.clear();
        this.ghostRibbon.fillStyle(0x38bdf8, 0.45);
        for (let i = 0; i < this.ghostTrack.length; i += 4)
        {
            const s = this.ghostTrack[i];
            this.ghostRibbon.fillCircle(s.x, s.y, 2.5);
        }
    }

    startLap ()
    {
        this.lapTime = 0;
        this.progress = 0;
        this.currentRecording = [];
    }

    sampleGhostAt (t)
    {
        const clamped = Phaser.Math.Clamp(t, 0, this.ghostDuration);
        const arr = this.ghostTrack;
        const idx = Math.min(arr.length - 2, Math.floor((clamped / this.ghostDuration) * (arr.length - 1)));
        const a = arr[idx];
        const b = arr[idx + 1];
        const span = Math.max(0.0001, b.t - a.t);
        const f = Phaser.Math.Clamp((clamped - a.t) / span, 0, 1);
        return {
            x: Phaser.Math.Linear(a.x, b.x, f),
            y: Phaser.Math.Linear(a.y, b.y, f),
            rot: Phaser.Math.Angle.RotateTo(a.rot, b.rot, Math.PI * f),
            prog: Phaser.Math.Linear(a.prog, b.prog, f)
        };
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.startLap();
        }
        if (this.cursors.space.isDown)
        {
            this.autoDemo = false;
        }

        const turbo = this.boosting || this.cursors.space.isDown || (this.autoDemo && Math.sin(this.progress * Math.PI * 4) > -0.2);
        const speed = turbo ? 0.205 : 0.168;

        this.lapTime += dt;
        this.progress += speed * dt;

        //  Position player on outer/parallel line so both cars remain clearly distinguishable
        const pPose = this.sampleTrack(this.progress % 1, 14);
        this.playerCar.setPosition(pPose.x, pPose.y).setRotation(pPose.rot);
        this.playerTag.setPosition(pPose.x, pPose.y + 26);

        this.currentRecording.push({ t: this.lapTime, prog: this.progress, x: pPose.x, y: pPose.y, rot: pPose.rot });

        if (turbo && Math.random() < 0.5)
        {
            this.sparks.emitParticleAt(pPose.x - Math.cos(pPose.rot) * 18, pPose.y - Math.sin(pPose.rot) * 18, 1);
        }

        //  Replay Ghost sample at current lapTime
        const gPose = this.sampleGhostAt(this.lapTime);
        this.ghostGlow.setPosition(gPose.x, gPose.y);
        this.ghostCar.setPosition(gPose.x, gPose.y).setRotation(gPose.rot);
        this.ghostTag.setPosition(gPose.x, gPose.y - 26);

        //  Compute live time delta vs ghost
        const progDiff = this.progress - gPose.prog;
        const secDiff = -progDiff * this.ghostDuration;
        const ahead = secDiff <= 0;
        const sign = ahead ? '' : '+';
        this.gapText.setText(`GAP: ${sign}${secDiff.toFixed(2)}s ${ahead ? 'AHEAD' : 'BEHIND'}`)
            .setColor(ahead ? '#4ade80' : '#f87171');
        this.yourTimeTxt.setText(`${this.lapTime.toFixed(2).padStart(5, '0')}s`);

        //  Finish lap: overwrite ghost if player beat it!
        if (this.progress >= 1)
        {
            if (this.lapTime < this.ghostDuration && this.currentRecording.length > 20)
            {
                this.ghostDuration = this.lapTime;
                this.ghostTrack = this.currentRecording.slice();
                this.drawGhostRibbon();
                this.ghostTimeTxt.setText(`${this.ghostDuration.toFixed(2).padStart(5, '0')}s`);
                this.statusText.setText('★ NEW GHOST RECORD SAVED! ★').setColor('#fde047');
                this.sparks.explode(24, pPose.x, pPose.y);
            }
            else
            {
                this.statusText.setText('GHOST WON — HOLD SPACE TO BEAT IT').setColor('#38bdf8');
            }
            this.startLap();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
