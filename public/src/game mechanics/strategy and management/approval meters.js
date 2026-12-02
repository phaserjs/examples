class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Green lawn, city avenue & bottom deck
        this.add.rectangle(400, 412, 800, 152, 0x22c55e);
        this.add.rectangle(400, 382, 800, 30, 0x475569);
        this.add.rectangle(400, 540, 800, 120, 0x0f172a, 0.94);

        this.add.text(400, 26, 'Approval Meters', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top Citizen Approval & Tax Revenue Dashboard
        this.add.rectangle(400, 108, 720, 96, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.add.text(68, 80, 'CITIZEN APPROVAL', { font: 'bold 14px Arial', fill: '#94a3b8' });
        this.add.rectangle(262, 118, 390, 28, 0x1e293b).setStrokeStyle(2, 0x475569);
        this.approvalBar = this.add.rectangle(69, 118, 260, 22, 0x22c55e).setOrigin(0, 0.5);
        this.approvalText = this.add.text(476, 118, '70%', { font: 'bold 24px Arial', fill: '#4ade80' }).setOrigin(0, 0.5);
        this.moodTag = this.add.text(476, 86, 'HAPPY CITY', { font: 'bold 13px Arial', fill: '#86efac' }).setOrigin(0, 0.5);

        //  Income indicator that scales directly with approval
        this.coinIcon = this.add.image(612, 108, 'match3', 'Match3_Icon_28').setDisplaySize(44, 44);
        this.incomeText = this.add.text(648, 94, '+$42/s', { font: 'bold 20px Arial', fill: '#facc15' }).setOrigin(0, 0.5);
        this.treasury = 240;
        this.treasuryText = this.add.text(648, 124, 'BANK: $240', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);

        //  City skyline houses
        const g = this.add.graphics();
        const houseColors = [ 0x3b82f6, 0x8b5cf6, 0xec4899, 0x0ea5e9, 0xf59e0b, 0x6366f1 ];
        this.windowRects = [];

        for (let i = 0; i < 6; i++)
        {
            const hx = 68 + i * 116;
            const h = 98 + (i % 3) * 26;
            const hy = 368 - h;
            g.fillStyle(houseColors[i], 1);
            g.fillRect(hx, hy, 88, h);
            g.lineStyle(2, 0x1e293b, 1);
            g.strokeRect(hx, hy, 88, h);
            g.fillStyle(0x1e293b, 1);
            g.fillTriangle(hx - 6, hy, hx + 44, hy - 32, hx + 94, hy);

            for (let r = 0; r < 2; r++)
            {
                for (let c = 0; c < 2; c++)
                {
                    const win = this.add.rectangle(hx + 24 + c * 40, hy + 26 + r * 32, 20, 20, 0xfef08a);
                    this.windowRects.push(win);
                }
            }
        }

        //  5 interactive Park plots along the foreground avenue
        this.parkPlots = [ true, true, true, false, false ];
        this.parkGfx = this.add.graphics();
        this.parkLabels = this.parkPlots.map((hasPark, i) =>
        {
            const px = 112 + i * 144;
            const py = 434;
            const lbl = this.add.text(px, py + 24, '', {
                font: 'bold 12px Arial',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);

            this.add.rectangle(px, py, 118, 62, 0x000000, 0)
                .setInteractive({ useHandCursor: true })
                .on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.parkPlots[i] = !this.parkPlots[i];
                    this.sparks.explode(10, px, py);
                    this.refreshCity();
                });

            return lbl;
        });

        //  Tax rate selector buttons
        this.taxRates = [
            { id: 0, label: 'LOW TAX (+12%)', mod: 12, mult: 0.75 },
            { id: 1, label: 'FAIR TAX (0%)', mod: 0, mult: 1.0 },
            { id: 2, label: 'HIGH TAX (-24%)', mod: -24, mult: 1.35 }
        ];
        this.taxIdx = 1;
        this.taxButtons = this.taxRates.map((tr, i) =>
        {
            const bx = 200 + i * 200;
            const btn = this.add.rectangle(bx, 514, 178, 38, 0x334155)
                .setStrokeStyle(2, 0x94a3b8)
                .setInteractive({ useHandCursor: true });
            const txt = this.add.text(bx, 514, tr.label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.taxIdx = i;
                this.refreshCity();
            });
            return { btn, txt };
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 45, max: 130 },
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        this.add.text(400, 574, 'Click foreground plots to plant/remove Parks  |  Adjust Tax Rate to balance Citizen Approval and Income', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.autoDemo = true;
        this.demoTimer = 0;
        this.incomeTimer = 0;
        this.refreshCity();
    }

    refreshCity ()
    {
        const parks = this.parkPlots.filter(Boolean).length;
        const tax = this.taxRates[this.taxIdx];
        this.approval = Phaser.Math.Clamp(25 + parks * 15 + tax.mod, 10, 100);
        this.incomeRate = Math.round((this.approval * 0.6) * tax.mult);

        const col = this.approval >= 65 ? 0x22c55e : this.approval >= 40 ? 0xf59e0b : 0xef4444;
        const hex = this.approval >= 65 ? '#4ade80' : this.approval >= 40 ? '#fbbf24' : '#f87171';
        const status = this.approval >= 75 ? 'THRIVING CITY' : this.approval >= 50 ? 'CONTENT CITIZENS' : 'UNHAPPY — LOW GROWTH';

        this.approvalBar.width = (this.approval / 100) * 386;
        this.approvalBar.setFillStyle(col);
        this.approvalText.setText(`${this.approval}%`).setColor(hex);
        this.moodTag.setText(status).setColor(hex);

        //  Coin icon visibly scales up with approval & income
        const coinSize = 24 + Math.round((this.incomeRate / 70) * 28);
        this.coinIcon.setDisplaySize(coinSize, coinSize);
        this.incomeText.setText(`+$${this.incomeRate}/s`);

        this.windowRects.forEach((w) => w.setFillStyle(this.approval >= 45 ? 0xfef08a : 0x475569));

        this.parkGfx.clear();
        this.parkPlots.forEach((hasPark, i) =>
        {
            const px = 112 + i * 144;
            const py = 434;
            if (hasPark)
            {
                this.parkGfx.fillStyle(0x15803d, 1);
                this.parkGfx.fillRoundedRect(px - 52, py - 22, 104, 34, 8);
                this.parkGfx.fillStyle(0x78350f, 1);
                this.parkGfx.fillRect(px - 28, py - 24, 8, 16);
                this.parkGfx.fillRect(px + 20, py - 24, 8, 16);
                this.parkGfx.fillStyle(0x4ade80, 1);
                this.parkGfx.fillCircle(px - 24, py - 30, 15);
                this.parkGfx.fillCircle(px + 24, py - 30, 15);
                this.parkGfx.fillStyle(0xf472b6, 1);
                this.parkGfx.fillCircle(px, py - 8, 5);
                this.parkLabels[i].setText('PARK (+15%)').setColor('#bbf7d0');
            }
            else
            {
                this.parkGfx.fillStyle(0x1e293b, 0.55);
                this.parkGfx.fillRoundedRect(px - 52, py - 22, 104, 34, 8);
                this.parkGfx.lineStyle(2, 0xe2e8f0, 0.7);
                this.parkGfx.strokeRoundedRect(px - 52, py - 22, 104, 34, 8);
                this.parkLabels[i].setText('+ PLANT PARK').setColor('#f8fafc');
            }
        });

        this.taxButtons.forEach((tb, i) =>
        {
            const on = i === this.taxIdx;
            tb.btn.setFillStyle(on ? 0x0284c7 : 0x334155);
            tb.btn.setStrokeStyle(2, on ? 0x7dd3fc : 0x64748b);
        });
    }

    update (time, delta)
    {
        this.incomeTimer += delta;
        if (this.incomeTimer >= 900)
        {
            this.incomeTimer = 0;
            this.treasury += this.incomeRate;
            this.treasuryText.setText(`BANK: $${this.treasury}`);

            const icon = this.approval >= 65 ? 'Match3_Icon_32' : 'Match3_Icon_28';
            const fx = this.add.image(112 + Phaser.Math.Between(0, 4) * 144, 330, 'match3', icon).setDisplaySize(24, 24);
            this.tweens.add({ targets: fx, y: 270, alpha: 0, duration: 750, onComplete: () => fx.destroy() });
        }

        if (!this.autoDemo)
        {
            return;
        }

        this.demoTimer += delta;
        if (this.demoTimer >= 1800)
        {
            this.demoTimer = 0;
            const empty = this.parkPlots.indexOf(false);
            if (empty >= 0)
            {
                this.parkPlots[empty] = true;
                this.sparks.explode(10, 112 + empty * 144, 444);
            }
            else
            {
                this.parkPlots = [ true, false, false, false, false ];
            }
            this.refreshCity();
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
