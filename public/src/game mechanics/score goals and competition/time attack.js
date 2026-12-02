class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.image('car', 'assets/sprites/car90.png');
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'grass').setDisplaySize(800, 600).setTint(0x4b7a54);

        //  Title
        this.add.text(400, 26, 'Time Attack', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top-down oval circuit geometry
        this.cx = 400;
        this.cy = 335;
        this.rx = 268;
        this.ry = 148;
        this.drawTrack();

        //  Stopwatch & Best Record HUD
        this.add.rectangle(400, 86, 740, 62, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.text(62, 66, 'LAP TIME', { font: 'bold 12px Arial', fill: '#94a3b8' });
        this.clockBitmap = this.add.bitmapText(62, 86, 'atari', '00:02.45', 20).setTint(0xfde047);

        this.add.text(318, 66, 'BEST RECORD', { font: 'bold 12px Arial', fill: '#94a3b8' });
        this.bestBitmap = this.add.bitmapText(318, 86, 'atari', '00:05.60', 20).setTint(0x4ade80);

        this.deltaText = this.add.text(596, 86, 'SPLIT  -0.24s', {
            font: 'bold 18px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);

        //  Infield telemetry board
        this.add.rectangle(400, 335, 290, 126, 0x0f172a, 0.88).setStrokeStyle(2, 0x334155);
        this.lapHeader = this.add.text(400, 294, 'LAP 2  —  BOOST READY', {
            font: 'bold 14px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);
        this.historyText = this.add.text(400, 344, 'LAP 1:  05.60s  ★ BEST\nS1 SPLIT:  -0.24s', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0',
            align: 'center',
            lineSpacing: 8
        }).setOrigin(0.5);

        //  Racer sprite & turbo exhaust flares
        this.car = this.add.image(400, 187, 'car').setScale(1.45);
        this.exhaust = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 30, max: 90 },
            lifespan: 300,
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Start mid-lap past Sector 1 so thumbnail immediately shows action & split delta
        this.progress = 0.22;
        this.laneOffset = -12;
        this.lapTime = 1.18;
        this.bestTime = 5.60;
        this.bestS1 = 1.42;
        this.lapNumber = 2;
        this.s1Passed = false;
        this.boosting = false;
        this.lastLaps = [ 5.60 ];

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Hold SPACE or Click for Turbo Boost  |  UP / DOWN Tightens Racing Line  |  R Resets Lap', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
        this.input.on('pointerdown', () =>
        {
            this.boosting = true;
        });
        this.input.on('pointerup', () =>
        {
            this.boosting = false;
        });
    }

    drawTrack ()
    {
        const g = this.add.graphics();

        //  Outer red/white curb ring
        g.lineStyle(86, 0xdc2626, 1);
        g.strokeEllipse(this.cx, this.cy, this.rx * 2, this.ry * 2);

        //  Asphalt road surface
        g.lineStyle(74, 0x1e293b, 1);
        g.strokeEllipse(this.cx, this.cy, this.rx * 2, this.ry * 2);

        //  Center racing groove
        g.lineStyle(2, 0x64748b, 0.7);
        g.strokeEllipse(this.cx, this.cy, this.rx * 2, this.ry * 2);

        //  Checkered Start / Finish Line at top center (angle = -PI/2)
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
        this.add.text(fx, fy - 52, 'FINISH', { font: 'bold 12px Arial', fill: '#4ade80', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);

        //  Sector 1 gate on right straightaway
        const s1x = this.cx + this.rx;
        const s1y = this.cy;
        g.lineStyle(4, 0x38bdf8, 0.9);
        g.lineBetween(s1x - 36, s1y, s1x + 36, s1y);
        this.add.text(s1x + 48, s1y, 'S1', { font: 'bold 13px Arial', fill: '#38bdf8', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
    }

    formatTime (sec)
    {
        const mins = Math.floor(sec / 60);
        const rem = (sec % 60).toFixed(2).padStart(5, '0');
        return `${String(mins).padStart(2, '0')}:${rem}`;
    }

    finishLap ()
    {
        const isRecord = this.lapTime < this.bestTime;
        if (isRecord)
        {
            this.bestTime = this.lapTime;
            this.bestBitmap.setText(this.formatTime(this.bestTime));
            this.deltaText.setText('★ NEW RECORD!').setColor('#fde047');

            const pop = this.add.text(400, 190, `NEW RECORD!  ${this.lapTime.toFixed(2)}s`, {
                font: 'bold 26px Arial',
                fill: '#fde047',
                stroke: '#000000',
                strokeThickness: 6
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: 150, alpha: 0, duration: 1300, onComplete: () => pop.destroy() });
        }
        else
        {
            const diff = (this.lapTime - this.bestTime).toFixed(2);
            this.deltaText.setText(`LAP +${diff}s`).setColor('#f87171');
        }

        this.lastLaps.unshift(Number(this.lapTime.toFixed(2)));
        this.lastLaps = this.lastLaps.slice(0, 3);
        this.lapNumber++;
        this.lapTime = 0;
        this.s1Passed = false;
        this.updateHistory();
    }

    updateHistory ()
    {
        const lines = this.lastLaps.map((t, i) =>
        {
            const mark = t <= this.bestTime + 0.005 ? '  ★ BEST' : '';
            return `LAP ${this.lapNumber - 1 - i}:  ${t.toFixed(2)}s${mark}`;
        });
        this.historyText.setText(lines.join('\n'));
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.progress = 0;
            this.lapTime = 0;
            this.s1Passed = false;
        }

        //  Inner racing line = tighter radius = faster lap!
        if (this.cursors.up.isDown)
        {
            this.laneOffset = Math.max(-22, this.laneOffset - 70 * dt);
        }
        else if (this.cursors.down.isDown)
        {
            this.laneOffset = Math.min(22, this.laneOffset + 70 * dt);
        }

        const turbo = this.boosting || this.cursors.space.isDown || (this.progress > 0.2 && this.progress < 0.45);
        const lineBonus = 1 - (this.laneOffset * 0.004);
        const speed = (turbo ? 0.215 : 0.172) * lineBonus;

        this.lapTime += dt;
        this.progress += speed * dt;

        //  Check Sector 1 split at 25% of circuit
        if (!this.s1Passed && this.progress >= 0.25)
        {
            this.s1Passed = true;
            const diff = this.lapTime - this.bestS1;
            const sign = diff <= 0 ? '' : '+';
            this.deltaText.setText(`S1  ${sign}${diff.toFixed(2)}s`).setColor(diff <= 0 ? '#4ade80' : '#f87171');
            if (diff < 0)
            {
                this.bestS1 = this.lapTime;
            }
        }

        if (this.progress >= 1)
        {
            this.progress -= 1;
            this.finishLap();
        }

        //  Position & orient car along ellipse
        const theta = -Math.PI / 2 + this.progress * Math.PI * 2;
        const rx = this.rx + this.laneOffset;
        const ry = this.ry + this.laneOffset;
        const x = this.cx + Math.cos(theta) * rx;
        const y = this.cy + Math.sin(theta) * ry;
        const dx = -Math.sin(theta) * rx;
        const dy = Math.cos(theta) * ry;

        this.car.setPosition(x, y).setRotation(Math.atan2(dy, dx));
        if (turbo && Math.random() < 0.65)
        {
            this.exhaust.emitParticleAt(x - Math.cos(this.car.rotation) * 18, y - Math.sin(this.car.rotation) * 18, 1);
        }

        this.clockBitmap.setText(this.formatTime(this.lapTime));
        this.lapHeader.setText(turbo ? `LAP ${this.lapNumber}  —  TURBO ACTIVE!` : `LAP ${this.lapNumber}  —  HOLD SPACE TO BOOST`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
