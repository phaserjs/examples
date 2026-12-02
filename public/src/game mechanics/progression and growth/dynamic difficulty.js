class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('medkit', 'assets/sprites/firstaid.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 468, 800, 264, 0x0f172a, 0.94);
        this.add.rectangle(400, 336, 800, 3, 0x38bdf8);

        this.add.text(400, 26, 'Dynamic Difficulty (AI Director)', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.hero = this.add.image(135, 314, 'monsters', 'hero-ranger').setOrigin(0.5, 1).setScale(0.95);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'red' ],
            lifespan: 360,
            speed: { min: 60, max: 170 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Dynamic performance (0 = struggling, 1 = dominating) & adaptive difficulty
        this.performance = 0.24;
        this.difficulty = 0.28;
        this.autoDemo = true;
        this.phase = 0;

        //  Pre-seeded telemetry curves so the adaptive relationship is visible right away
        this.perfHistory = [ 0.45, 0.58, 0.72, 0.84, 0.88, 0.76, 0.56, 0.38, 0.26, 0.24 ];
        this.diffHistory = [ 0.45, 0.52, 0.64, 0.78, 0.85, 0.80, 0.65, 0.48, 0.34, 0.28 ];
        this.sampleTimer = 0;
        this.enemies = [];

        this.directorBanner = this.add.text(400, 82, '', {
            font: 'bold 19px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Bonus medkit that appears when player is struggling
        this.medkit = this.add.image(245, 286, 'medkit').setScale(1.35);
        this.medkitLbl = this.add.text(245, 248, '+AID DROP', {
            font: 'bold 12px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Bottom-left telemetry controls
        this.add.text(44, 362, 'PLAYER PERFORMANCE', { font: 'bold 14px Arial', fill: '#38bdf8' });
        this.add.text(44, 418, 'ADAPTIVE DIFFICULTY', { font: 'bold 14px Arial', fill: '#f59e0b' });
        this.perfValTxt = this.add.text(350, 362, '', { font: 'bold 14px Arial', fill: '#e2e8f0' }).setOrigin(1, 0);
        this.diffValTxt = this.add.text(350, 418, '', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(1, 0);

        const struggleBtn = this.add.rectangle(116, 496, 144, 38, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(116, 496, 'STRUGGLING', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const dominateBtn = this.add.rectangle(278, 496, 144, 38, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(278, 496, 'DOING WELL', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        struggleBtn.on('pointerdown', () => { this.autoDemo = false; this.performance = 0.18; });
        dominateBtn.on('pointerdown', () => { this.autoDemo = false; this.performance = 0.92; });

        //  Bottom-right live telemetry sparkline graph
        this.add.text(412, 356, 'DIRECTOR TELEMETRY (Perf vs Difficulty)', { font: 'bold 13px Arial', fill: '#cbd5e1' });
        this.hudGfx = this.add.graphics();

        this.syncEnemyWave();

        this.add.text(400, 568, 'Click Enemies to boost performance, or toggle STRUGGLING / DOING WELL to watch the AI Director adapt!', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    syncEnemyWave ()
    {
        const targetCount = Math.max(1, Math.min(6, Math.round(1 + this.difficulty * 5)));
        const frames = [ 'goblin', 'imp', 'hobgoblin', 'gnoll' ];

        while (this.enemies.length < targetCount)
        {
            const idx = this.enemies.length;
            const foe = this.add.image(430 + (idx % 3) * 112, 248 + Math.floor(idx / 3) * 72, 'monsters', frames[idx % frames.length])
                .setOrigin(0.5, 1)
                .setScale(0.68)
                .setFlipX(true)
                .setInteractive({ useHandCursor: true });
            foe.baseY = foe.y;
            foe.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.sparks.explode(14, foe.x, foe.y - 40);
                this.performance = Math.min(1, this.performance + 0.16);
                foe.x = 735;
            });
            this.enemies.push(foe);
        }

        while (this.enemies.length > targetCount)
        {
            const removed = this.enemies.pop();
            removed.destroy();
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.autoDemo)
        {
            this.phase += dt * 0.55;
            this.performance = 0.52 - Math.cos(this.phase) * 0.36;
        }

        //  Director smoothly tracks player performance to tune enemy count & speed
        this.difficulty = Phaser.Math.Linear(this.difficulty, this.performance, dt * 1.4);
        this.syncEnemyWave();

        const struggling = this.difficulty < 0.45;
        this.medkit.setVisible(struggling);
        this.medkitLbl.setVisible(struggling);
        if (struggling)
        {
            this.medkit.y = 286 + Math.sin(time * 0.006) * 6;
        }

        this.directorBanner.setText(
            struggling
                ? `STRUGGLING  ->  EASING OFF (${this.enemies.length} Slow Foes + Medkit)`
                : `DOING WELL  ->  SCALING UP (${this.enemies.length} Fast Foes, Higher Pressure)`
        ).setColor(struggling ? '#4ade80' : '#f87171');

        const moveSpd = 24 + this.difficulty * 95;
        this.enemies.forEach((foe, i) =>
        {
            foe.x -= moveSpd * dt;
            foe.y = foe.baseY + Math.sin(time * 0.006 + i) * 5;
            if (foe.x < 330)
            {
                foe.x = 740;
                if (!this.autoDemo)
                {
                    this.performance = Math.max(0.1, this.performance - 0.14);
                }
            }
        });

        this.sampleTimer += delta;
        if (this.sampleTimer >= 350)
        {
            this.sampleTimer = 0;
            this.perfHistory.push(this.performance);
            this.diffHistory.push(this.difficulty);
            if (this.perfHistory.length > 26)
            {
                this.perfHistory.shift();
                this.diffHistory.shift();
            }
        }

        this.drawTelemetry();
    }

    drawTelemetry ()
    {
        this.perfValTxt.setText(`${Math.round(this.performance * 100)}%`);
        this.diffValTxt.setText(`${Math.round(this.difficulty * 100)}%`);

        this.hudGfx.clear();

        //  Performance & Difficulty horizontal bars
        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(44, 384, 306, 20, 5);
        this.hudGfx.fillStyle(0x38bdf8, 1);
        this.hudGfx.fillRoundedRect(47, 387, 300 * this.performance, 14, 4);

        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(44, 440, 306, 20, 5);
        this.hudGfx.fillStyle(0xf59e0b, 1);
        this.hudGfx.fillRoundedRect(47, 443, 300 * this.difficulty, 14, 4);

        //  Right-side telemetry line chart
        const gx = 412;
        const gy = 382;
        const gw = 344;
        const gh = 136;
        this.hudGfx.fillStyle(0x1e293b, 0.9);
        this.hudGfx.fillRoundedRect(gx, gy, gw, gh, 6);
        this.hudGfx.lineStyle(1, 0x475569, 0.8);
        this.hudGfx.strokeRoundedRect(gx, gy, gw, gh, 6);

        const drawCurve = (arr, color) =>
        {
            if (arr.length < 2)
            {
                return;
            }
            this.hudGfx.lineStyle(3, color, 1);
            this.hudGfx.beginPath();
            arr.forEach((v, idx) =>
            {
                const px = gx + 10 + (idx / Math.max(1, arr.length - 1)) * (gw - 20);
                const py = gy + gh - 12 - v * (gh - 24);
                if (idx === 0)
                {
                    this.hudGfx.moveTo(px, py);
                }
                else
                {
                    this.hudGfx.lineTo(px, py);
                }
            });
            this.hudGfx.strokePath();
        };

        drawCurve(this.perfHistory, 0x38bdf8);
        drawCurve(this.diffHistory, 0xf59e0b);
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
