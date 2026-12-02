class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 568, 800, 64, 0x090d16, 0.92);

        this.add.text(400, 26, 'Interest & Savings', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left Compound Growth Chart Panel
        this.add.rectangle(278, 258, 486, 368, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.text(278, 96, 'COMPOUND GROWTH CHART  (+20% INTEREST / TURN)', {
            font: 'bold 15px Arial',
            fill: '#bae6fd'
        }).setOrigin(0.5);

        this.chartGfx = this.add.graphics();
        this.barLabels = [];
        this.hoverCoin = this.add.image(0, 0, 'match3', 'Match3_Icon_28').setDisplaySize(28, 28);

        //  Right Vault & Hero Trade-off Panel
        this.add.rectangle(650, 258, 232, 368, 0x0f172a, 0.92).setStrokeStyle(2, 0xfacc15);
        this.add.text(650, 96, 'BANK BALANCE', { font: 'bold 15px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.balText = this.add.text(650, 134, '86 G', { font: 'bold 34px Arial', fill: '#facc15' }).setOrigin(0.5);
        this.nextIntText = this.add.text(650, 172, 'Next Interest: +17 G', { font: 'bold 14px Arial', fill: '#4ade80' }).setOrigin(0.5);

        this.hero = this.add.image(650, 344, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(0.75);
        this.heroLvlText = this.add.text(650, 366, 'HERO LV 1  (PWR 10)', { font: 'bold 15px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        this.add.text(650, 404, 'Save to compound faster,\nor spend now for power!', {
            font: '13px Arial',
            fill: '#94a3b8',
            align: 'center'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: 440,
            speed: { min: 60, max: 180 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Controls
        const turnBtn = this.add.rectangle(168, 492, 260, 44, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(168, 492, 'NEXT TURN (+20% INTEREST) [SPACE]', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.spendBtn = this.add.rectangle(458, 492, 264, 44, 0xd97706)
            .setStrokeStyle(2, 0xfde047)
            .setInteractive({ useHandCursor: true });
        this.spendText = this.add.text(458, 492, 'SPEND 30 G — UPGRADE HERO [U]', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const resetBtn = this.add.rectangle(692, 492, 148, 44, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(692, 492, 'RESET 50 G [R]', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

        this.rate = 0.2;
        this.autoDemo = true;
        this.resetState(true);

        turnBtn.on('pointerdown', () => { this.autoDemo = false; this.nextTurn(); });
        this.spendBtn.on('pointerdown', () => { this.autoDemo = false; this.spendUpgrade(); });
        resetBtn.on('pointerdown', () => { this.autoDemo = false; this.resetState(false); });

        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.nextTurn(); });
        this.input.keyboard.on('keydown-U', () => { this.autoDemo = false; this.spendUpgrade(); });
        this.input.keyboard.on('keydown-R', () => { this.autoDemo = false; this.resetState(false); });

        //  Compound one turn quickly at 400ms so thumbnail shows fresh +17G interest burst & upward curve
        this.time.delayedCall(400, () => { if (this.autoDemo) this.nextTurn(); });

        this.time.addEvent({
            delay: 1700,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.history.length >= 7)
                {
                    this.resetState(false);
                }
                else
                {
                    this.nextTurn();
                }
            }
        });

        this.add.text(400, 570, 'SPACE: Advance turn (+20% compound interest)  |  U: Spend 30 G on Hero (reduces future interest!)  |  R: Reset', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    resetState (seedDemo)
    {
        this.heroLevel = 1;
        this.hero.setScale(0.75);
        if (seedDemo)
        {
            this.history = [ 50, 60, 72, 86 ];
            this.balance = 86;
        }
        else
        {
            this.history = [ 50 ];
            this.balance = 50;
        }
        this.redrawChart();
    }

    nextTurn ()
    {
        const interest = Math.round(this.balance * this.rate);
        this.balance += interest;
        this.history.push(this.balance);
        if (this.history.length > 7)
        {
            this.history.shift();
        }
        this.redrawChart();
        this.sparks.explode(16, this.hoverCoin.x, this.hoverCoin.y);
        this.floatMsg(this.hoverCoin.x, this.hoverCoin.y - 24, `+${interest} G INTEREST!`, '#4ade80');
    }

    spendUpgrade ()
    {
        if (this.balance < 30)
        {
            this.floatMsg(650, 210, 'NEED 30 G!', '#f87171');
            return;
        }
        this.balance -= 30;
        this.heroLevel++;
        this.history[this.history.length - 1] = this.balance;
        this.hero.setScale(Math.min(1.02, 0.72 + this.heroLevel * 0.05));
        this.sparks.explode(18, this.hero.x, 285);
        this.floatMsg(this.hero.x, 224, `HERO LV ${this.heroLevel}! (-30 G)`, '#fde047');
        this.redrawChart();
    }

    redrawChart ()
    {
        this.chartGfx.clear();
        this.barLabels.forEach((l) => l.destroy());
        this.barLabels = [];

        const baseY = 396;
        const maxH = 220;
        const nextInterest = Math.round(this.balance * this.rate);
        const projected = this.balance + nextInterest;
        const maxVal = Math.max(150, projected, ...this.history);

        //  Baseline axis
        this.chartGfx.lineStyle(2, 0x475569, 1);
        this.chartGfx.lineBetween(58, baseY, 496, baseY);

        const count = this.history.length;
        const stepX = 54;
        const startX = 76;

        this.history.forEach((val, i) =>
        {
            const h = Math.max(18, (val / maxVal) * maxH);
            const bx = startX + i * stepX;
            const by = baseY - h;
            const isLatest = i === count - 1;

            this.chartGfx.fillStyle(isLatest ? 0xfacc15 : 0x3b82f6, 1);
            this.chartGfx.fillRoundedRect(bx, by, 38, h, 4);
            this.chartGfx.lineStyle(2, isLatest ? 0xfef08a : 0x93c5fd, 1);
            this.chartGfx.strokeRoundedRect(bx, by, 38, h, 4);

            this.barLabels.push(
                this.add.text(bx + 19, by - 14, `${val}G`, {
                    font: 'bold 13px Arial',
                    fill: isLatest ? '#fde047' : '#e2e8f0'
                }).setOrigin(0.5),
                this.add.text(bx + 19, baseY + 18, `T${i + 1}`, {
                    font: 'bold 12px Arial',
                    fill: '#94a3b8'
                }).setOrigin(0.5)
            );

            if (isLatest)
            {
                this.hoverCoin.setPosition(bx + 19, by - 38);
            }
        });

        //  Ghost preview bar for Next Turn projected balance
        if (count < 7)
        {
            const ph = Math.max(18, (projected / maxVal) * maxH);
            const px = startX + count * stepX;
            const py = baseY - ph;
            this.chartGfx.fillStyle(0x22c55e, 0.22);
            this.chartGfx.fillRoundedRect(px, py, 38, ph, 4);
            this.chartGfx.lineStyle(2, 0x4ade80, 0.85);
            this.chartGfx.strokeRoundedRect(px, py, 38, ph, 4);
            this.barLabels.push(
                this.add.text(px + 19, py - 14, `+${nextInterest}`, { font: 'bold 12px Arial', fill: '#4ade80' }).setOrigin(0.5),
                this.add.text(px + 19, baseY + 18, 'NEXT', { font: 'bold 11px Arial', fill: '#4ade80' }).setOrigin(0.5)
            );
        }

        this.balText.setText(`${this.balance} G`);
        this.nextIntText.setText(`Next Interest: +${nextInterest} G`);
        this.heroLvlText.setText(`HERO LV ${this.heroLevel}  (PWR ${this.heroLevel * 10})`);

        const canSpend = this.balance >= 30;
        this.spendBtn.setFillStyle(canSpend ? 0xd97706 : 0x334155).setStrokeStyle(2, canSpend ? 0xfde047 : 0x475569);
        this.spendText.setColor(canSpend ? '#ffffff' : '#64748b');
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 780, onComplete: () => t.destroy() });
    }

    update (time)
    {
        this.hoverCoin.y += Math.sin(time * 0.008) * 0.25;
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
