class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.spritesheet('hero', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        //  Title
        this.add.text(400, 26, 'Handicaps', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Handicap Tuning Panel
        this.add.rectangle(400, 96, 740, 82, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.text(64, 72, 'BEGINNER HEAD START', { font: 'bold 12px Arial', fill: '#38bdf8' });
        this.handicapValText = this.add.text(64, 94, '+38%  (228px)', { font: 'bold 22px Arial', fill: '#fde047' });

        //  Interactive - / + / Restart buttons
        const makeBtn = (x, y, w, label, fill, cb) =>
        {
            const b = this.add.rectangle(x, y, w, 38, fill, 0.95)
                .setStrokeStyle(2, 0xe2e8f0)
                .setInteractive({ useHandCursor: true });
            this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            b.on('pointerdown', cb);
        };

        makeBtn(334, 96, 76, '- 10%', 0x334155, () => this.setHandicap(this.handicapPct - 10));
        makeBtn(422, 96, 76, '+ 10%', 0x0284c7, () => this.setHandicap(this.handicapPct + 10));
        makeBtn(540, 96, 128, 'FAIR (38%)', 0x15803d, () => this.setHandicap(38));
        makeBtn(680, 96, 118, 'RESTART (R)', 0x1e293b, () => this.startRace());

        //  Two-lane stadium race track
        this.startX = 96;
        this.finishX = 700;
        this.trackLen = this.finishX - this.startX;

        this.add.rectangle(400, 344, 740, 260, 0x1e293b, 0.92).setStrokeStyle(2, 0x475569);
        this.add.rectangle(400, 282, 710, 96, 0x172554, 0.72).setStrokeStyle(1, 0x38bdf8);
        this.add.rectangle(400, 408, 710, 96, 0x3b1d2e, 0.72).setStrokeStyle(1, 0xf87171);

        //  Distance grid ticks & Checkered Finish Line
        const g = this.add.graphics();
        for (let p = 0; p <= 4; p++)
        {
            const gx = this.startX + (this.trackLen * p) / 4;
            g.lineStyle(1, 0x64748b, 0.5);
            g.lineBetween(gx, 224, gx, 464);
            this.add.text(gx, 474, `${p * 25}%`, { font: '12px Arial', fill: '#94a3b8' }).setOrigin(0.5, 0);
        }
        for (let r = 0; r < 20; r++)
        {
            for (let c = 0; c < 2; c++)
            {
                g.fillStyle((r + c) % 2 === 0 ? 0xffffff : 0x0f172a, 1);
                g.fillRect(this.finishX + c * 9, 224 + r * 12, 9, 12);
            }
        }
        this.add.text(this.finishX + 9, 206, 'FINISH', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Dynamic Handicap Advantage Bracket Graphic
        this.bracketGfx = this.add.graphics();
        this.headStartLabel = this.add.text(200, 210, 'HANDICAP HEAD START', {
            font: 'bold 13px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);

        //  Lane labels
        this.add.text(56, 250, 'BEGINNER  (Speed: 105)', { font: 'bold 13px Arial', fill: '#38bdf8' });
        this.add.text(56, 376, 'EXPERT  (Speed: 170)', { font: 'bold 13px Arial', fill: '#fca5a5' });

        //  Start Gate Markers
        this.begGate = this.add.rectangle(this.startX, 282, 5, 86, 0x4ade80);
        this.expGate = this.add.rectangle(this.startX, 408, 5, 86, 0xf87171);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'hero', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('hero', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Runners
        this.beginner = this.add.sprite(this.startX, 294, 'hero', 4).setScale(1.15).setTint(0x38bdf8);
        this.beginner.anims.timeScale = 0.85;
        this.expert = this.add.sprite(this.startX, 420, 'hero', 4).setScale(1.15).setTint(0xfde047);
        this.expert.anims.timeScale = 1.35;

        this.resultBanner = this.add.text(400, 174, 'HANDICAP BALANCES SKILL DIFFERENCE FOR A CLOSE FINISH!', {
            font: 'bold 16px Arial',
            fill: '#4ade80'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 70, max: 210 },
            lifespan: 550,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.begSpeed = 105;
        this.expSpeed = 170;
        this.handicapPct = 38;
        this.finished = false;
        this.restartDelay = 0;

        this.setHandicap(38);

        //  Start mid-sprint (~1.0s in) so thumbnail captures both runners charging in a close race
        this.beginner.x += this.begSpeed * 0.9;
        this.expert.x += this.expSpeed * 0.9;

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'LEFT / RIGHT or Buttons to Adjust Beginner Head Start (0%–65%)  |  Press R to Re-Race', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyR = this.input.keyboard.addKey('R');
    }

    setHandicap (pct)
    {
        this.handicapPct = Phaser.Math.Clamp(pct, 0, 65);
        this.startRace();
    }

    startRace ()
    {
        const offsetPx = Math.round(this.trackLen * (this.handicapPct / 100));
        const begStart = this.startX + offsetPx;

        this.handicapValText.setText(`+${this.handicapPct}%  (${offsetPx}px)`);
        this.begGate.x = begStart;
        this.beginner.setPosition(begStart, 294);
        this.expert.setPosition(this.startX, 420);
        this.beginner.anims.play('dude-right', true);
        this.expert.anims.play('dude-right', true);
        this.finished = false;
        this.restartDelay = 0;

        //  Draw glowing green head-start advantage bracket
        this.bracketGfx.clear();
        if (offsetPx > 12)
        {
            this.bracketGfx.fillStyle(0x4ade80, 0.16);
            this.bracketGfx.fillRect(this.startX, 234, offsetPx, 96);
            this.bracketGfx.lineStyle(2, 0x4ade80, 0.9);
            this.bracketGfx.lineBetween(this.startX, 226, begStart, 226);
            this.bracketGfx.lineBetween(this.startX, 220, this.startX, 232);
            this.bracketGfx.lineBetween(begStart, 220, begStart, 232);
            this.headStartLabel.setPosition(this.startX + offsetPx * 0.5, 208)
                .setText(`HEAD START +${this.handicapPct}%`).setVisible(true);
        }
        else
        {
            this.headStartLabel.setVisible(false);
        }

        const msg = this.handicapPct === 0
            ? 'NO HANDICAP (0%) — EXPERT DOMINATES!'
            : (this.handicapPct >= 34 && this.handicapPct <= 42
                ? 'BALANCED HANDICAP — PHOTO FINISH EXPECTED!'
                : `HANDICAP +${this.handicapPct}% — RACE IN PROGRESS`);
        this.resultBanner.setText(msg).setColor(this.handicapPct === 0 ? '#f87171' : '#4ade80');
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (Phaser.Input.Keyboard.JustDown(this.keyR))
        {
            this.startRace();
            return;
        }
        if (Phaser.Input.Keyboard.JustDown(this.cursors.left))
        {
            this.setHandicap(this.handicapPct - 10);
            return;
        }
        if (Phaser.Input.Keyboard.JustDown(this.cursors.right))
        {
            this.setHandicap(this.handicapPct + 10);
            return;
        }

        if (this.finished)
        {
            this.restartDelay -= dt;
            if (this.restartDelay <= 0)
            {
                this.startRace();
            }
            return;
        }

        this.beginner.x += this.begSpeed * dt;
        this.expert.x += this.expSpeed * dt;

        //  Running stride bounce
        this.beginner.y = 294 - Math.abs(Math.sin(time * 0.011)) * 7;
        this.expert.y = 420 - Math.abs(Math.sin(time * 0.016)) * 8;

        const begDone = this.beginner.x >= this.finishX;
        const expDone = this.expert.x >= this.finishX;

        if (begDone || expDone)
        {
            this.finished = true;
            this.restartDelay = 1.6;
            this.beginner.y = 294;
            this.expert.y = 420;
            this.beginner.anims.play('dude-turn');
            this.expert.anims.play('dude-turn');
            const gap = Math.abs(this.beginner.x - this.expert.x);

            if (gap < 26)
            {
                this.resultBanner.setText('★  PHOTO FINISH!  HANDICAP PERFECTLY BALANCED!  ★').setColor('#fde047');
                this.sparks.explode(24, this.finishX, 350);
            }
            else if (begDone)
            {
                this.resultBanner.setText(`BEGINNER WINS BY ${Math.round(gap)}px — TRY LOWERING HANDICAP`).setColor('#38bdf8');
                this.sparks.explode(18, this.finishX, 294);
            }
            else
            {
                this.resultBanner.setText(`EXPERT WINS BY ${Math.round(gap)}px — TRY RAISING HANDICAP`).setColor('#f87171');
                this.sparks.explode(18, this.finishX, 420);
            }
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
