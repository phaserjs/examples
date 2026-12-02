class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 568, 800, 64, 0x090d16, 0.92);

        this.add.text(400, 26, 'Upkeep', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left panels: Army Units (Upkeep) and Gold Mines (Income)
        this.add.rectangle(274, 164, 492, 174, 0x0f172a, 0.9).setStrokeStyle(2, 0xef4444);
        this.add.text(46, 92, 'ARMY GARRISON  (UPKEEP: -3 G / UNIT EACH TURN)', {
            font: 'bold 14px Arial',
            fill: '#fca5a5'
        });

        this.add.rectangle(274, 354, 492, 174, 0x0f172a, 0.9).setStrokeStyle(2, 0x22c55e);
        this.add.text(46, 282, 'GOLD MINES  (INCOME: +4 G / MINE EACH TURN)', {
            font: 'bold 14px Arial',
            fill: '#86efac'
        });

        //  Right Treasury Panel
        this.add.rectangle(652, 259, 232, 364, 0x0f172a, 0.92).setStrokeStyle(2, 0xfacc15);
        this.add.text(652, 98, 'TREASURY', { font: 'bold 17px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.goldText = this.add.text(652, 136, '44 G', { font: 'bold 30px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.incomeText = this.add.text(554, 246, 'Income:  +8 G / turn', { font: 'bold 14px Arial', fill: '#4ade80' });
        this.upkeepText = this.add.text(554, 272, 'Upkeep: -12 G / turn', { font: 'bold 14px Arial', fill: '#f87171' });
        this.netText = this.add.text(554, 306, 'NET:     -4 G / turn', { font: 'bold 17px Arial', fill: '#f87171' });

        this.add.text(652, 362, 'NEXT UPKEEP TICK', { font: 'bold 12px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.tickGfx = this.add.graphics();

        //  Interactive Kingdom Actions
        const recruitBtn = this.add.rectangle(148, 492, 236, 44, 0xb91c1c)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(148, 492, '+ RECRUIT UNIT (-10G, -3/t)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const mineBtn = this.add.rectangle(404, 492, 236, 44, 0x15803d)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(404, 492, '+ BUILD MINE (-12G, +4/t)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const disbandBtn = this.add.rectangle(652, 492, 224, 44, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(652, 492, '- DISBAND UNIT (SAVE 3/t)', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

        this.gold = 44;
        this.unitFrames = [ 'hero-warrior', 'assassin', 'hero-mage', 'swashbuckler', 'guard' ];
        this.unitCount = 4;
        this.mineCount = 2;
        this.maxPerRow = 5;
        this.tickDelay = 1800;
        this.tickElapsed = 1680;

        this.unitSprites = [];
        this.mineSprites = [];
        this.coinPile = [];

        recruitBtn.on('pointerdown', () =>
        {
            if (this.unitCount >= this.maxPerRow)
            {
                this.floatMsg(148, 452, 'GARRISON FULL (MAX 5)', '#fca5a5');
                return;
            }
            if (this.gold < 10)
            {
                this.floatMsg(148, 452, 'NEED 10 GOLD!', '#f87171');
                return;
            }
            this.gold -= 10;
            this.unitCount++;
            this.rebuildVisuals();
            this.floatMsg(274, 150, 'UNIT RECRUITED (-3 G/turn)', '#fca5a5');
        });

        mineBtn.on('pointerdown', () =>
        {
            if (this.mineCount >= this.maxPerRow)
            {
                this.floatMsg(404, 452, 'MAX MINES BUILT (5)', '#86efac');
                return;
            }
            if (this.gold < 12)
            {
                this.floatMsg(404, 452, 'NEED 12 GOLD!', '#f87171');
                return;
            }
            this.gold -= 12;
            this.mineCount++;
            this.rebuildVisuals();
            this.floatMsg(274, 340, 'MINE BUILT (+4 G/turn)', '#4ade80');
        });

        disbandBtn.on('pointerdown', () =>
        {
            if (this.unitCount <= 0)
            {
                return;
            }
            this.unitCount--;
            this.rebuildVisuals();
            this.floatMsg(274, 150, 'UNIT DISBANDED (+3 G/t SAVED)', '#38bdf8');
        });

        this.rebuildVisuals();

        this.add.text(400, 570, 'Every unit drains ongoing Upkeep each turn — build Mines or disband units to keep Treasury solvent!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    rebuildVisuals ()
    {
        this.unitSprites.forEach((o) => o.destroy());
        this.mineSprites.forEach((o) => o.destroy());
        this.coinPile.forEach((o) => o.destroy());
        this.unitSprites = [];
        this.mineSprites = [];
        this.coinPile = [];

        //  Draw army units
        for (let i = 0; i < this.unitCount; i++)
        {
            const ux = 86 + i * 94;
            const sprite = this.add.image(ux, 208, 'monsters', this.unitFrames[i % this.unitFrames.length]).setOrigin(0.5, 1).setScale(0.62);
            const tag = this.add.text(ux, 224, '-3 G', { font: 'bold 13px Arial', fill: '#f87171' }).setOrigin(0.5);
            this.unitSprites.push(sprite, tag);
        }

        //  Draw gold mines
        for (let i = 0; i < this.mineCount; i++)
        {
            const mx = 86 + i * 94;
            const base = this.add.image(mx, 374, 'crate').setScale(0.85);
            const emblem = this.add.image(mx, 374, 'match3', 'Match3_Icon_28').setDisplaySize(32, 32);
            const tag = this.add.text(mx, 418, '+4 G', { font: 'bold 13px Arial', fill: '#4ade80' }).setOrigin(0.5);
            this.mineSprites.push(base, emblem, tag);
        }

        //  Draw coin pile inside Treasury panel
        const visibleCoins = Phaser.Math.Clamp(Math.ceil(this.gold / 5), 0, 12);
        for (let i = 0; i < visibleCoins; i++)
        {
            const cx = 576 + (i % 6) * 30;
            const cy = 182 + Math.floor(i / 6) * 28;
            this.coinPile.push(this.add.image(cx, cy, 'match3', 'Match3_Icon_28').setDisplaySize(24, 24));
        }

        const income = this.mineCount * 4;
        const upkeep = this.unitCount * 3;
        const net = income - upkeep;

        this.goldText.setText(`${this.gold} G`).setColor(this.gold < 12 ? '#f87171' : '#facc15');
        this.incomeText.setText(`Income:  +${income} G / turn`);
        this.upkeepText.setText(`Upkeep:  -${upkeep} G / turn`);
        this.netText.setText(`NET:     ${net >= 0 ? '+' : ''}${net} G / turn`).setColor(net >= 0 ? '#4ade80' : '#f87171');
    }

    processTurn ()
    {
        const income = this.mineCount * 4;
        const upkeep = this.unitCount * 3;

        //  Visual coin drain floating off each unit and income off each mine
        for (let i = 0; i < this.unitCount; i++)
        {
            this.floatMsg(86 + i * 94, 148, '-3 G', '#f87171');
        }
        for (let i = 0; i < this.mineCount; i++)
        {
            this.floatMsg(86 + i * 94, 340, '+4 G', '#4ade80');
        }

        this.gold += income - upkeep;
        if (this.gold < 0)
        {
            this.gold = 0;
            if (this.unitCount > 0)
            {
                this.unitCount--;
                this.floatMsg(274, 126, 'TREASURY EMPTY — UNIT DESERTED!', '#ef4444');
            }
        }
        this.rebuildVisuals();
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 15px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 760, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        this.tickElapsed += delta;
        if (this.tickElapsed >= this.tickDelay)
        {
            this.tickElapsed -= this.tickDelay;
            this.processTurn();
        }

        const pct = this.tickElapsed / this.tickDelay;
        this.tickGfx.clear();
        this.tickGfx.fillStyle(0x1e293b, 1);
        this.tickGfx.fillRoundedRect(558, 382, 188, 16, 5);
        this.tickGfx.fillStyle(0xf59e0b, 1);
        this.tickGfx.fillRoundedRect(560, 384, 184 * pct, 12, 4);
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
