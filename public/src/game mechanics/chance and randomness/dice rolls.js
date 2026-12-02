class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.createDiceTextures();

        this.add.text(400, 26, 'Dice Rolls', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top dice tray
        const tray = this.add.graphics();
        tray.fillStyle(0x0b1d15, 0.85);
        tray.fillRoundedRect(54, 56, 692, 174, 14);
        tray.lineStyle(3, 0xd4af37, 0.9);
        tray.strokeRoundedRect(54, 56, 692, 174, 14);

        this.dieA = this.add.sprite(178, 143, 'die4').setInteractive({ useHandCursor: true });
        this.add.text(255, 143, '+', { font: 'bold 34px Arial', fill: '#fde68a' }).setOrigin(0.5);
        this.dieB = this.add.sprite(332, 143, 'die5').setInteractive({ useHandCursor: true });

        this.sumText = this.add.text(448, 143, '= 9', {
            font: 'bold 46px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Skill check outcome card
        this.add.rectangle(624, 143, 206, 108, 0x111827, 0.92).setStrokeStyle(2, 0x475569);
        this.add.text(624, 110, 'SKILL CHECK: 7+', {
            font: 'bold 13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        this.resultText = this.add.text(624, 143, 'SUCCESS!', {
            font: 'bold 24px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);

        this.oddsText = this.add.text(624, 174, 'Odds: 21/36 (58.3%)', {
            font: '13px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  2d6 probability histogram panel
        tray.fillStyle(0x0f172a, 0.88);
        tray.fillRoundedRect(54, 246, 692, 232, 14);
        tray.lineStyle(2, 0x334155, 1);
        tray.strokeRoundedRect(54, 246, 692, 232, 14);

        this.countLabel = this.add.text(76, 264, '2d6 DISTRIBUTION', {
            font: 'bold 15px Arial',
            fill: '#f8fafc'
        });

        this.add.text(724, 264, 'Cyan dots = theoretical odds (peak at 7)', {
            font: '13px Arial',
            fill: '#38bdf8'
        }).setOrigin(1, 0);

        this.barGfx = this.add.graphics();
        this.counts = new Array(13).fill(0);
        this.totalRolls = 0;
        this.lastTotal = 9;
        this.rolling = false;
        this.autoDemo = true;

        this.barTexts = [];
        for (let sum = 2; sum <= 12; sum++)
        {
            const x = 112 + (sum - 2) * 57;
            this.add.text(x, 456, String(sum), {
                font: 'bold 14px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0.5);

            const txt = this.add.text(x, 430, '0', {
                font: '12px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);
            this.barTexts[sum] = txt;
        }

        //  Pre-seed a handful of rolls so the bell curve is visible immediately
        const seedTotals = [ 4, 5, 6, 6, 7, 7, 7, 8, 8, 9, 10 ];
        for (const v of seedTotals)
        {
            this.counts[v]++;
            this.totalRolls++;
        }

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive buttons
        this.makeButton(220, 514, 194, 40, 'ROLL 2d6 (SPACE)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.rollDice();
        });

        this.makeButton(428, 514, 150, 40, 'ROLL x10', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.rollBatch(10);
        });

        this.makeButton(588, 514, 120, 40, 'RESET', 0x475569, () =>
        {
            this.autoDemo = false;
            this.counts.fill(0);
            this.totalRolls = 0;
            this.redrawChart();
        });

        this.dieA.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.rollDice();
        });
        this.dieB.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.rollDice();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.rollDice();
        });

        this.add.text(400, 570, 'Click dice or press SPACE to roll 2d6 with Phaser.Math.RND.between(1, 6)  |  ROLL x10 to see the bell curve', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.redrawChart();

        //  Start cleanly landed on 4 + 5 = 9, then auto-roll every 2.6s
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.rollDice();
                }
            }
        });
    }

    createDiceTextures ()
    {
        const pips = {
            1: [ [ 50, 50 ] ],
            2: [ [ 28, 28 ], [ 72, 72 ] ],
            3: [ [ 28, 28 ], [ 50, 50 ], [ 72, 72 ] ],
            4: [ [ 28, 28 ], [ 72, 28 ], [ 28, 72 ], [ 72, 72 ] ],
            5: [ [ 28, 28 ], [ 72, 28 ], [ 50, 50 ], [ 28, 72 ], [ 72, 72 ] ],
            6: [ [ 28, 24 ], [ 72, 24 ], [ 28, 50 ], [ 72, 50 ], [ 28, 76 ], [ 72, 76 ] ]
        };

        for (let n = 1; n <= 6; n++)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0x000000, 0.35);
            g.fillRoundedRect(6, 8, 92, 92, 16);
            g.fillStyle(0xfef9ef, 1);
            g.fillRoundedRect(4, 4, 92, 92, 16);
            g.lineStyle(3, 0xd6d3d1, 1);
            g.strokeRoundedRect(4, 4, 92, 92, 16);

            g.fillStyle(n === 1 ? 0xdc2626 : 0x1e293b, 1);
            for (const [ px, py ] of pips[n])
            {
                g.fillCircle(px, py, n === 1 ? 11 : 8.5);
            }

            g.generateTexture(`die${n}`, 102, 102);
            g.destroy();
        }
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y, label, {
            font: 'bold 14px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);

        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', onClick);
        return btn;
    }

    rollDice (forcedA, forcedB)
    {
        if (this.rolling)
        {
            return;
        }

        this.rolling = true;
        this.sumText.setText('= ?').setFill('#94a3b8');
        this.resultText.setText('ROLLING...').setFill('#fde047');

        const finalA = forcedA || Phaser.Math.RND.between(1, 6);
        const finalB = forcedB || Phaser.Math.RND.between(1, 6);
        let ticks = 0;

        this.tweens.add({
            targets: [ this.dieA, this.dieB ],
            angle: { from: -16, to: 16 },
            y: 132,
            duration: 90,
            yoyo: true,
            repeat: 2
        });

        this.time.addEvent({
            delay: 65,
            repeat: 5,
            callback: () =>
            {
                ticks++;
                if (ticks < 6)
                {
                    this.dieA.setTexture(`die${Phaser.Math.RND.between(1, 6)}`);
                    this.dieB.setTexture(`die${Phaser.Math.RND.between(1, 6)}`);
                }
                else
                {
                    this.dieA.setTexture(`die${finalA}`).setAngle(0).setY(143);
                    this.dieB.setTexture(`die${finalB}`).setAngle(0).setY(143);
                    const total = finalA + finalB;
                    this.counts[total]++;
                    this.totalRolls++;
                    this.lastTotal = total;
                    this.rolling = false;

                    const hit = total >= 7;
                    this.sumText.setText(`= ${total}`).setFill(hit ? '#facc15' : '#f87171');
                    this.resultText.setText(hit ? 'SUCCESS!' : 'MISS!').setFill(hit ? '#4ade80' : '#f87171');
                    this.tweens.add({ targets: this.sumText, scale: { from: 1.35, to: 1 }, duration: 220, ease: 'Back.easeOut' });

                    if (hit)
                    {
                        this.sparks.explode(16, 448, 143);
                    }

                    this.redrawChart();
                }
            }
        });
    }

    rollBatch (n)
    {
        let a = 1;
        let b = 1;
        for (let i = 0; i < n; i++)
        {
            a = Phaser.Math.RND.between(1, 6);
            b = Phaser.Math.RND.between(1, 6);
            this.counts[a + b]++;
            this.totalRolls++;
        }

        this.lastTotal = a + b;
        this.dieA.setTexture(`die${a}`);
        this.dieB.setTexture(`die${b}`);
        const hit = this.lastTotal >= 7;
        this.sumText.setText(`= ${this.lastTotal}`).setFill(hit ? '#facc15' : '#f87171');
        this.resultText.setText(hit ? 'SUCCESS!' : 'MISS!').setFill(hit ? '#4ade80' : '#f87171');
        this.sparks.explode(14, 448, 143);
        this.redrawChart();
    }

    redrawChart ()
    {
        this.countLabel.setText(`2d6 DISTRIBUTION  (${this.totalRolls} rolls)`);
        this.barGfx.clear();

        const maxCount = Math.max(4, ...this.counts);
        const baseY = 440;
        const maxH = 128;

        for (let sum = 2; sum <= 12; sum++)
        {
            const x = 112 + (sum - 2) * 57;
            const c = this.counts[sum];
            const h = Math.round((c / maxCount) * maxH);
            const isLast = sum === this.lastTotal;

            //  Bar fill
            this.barGfx.fillStyle(isLast ? 0xfacc15 : (sum >= 7 ? 0x22c55e : 0x64748b), isLast ? 1 : 0.8);
            this.barGfx.fillRoundedRect(x - 18, baseY - h, 36, Math.max(h, 2), { tl: 4, tr: 4, bl: 0, br: 0 });

            //  Theoretical bell curve dot (out of 36 combinations)
            const ways = 6 - Math.abs(sum - 7);
            const expected = (ways / 36) * Math.max(this.totalRolls, 12);
            const dotY = baseY - Math.min(maxH, Math.round((expected / maxCount) * maxH));
            this.barGfx.fillStyle(0x38bdf8, 1);
            this.barGfx.fillCircle(x, dotY, 4);

            this.barTexts[sum].setText(String(c)).setY(baseY - h - 12).setFill(isLast ? '#fef08a' : '#cbd5e1');
        }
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
