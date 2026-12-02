class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x64748b);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.92);

        this.add.text(400, 26, 'Resource Conversion', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top economy pills
        this.add.rectangle(136, 76, 212, 40, 0x0f172a, 0.9).setStrokeStyle(2, 0x94a3b8);
        this.oreText = this.add.text(136, 76, 'RAW ORE: 12', { font: 'bold 16px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

        this.add.rectangle(400, 76, 270, 40, 0x0f172a, 0.9).setStrokeStyle(2, 0xf59e0b);
        this.ratioText = this.add.text(400, 76, 'RATIO: 3 ORE  →  1 GOLD', { font: 'bold 16px Arial', fill: '#fde047' }).setOrigin(0.5);

        this.add.rectangle(664, 76, 212, 40, 0x0f172a, 0.9).setStrokeStyle(2, 0xfacc15);
        this.goldText = this.add.text(664, 76, 'GOLD COINS: 3', { font: 'bold 16px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.beltGfx = this.add.graphics();
        this.furnaceGfx = this.add.graphics();

        this.add.text(164, 384, 'INPUT BELT: RAW ORE', {
            font: 'bold 14px Arial',
            fill: '#cbd5e1',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.add.text(636, 384, 'OUTPUT BELT: REFINED GOLD', {
            font: 'bold 14px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.smelterTitle = this.add.text(400, 224, 'SMELTER  LV 1', {
            font: 'bold 16px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.bufferText = this.add.text(400, 356, 'HOPPER: 2 / 3 ORE', {
            font: 'bold 13px Arial',
            fill: '#fbbf24'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 55, max: 165 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Controls
        const feedBtn = this.add.rectangle(152, 488, 212, 44, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(152, 488, '+ MINE & FEED 3 ORE', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.upgBtn = this.add.rectangle(416, 488, 256, 44, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.upgText = this.add.text(416, 488, 'UPGRADE RATIO -> 2:1 (3 G)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.autoBtn = this.add.rectangle(664, 488, 178, 44, 0x1d4ed8)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.autoText = this.add.text(664, 488, 'AUTO-FEED: ON', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.oreStock = 12;
        this.goldStock = 3;
        this.ratio = 3;
        this.level = 1;
        this.hopper = 2;
        this.autoFeed = true;
        this.beltOffset = 0;
        this.feedTimer = 500;
        this.smokeTimer = 0;

        this.inItems = [];
        this.outItems = [];
        this.smokes = [];

        //  Pre-seed items on both belts & smoke puffs so thumbnail shows full conversion pipeline immediately
        this.spawnOreOnBelt(76);
        this.spawnOreOnBelt(158);
        this.spawnOreOnBelt(234);
        this.spawnGoldOnBelt(555);
        this.spawnSmoke(400, 146);
        this.spawnSmoke(408, 128);

        feedBtn.on('pointerdown', () =>
        {
            this.oreStock += 3;
            this.spawnOreOnBelt(54);
            this.refreshHud();
        });

        this.upgBtn.on('pointerdown', () =>
        {
            const cost = this.level === 1 ? 3 : 5;
            if (this.level < 3 && this.goldStock >= cost)
            {
                this.goldStock -= cost;
                this.level++;
                this.ratio = 4 - this.level;
                this.sparks.explode(22, 400, 280);
                this.floatMsg(400, 196, `UPGRADED! ${this.ratio} ORE -> 1 GOLD`, '#4ade80');
                this.refreshHud();
            }
        });

        this.autoBtn.on('pointerdown', () =>
        {
            this.autoFeed = !this.autoFeed;
            this.autoBtn.setFillStyle(this.autoFeed ? 0x1d4ed8 : 0x334155);
            this.autoText.setText(`AUTO-FEED: ${this.autoFeed ? 'ON' : 'OFF'}`);
        });

        this.refreshHud();

        this.add.text(400, 570, 'Raw Ore enters the Smelter and converts into Gold at a ratio — Upgrade to improve efficiency (3:1 -> 2:1 -> 1:1)!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnOreOnBelt (x)
    {
        const ore = this.add.image(x, 304, 'match3', 'Match3_Icon_24').setDisplaySize(36, 36).setTint(0x94a3b8);
        this.inItems.push(ore);
    }

    spawnGoldOnBelt (x)
    {
        const coin = this.add.image(x, 304, 'match3', 'Match3_Icon_28').setDisplaySize(38, 38);
        this.outItems.push(coin);
    }

    spawnSmoke (x, y)
    {
        const s = this.add.circle(x, y, Phaser.Math.Between(9, 14), 0xcbd5e1, 0.45);
        this.smokes.push(s);
    }

    refreshHud ()
    {
        this.oreText.setText(`RAW ORE: ${this.oreStock}`);
        this.goldText.setText(`GOLD COINS: ${this.goldStock}`);
        this.ratioText.setText(`RATIO: ${this.ratio} ORE  →  1 GOLD`);
        this.smelterTitle.setText(`SMELTER  LV ${this.level}`);
        this.bufferText.setText(`HOPPER: ${this.hopper} / ${this.ratio} ORE`);

        if (this.level >= 3)
        {
            this.upgBtn.setFillStyle(0x334155).setStrokeStyle(2, 0x475569);
            this.upgText.setText('MAX EFFICIENCY (1:1)').setColor('#94a3b8');
        }
        else
        {
            const cost = this.level === 1 ? 3 : 5;
            const canBuy = this.goldStock >= cost;
            this.upgBtn.setFillStyle(canBuy ? 0x16a34a : 0x334155).setStrokeStyle(2, canBuy ? 0x86efac : 0x475569);
            this.upgText.setText(`UPGRADE RATIO -> ${this.ratio - 1}:1 (${cost} G)`).setColor(canBuy ? '#ffffff' : '#64748b');
        }
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 38, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const beltSpeed = 75 + this.level * 18;
        this.beltOffset = (this.beltOffset + beltSpeed * dt) % 28;

        //  Auto-feed raw ore onto the left conveyor
        if (this.autoFeed)
        {
            this.feedTimer -= delta;
            if (this.feedTimer <= 0)
            {
                this.feedTimer = Math.max(420, 820 - this.level * 100);
                if (this.oreStock <= 0)
                {
                    this.oreStock = 12;
                }
                this.oreStock--;
                this.spawnOreOnBelt(52);
                this.refreshHud();
            }
        }

        //  Move raw ore into smelter
        for (let i = this.inItems.length - 1; i >= 0; i--)
        {
            const item = this.inItems[i];
            item.x += beltSpeed * dt;
            if (item.x >= 302)
            {
                item.destroy();
                this.inItems.splice(i, 1);
                this.hopper++;

                if (this.hopper >= this.ratio)
                {
                    this.hopper -= this.ratio;
                    this.spawnGoldOnBelt(502);
                    this.sparks.explode(14, 504, 304);
                    this.floatMsg(400, 178, `SMELTED! (${this.ratio}:1)`, '#fde047');
                }
                this.refreshHud();
            }
        }

        //  Move refined gold off output belt into vault
        for (let i = this.outItems.length - 1; i >= 0; i--)
        {
            const coin = this.outItems[i];
            coin.x += beltSpeed * dt;
            if (coin.x >= 746)
            {
                this.goldStock++;
                this.sparks.explode(10, 746, 304);
                this.floatMsg(725, 266, '+1 GOLD', '#facc15');
                coin.destroy();
                this.outItems.splice(i, 1);
                this.refreshHud();
            }
        }

        //  Animate chimney smoke
        this.smokeTimer -= delta;
        if (this.smokeTimer <= 0)
        {
            this.smokeTimer = 340;
            this.spawnSmoke(400 + Phaser.Math.Between(-5, 5), 146);
        }
        for (let i = this.smokes.length - 1; i >= 0; i--)
        {
            const s = this.smokes[i];
            s.y -= 28 * dt;
            s.x += 12 * dt;
            s.scale += 0.4 * dt;
            s.alpha -= 0.6 * dt;
            if (s.alpha <= 0 || s.y < 108)
            {
                s.destroy();
                this.smokes.splice(i, 1);
            }
        }

        //  Draw animated conveyor belts
        this.beltGfx.clear();
        const drawBelt = (x1, w) =>
        {
            this.beltGfx.fillStyle(0x1e293b, 1);
            this.beltGfx.fillRoundedRect(x1, 286, w, 46, 8);
            this.beltGfx.lineStyle(3, 0x64748b, 1);
            this.beltGfx.strokeRoundedRect(x1, 286, w, 46, 8);
            this.beltGfx.lineStyle(3, 0x475569, 0.9);
            for (let rx = x1 + this.beltOffset; rx < x1 + w - 8; rx += 28)
            {
                this.beltGfx.lineBetween(rx, 294, rx + 8, 309);
                this.beltGfx.lineBetween(rx + 8, 309, rx, 324);
            }
        };
        drawBelt(38, 262);
        drawBelt(500, 262);

        //  Draw central industrial smelter furnace
        this.furnaceGfx.clear();
        this.furnaceGfx.fillStyle(0x334155, 1);
        this.furnaceGfx.fillRect(380, 148, 40, 56);
        this.furnaceGfx.fillStyle(0x1e293b, 1);
        this.furnaceGfx.fillRoundedRect(298, 200, 204, 178, 12);
        this.furnaceGfx.lineStyle(3, 0xf59e0b, 1);
        this.furnaceGfx.strokeRoundedRect(298, 200, 204, 178, 12);

        //  Glowing molten firebox
        const glow = 0.65 + 0.35 * Math.sin(time * 0.01);
        this.furnaceGfx.fillStyle(0xea580c, glow);
        this.furnaceGfx.fillRoundedRect(334, 246, 132, 64, 10);
        this.furnaceGfx.fillStyle(0xfef08a, glow * 0.8);
        this.furnaceGfx.fillRoundedRect(354, 264, 92, 34, 8);

        //  Hopper pips showing ore progress toward next gold bar
        for (let i = 0; i < this.ratio; i++)
        {
            const px = 400 + (i - (this.ratio - 1) / 2) * 28;
            this.furnaceGfx.fillStyle(i < this.hopper ? 0xfacc15 : 0x0f172a, 1);
            this.furnaceGfx.fillCircle(px, 330, 8);
            this.furnaceGfx.lineStyle(2, 0xf59e0b, 1);
            this.furnaceGfx.strokeCircle(px, 330, 8);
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
