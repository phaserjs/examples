class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Grass path and earth footer
        this.add.rectangle(400, 534, 800, 132, 0x1e293b, 0.96);
        this.add.rectangle(400, 472, 800, 14, 0x22c55e);
        this.add.rectangle(400, 482, 800, 8, 0x15803d);

        this.add.text(400, 26, 'Currency & Shops', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Gold purse HUD
        this.add.rectangle(118, 78, 196, 46, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.add.image(46, 78, 'match3', 'Match3_Icon_28').setDisplaySize(32, 32);
        this.gold = 20;
        this.goldText = this.add.text(72, 78, 'GOLD: 20 G', {
            font: 'bold 20px Arial',
            fill: '#facc15'
        }).setOrigin(0, 0.5);

        //  Knight animations
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });

        //  Shop stall on the right
        const gfx = this.add.graphics();
        gfx.fillStyle(0x1e293b, 0.95);
        gfx.fillRoundedRect(455, 118, 315, 348, 10);
        gfx.lineStyle(3, 0xf59e0b, 1);
        gfx.strokeRoundedRect(455, 118, 315, 348, 10);

        //  Striped market awning
        for (let i = 0; i < 8; i++)
        {
            gfx.fillStyle(i % 2 === 0 ? 0xdc2626 : 0xfef3c7, 1);
            gfx.fillRect(450 + i * 40.6, 86, 41, 34);
        }
        gfx.lineStyle(2, 0x7f1d1d, 1);
        gfx.strokeRect(450, 86, 325, 34);

        this.add.text(612, 142, 'ADVENTURER SHOP', {
            font: 'bold 18px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Shop catalogue items
        const catalog = [
            { name: 'Health Elixir', frame: 'Match3_Icon_07', cost: 20, owned: 0 },
            { name: 'Crystal Shield', frame: 'Match3_Icon_19', cost: 30, owned: 0 },
            { name: 'Ruby Blade', frame: 'Match3_Icon_17', cost: 50, owned: 0 }
        ];

        this.shopItems = catalog.map((item, idx) =>
        {
            const rowY = 204 + idx * 86;
            this.add.rectangle(612, rowY, 286, 72, 0x0f172a, 0.92).setStrokeStyle(1.5, 0x475569);
            this.add.image(502, rowY, 'match3', item.frame).setDisplaySize(44, 44);

            this.add.text(536, rowY - 14, item.name, {
                font: 'bold 15px Arial',
                fill: '#f8fafc'
            }).setOrigin(0, 0.5);

            const ownedText = this.add.text(536, rowY + 13, 'Owned: 0', {
                font: '13px Arial',
                fill: '#94a3b8'
            }).setOrigin(0, 0.5);

            const btn = this.add.rectangle(700, rowY, 92, 40, 0x16a34a)
                .setStrokeStyle(2, 0x86efac)
                .setInteractive({ useHandCursor: true });

            const btnText = this.add.text(700, rowY, `${item.cost} G`, {
                font: 'bold 15px Arial',
                fill: '#ffffff'
            }).setOrigin(0.5);

            const entry = { ...item, ownedText, btn, btnText, rowY };
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.buyItem(entry);
            });
            return entry;
        });

        this.knight = this.add.sprite(150, 466, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.7);
        this.knight.play('run');

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 420,
            speed: { min: 70, max: 190 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.coins = [];
        this.spawnCoins();

        //  Manual spawn-coins button
        const coinBtn = this.add.rectangle(118, 516, 174, 34, 0x334155)
            .setStrokeStyle(2, 0xfacc15)
            .setInteractive({ useHandCursor: true });
        this.add.text(118, 516, '+ DROP COINS', {
            font: 'bold 13px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        coinBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.spawnCoins();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyA = this.input.keyboard.addKey('A');
        this.keyD = this.input.keyboard.addKey('D');
        this.autoDemo = true;
        this.demoState = 'collect';
        this.demoWait = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        this.refreshShop();

        this.add.text(400, 572, 'LEFT / RIGHT (or A / D) to collect gold coins  |  Click any item in the Shop to purchase upgrades', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnCoins ()
    {
        this.coins.forEach((c) => c.destroy());
        this.coins = [];

        const xs = [ 180, 265, 350 ];
        xs.forEach((cx, i) =>
        {
            const coin = this.add.image(cx, 422, 'match3', 'Match3_Icon_28').setDisplaySize(36, 36);
            coin.baseY = 422;
            coin.phase = i * 1.4;
            this.coins.push(coin);
        });
    }

    buyItem (entry)
    {
        if (this.gold < entry.cost)
        {
            this.floatMsg(entry.btn.x, entry.rowY - 26, 'NEED MORE GOLD!', '#f87171');
            return;
        }

        this.gold -= entry.cost;
        entry.owned++;
        entry.ownedText.setText(`Owned: ${entry.owned}`).setColor('#4ade80');
        this.goldText.setText(`GOLD: ${this.gold} G`);

        this.sparks.explode(18, this.knight.x, this.knight.y - 48);
        this.floatMsg(this.knight.x, this.knight.y - 84, `BOUGHT ${entry.name.toUpperCase()}!`, '#38bdf8');
        this.floatMsg(entry.btn.x, entry.rowY - 26, `-${entry.cost} G`, '#facc15');
        this.refreshShop();
    }

    refreshShop ()
    {
        this.shopItems.forEach((item) =>
        {
            const canBuy = this.gold >= item.cost;
            item.btn.setFillStyle(canBuy ? 0x16a34a : 0x334155);
            item.btn.setStrokeStyle(2, canBuy ? 0x86efac : 0x475569);
            item.btnText.setColor(canBuy ? '#ffffff' : '#64748b');
        });
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;

        if (this.autoDemo)
        {
            if (this.demoState === 'collect')
            {
                vx = 145;
                if (this.knight.x >= 408)
                {
                    vx = 0;
                    this.demoState = 'buy';
                    this.demoWait = 450;
                }
            }
            else if (this.demoState === 'buy')
            {
                this.demoWait -= delta;
                if (this.demoWait <= 0)
                {
                    const choice = this.gold >= 50 ? this.shopItems[2] : this.shopItems[1];
                    this.buyItem(choice);
                    this.demoState = 'return';
                }
            }
            else
            {
                vx = -170;
                if (this.knight.x <= 85)
                {
                    this.spawnCoins();
                    this.demoState = 'collect';
                }
            }
        }
        else
        {
            if (this.cursors.left.isDown || this.keyA.isDown)
            {
                vx = -200;
            }
            else if (this.cursors.right.isDown || this.keyD.isDown)
            {
                vx = 200;
            }
        }

        if (vx !== 0)
        {
            this.knight.x = Phaser.Math.Clamp(this.knight.x + vx * dt, 45, 420);
            this.knight.setFlipX(vx < 0);
            this.knight.play('run', true);
        }
        else
        {
            this.knight.play('idle', true);
        }

        //  Animate & collect coins
        for (let i = this.coins.length - 1; i >= 0; i--)
        {
            const c = this.coins[i];
            c.y = c.baseY + Math.sin(time * 0.006 + c.phase) * 6;

            if (Math.abs(this.knight.x - c.x) < 34)
            {
                this.gold += 10;
                this.goldText.setText(`GOLD: ${this.gold} G`);
                this.sparks.explode(14, c.x, c.y);
                this.floatMsg(c.x, c.y - 24, '+10 G', '#fde047');
                c.destroy();
                this.coins.splice(i, 1);
                this.refreshShop();

                if (this.coins.length === 0 && !this.autoDemo)
                {
                    this.time.delayedCall(1200, () => this.spawnCoins());
                }
            }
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
