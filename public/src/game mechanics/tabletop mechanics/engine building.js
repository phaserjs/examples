class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Engine Building', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top panel: Your Active Engine Cards
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.86);
        g.fillRoundedRect(46, 58, 708, 220, 14);
        g.lineStyle(2, 0x4ade80, 0.85);
        g.strokeRoundedRect(46, 58, 708, 220, 14);

        //  Bottom panel: Treasury + Engine Upgrade Shop
        g.fillStyle(0x0f172a, 0.88);
        g.fillRoundedRect(46, 296, 708, 244, 14);
        g.lineStyle(2, 0xd4af37, 0.85);
        g.strokeRoundedRect(46, 296, 708, 244, 14);

        this.add.text(68, 72, 'YOUR ENGINE  (Buy cards to snowball income)', {
            font: 'bold 14px Arial',
            fill: '#4ade80'
        });

        this.incomeText = this.add.text(732, 72, '', { font: 'bold 16px Arial', fill: '#facc15' }).setOrigin(1, 0);

        this.coins = 7;
        this.turn = 3;
        this.autoDemo = true;
        this.engine = [
            { name: 'CAMP', rate: 1, icon: 'Match3_Icon_18', color: 0x22c55e },
            { name: 'MILL', rate: 2, icon: 'Match3_Icon_21', color: 0xfacc15 },
            { name: 'WORKSHOP', rate: 2, icon: 'Match3_Icon_23', color: 0x38bdf8 }
        ];

        this.shopDefs = [
            { name: 'WORKSHOP', cost: 4, rate: 2, icon: 'Match3_Icon_23', color: 0x38bdf8 },
            { name: 'FOUNDRY', cost: 7, rate: 4, icon: 'Match3_Icon_17', color: 0xef4444 },
            { name: 'ROYAL MINT', cost: 12, rate: 7, icon: 'Match3_Icon_19', color: 0xc084fc }
        ];

        this.engineNodes = [];
        this.coinPile = [];

        //  Treasury readout & Run Engine button
        this.add.image(96, 344, 'match3', 'Match3_Icon_28').setDisplaySize(36, 36);
        this.bankText = this.add.text(134, 344, '', { font: 'bold 24px Arial', fill: '#facc15' }).setOrigin(0, 0.5);

        this.makeButton(506, 344, 178, 38, 'RUN ENGINE (SPACE)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.runEngine();
        });
        this.makeButton(674, 344, 114, 38, 'RESET', 0x475569, () =>
        {
            this.autoDemo = false;
            this.resetEngine();
        });

        //  Upgrade shop row
        this.shopNodes = this.shopDefs.map((def, i) =>
        {
            const x = 172 + i * 228;
            const y = 456;
            const box = this.add.rectangle(x, y, 204, 122, 0x1e293b)
                .setStrokeStyle(2, def.color)
                .setInteractive({ useHandCursor: true });

            this.add.image(x - 62, y, 'match3', def.icon).setDisplaySize(48, 48);
            this.add.text(x + 24, y - 30, def.name, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
            this.add.text(x + 24, y - 4, `+${def.rate} / TURN`, { font: 'bold 15px Arial', fill: '#4ade80' }).setOrigin(0.5);
            const costTxt = this.add.text(x + 24, y + 26, `BUY: ${def.cost} GOLD`, {
                font: 'bold 13px Arial',
                fill: '#fde047'
            }).setOrigin(0.5);

            box.on('pointerover', () => box.setScale(1.04));
            box.on('pointerout', () => box.setScale(1));
            box.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.buyUpgrade(def);
            });

            return { def, box, costTxt };
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green' ],
            lifespan: 420,
            speed: { min: 60, max: 160 },
            scale: { start: 0.38, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.runEngine();
        });

        this.add.text(400, 570, 'Buy upgrades early to snowball your income — press SPACE or click RUN ENGINE to fire every card!', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.renderEngine();
        this.refreshHUD();

        //  Fire engine immediately so coins cascade out during the opening second
        this.time.delayedCall(150, () =>
        {
            if (this.autoDemo)
            {
                this.runEngine();
            }
        });

        this.time.addEvent({
            delay: 2100,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.engine.length >= 6)
                {
                    this.resetEngine();
                    return;
                }
                const next = this.shopDefs.find((d) => this.coins >= d.cost);
                if (next && this.engine.length < 6)
                {
                    this.buyUpgrade(next);
                }
                else
                {
                    this.runEngine();
                }
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', onClick);
        return btn;
    }

    renderEngine ()
    {
        this.engineNodes.forEach((n) => n.container.destroy());
        this.engineNodes.length = 0;

        this.engine.forEach((card, i) =>
        {
            const x = 114 + i * 112;
            const y = 182;
            const container = this.add.container(x, y);
            const rect = this.add.rectangle(0, 0, 98, 134, 0x1e293b).setStrokeStyle(3, card.color);
            const icon = this.add.image(0, -24, 'match3', card.icon).setDisplaySize(46, 46);
            const name = this.add.text(0, 18, card.name, { font: 'bold 11px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
            const rate = this.add.text(0, 42, `+${card.rate}G`, { font: 'bold 18px Arial', fill: '#4ade80' }).setOrigin(0.5);
            container.add([ rect, icon, name, rate ]);
            this.engineNodes.push({ container, card, x, y });
        });
    }

    runEngine ()
    {
        this.turn++;
        const income = this.engine.reduce((s, c) => s + c.rate, 0);
        this.coins += income;

        this.engineNodes.forEach((node, i) =>
        {
            this.time.delayedCall(i * 90, () =>
            {
                this.tweens.add({ targets: node.container, scale: { from: 1.16, to: 1 }, duration: 220, ease: 'Back.easeOut' });
                const drops = Math.min(node.card.rate, 5);
                for (let k = 0; k < drops; k++)
                {
                    const coin = this.add.image(node.x + Phaser.Math.Between(-18, 18), node.y + 40, 'match3', 'Match3_Icon_28')
                        .setDisplaySize(24, 24)
                        .setDepth(18);
                    this.tweens.add({
                        targets: coin,
                        x: 96,
                        y: 344,
                        duration: 420 + k * 70,
                        ease: 'Cubic.easeIn',
                        onComplete: () =>
                        {
                            this.sparks.explode(4, 96, 344);
                            coin.destroy();
                        }
                    });
                }
            });
        });

        this.refreshHUD();
    }

    buyUpgrade (def)
    {
        if (this.coins < def.cost || this.engine.length >= 6)
        {
            return;
        }
        this.coins -= def.cost;
        this.engine.push({ name: def.name, rate: def.rate, icon: def.icon, color: def.color });
        this.renderEngine();
        const newest = this.engineNodes[this.engineNodes.length - 1];
        this.sparks.explode(16, newest.x, newest.y);
        this.refreshHUD();
    }

    resetEngine ()
    {
        this.coins = 6;
        this.turn = 1;
        this.engine = [
            { name: 'CAMP', rate: 1, icon: 'Match3_Icon_18', color: 0x22c55e },
            { name: 'MILL', rate: 2, icon: 'Match3_Icon_21', color: 0xfacc15 }
        ];
        this.renderEngine();
        this.refreshHUD();
    }

    refreshHUD ()
    {
        const income = this.engine.reduce((s, c) => s + c.rate, 0);
        this.incomeText.setText(`INCOME: +${income} GOLD / TURN  (Turn ${this.turn})`);
        this.bankText.setText(`${this.coins} GOLD`);

        this.shopNodes.forEach((n) =>
        {
            const canBuy = this.coins >= n.def.cost && this.engine.length < 6;
            n.box.setAlpha(canBuy ? 1 : 0.45);
        });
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
