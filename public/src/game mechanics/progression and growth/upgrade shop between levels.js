class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.starfield = this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 26, 'Upgrade Shop Between Levels', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.stage = 1;
        this.gold = 350;
        this.mode = 'shop';
        this.stageTime = 0;

        this.upgrades = [
            { name: 'ENGINE SPEED', level: 1, max: 4, cost: 100, color: 0x38bdf8 },
            { name: 'LASER CANNONS', level: 1, max: 4, cost: 120, color: 0x4ade80 },
            { name: 'HULL ARMOR', level: 1, max: 4, cost: 100, color: 0xf97316 }
        ];

        //  Player ship (cruises & test-fires in shop, fully flyable in live stage!)
        this.ship = this.add.image(155, 290, 'ship').setScale(1.35);
        this.bullets = [];
        this.enemies = [];
        this.fireTimer = 0;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red' ],
            lifespan: 360,
            speed: { min: 60, max: 190 },
            scale: { start: 0.38, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.hudText = this.add.text(32, 66, '', {
            font: 'bold 17px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 3
        });

        //  Intermission Shop Container (right side so the live upgraded ship stays visible!)
        this.shopContainer = this.add.container(0, 0);
        this.shopContainer.add(this.add.rectangle(535, 304, 464, 410, 0x0f172a, 0.92).setStrokeStyle(3, 0x38bdf8));
        this.shopTitle = this.add.text(535, 130, '', { font: 'bold 20px Arial', fill: '#facc15' }).setOrigin(0.5);
        this.shopContainer.add(this.shopTitle);

        this.pipGfx = this.add.graphics();
        this.shopContainer.add(this.pipGfx);
        this.rowViews = [];

        this.upgrades.forEach((u, i) =>
        {
            const y = 205 + i * 74;
            const lbl = this.add.text(330, y - 16, u.name, { font: 'bold 15px Arial', fill: '#f8fafc' });
            const btn = this.add.rectangle(674, y + 6, 132, 38, 0x16a34a)
                .setStrokeStyle(2, 0x86efac)
                .setInteractive({ useHandCursor: true });
            const btnTxt = this.add.text(674, y + 6, '', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

            btn.on('pointerdown', () => { this.autoDemo = false; this.buyUpgrade(i); });
            this.shopContainer.add([ lbl, btn, btnTxt ]);
            this.rowViews.push({ btn, btnTxt, y });
        });

        const launchBtn = this.add.rectangle(535, 456, 260, 44, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.launchTxt = this.add.text(535, 456, 'LAUNCH STAGE 2  >', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        launchBtn.on('pointerdown', () => { this.autoDemo = false; this.startStage(); });
        this.shopContainer.add([ launchBtn, this.launchTxt ]);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.refreshShop();

        //  Auto-buy Laser Cannons at 450ms so thumbnail shows an upgraded twin-laser ship + intermission shop
        this.autoDemo = true;
        this.time.delayedCall(450, () =>
        {
            if (this.autoDemo && this.mode === 'shop')
            {
                this.buyUpgrade(1);
            }
        });

        this.add.text(400, 568, 'Buy upgrades with Gold, then click LAUNCH STAGE to fly a playable wave (Arrows to move) & earn more!', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    buyUpgrade (index)
    {
        const u = this.upgrades[index];
        if (u.level >= u.max || this.gold < u.cost)
        {
            return;
        }
        this.gold -= u.cost;
        u.level++;
        u.cost += 80;
        this.sparks.explode(20, this.ship.x, this.ship.y);
        this.refreshShop();
    }

    startStage ()
    {
        this.mode = 'stage';
        this.stage++;
        this.stageTime = 5500;
        this.shopContainer.setVisible(false);
        this.ship.setPosition(400, 480);
        this.refreshShop();
    }

    finishStage ()
    {
        this.mode = 'shop';
        this.gold += 150;
        this.enemies.forEach((e) => e.destroy());
        this.enemies = [];
        this.ship.setPosition(155, 290);
        this.shopContainer.setVisible(true);
        this.refreshShop();
    }

    refreshShop ()
    {
        this.hudText.setText(
            this.mode === 'shop'
                ? `INTERMISSION   |   GOLD: ${this.gold}G`
                : `STAGE ${this.stage}   |   GOLD: ${this.gold}G   |   ${Math.ceil(this.stageTime / 1000)}s LEFT`
        );
        this.shopTitle.setText(`STAGE ${this.stage} CLEAR — UPGRADE SHOP`);
        this.launchTxt.setText(`LAUNCH STAGE ${this.stage + 1}  >`);

        this.pipGfx.clear();
        this.upgrades.forEach((u, i) =>
        {
            const rv = this.rowViews[i];
            for (let k = 0; k < u.max; k++)
            {
                const on = k < u.level;
                this.pipGfx.fillStyle(on ? u.color : 0x1e293b, 1);
                this.pipGfx.fillRoundedRect(330 + k * 54, rv.y + 4, 46, 16, 4);
                this.pipGfx.lineStyle(1, 0x64748b, 0.8);
                this.pipGfx.strokeRoundedRect(330 + k * 54, rv.y + 4, 46, 16, 4);
            }

            if (u.level >= u.max)
            {
                rv.btn.setFillStyle(0x334155).setStrokeStyle(2, 0x64748b);
                rv.btnTxt.setText('MAXED');
            }
            else
            {
                const canAfford = this.gold >= u.cost;
                rv.btn.setFillStyle(canAfford ? 0x16a34a : 0x334155).setStrokeStyle(2, canAfford ? 0x86efac : 0x475569);
                rv.btnTxt.setText(`BUY  ${u.cost}G`);
            }
        });
    }

    fireVolley ()
    {
        const barrels = this.upgrades[1].level;
        const spread = 18;
        const startX = this.ship.x - ((barrels - 1) * spread) / 2;
        for (let b = 0; b < barrels; b++)
        {
            const shot = this.add.image(startX + b * spread, this.ship.y - 26, 'bullet').setScale(1.6).setTint(0x4ade80);
            this.bullets.push(shot);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const speedMult = 1 + (this.upgrades[0].level - 1) * 0.45;
        this.starfield.tilePositionY -= (70 + this.upgrades[0].level * 30) * dt;

        this.fireTimer += delta;
        const fireDelay = Math.max(170, 360 - this.upgrades[1].level * 45);
        if (this.fireTimer >= fireDelay)
        {
            this.fireTimer = 0;
            this.fireVolley();
        }

        if (this.mode === 'shop')
        {
            this.ship.x = 155 + Math.sin(time * 0.003 * speedMult) * 42;
            this.ship.y = 310 + Math.cos(time * 0.0025) * 28;
        }
        else
        {
            const moveSpd = 220 * speedMult;
            if (this.cursors.left.isDown)
            {
                this.ship.x = Math.max(48, this.ship.x - moveSpd * dt);
            }
            else if (this.cursors.right.isDown)
            {
                this.ship.x = Math.min(752, this.ship.x + moveSpd * dt);
            }

            if (Math.random() < 0.05)
            {
                const foe = this.add.image(Phaser.Math.Between(70, 730), 65, 'baddie').setScale(1.1);
                this.enemies.push(foe);
            }

            for (let i = this.enemies.length - 1; i >= 0; i--)
            {
                const foe = this.enemies[i];
                foe.y += 155 * dt;
                if (foe.y > 540)
                {
                    foe.destroy();
                    this.enemies.splice(i, 1);
                }
            }

            this.stageTime -= delta;
            this.refreshShop();
            if (this.stageTime <= 0)
            {
                this.finishStage();
            }
        }

        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.y -= 480 * dt;
            let hit = false;
            for (let j = this.enemies.length - 1; j >= 0; j--)
            {
                const foe = this.enemies[j];
                if (Phaser.Math.Distance.Between(b.x, b.y, foe.x, foe.y) < 30)
                {
                    this.sparks.explode(12, foe.x, foe.y);
                    this.gold += 35;
                    foe.destroy();
                    this.enemies.splice(j, 1);
                    hit = true;
                    break;
                }
            }
            if (hit || b.y < 60)
            {
                b.destroy();
                this.bullets.splice(i, 1);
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
