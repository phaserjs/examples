class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.space = this.add.tileSprite(400, 300, 800, 600, 'space');
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.9);

        this.add.text(400, 24, 'Trading Markets', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top economy pills
        this.add.rectangle(152, 72, 232, 38, 0x0f172a, 0.9).setStrokeStyle(2, 0xfacc15);
        this.creditsText = this.add.text(152, 72, 'CREDITS: 220 CR', { font: 'bold 16px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.add.rectangle(400, 72, 224, 38, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.cargoText = this.add.text(400, 72, 'CARGO: 2 / 3 ORE', { font: 'bold 16px Arial', fill: '#bae6fd' }).setOrigin(0.5);

        this.add.rectangle(648, 72, 232, 38, 0x0f172a, 0.9).setStrokeStyle(2, 0x22c55e);
        this.profitText = this.add.text(648, 72, 'PROFIT: +110 CR', { font: 'bold 16px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  Trade lane & planets
        const gfx = this.add.graphics();
        gfx.lineStyle(3, 0x38bdf8, 0.35);
        for (let x = 230; x < 570; x += 24)
        {
            gfx.lineBetween(x, 224, x + 12, 224);
        }

        //  Left Planet: Mining World (Low Price)
        gfx.fillStyle(0x16a34a, 1);
        gfx.fillCircle(155, 224, 54);
        gfx.fillStyle(0x4ade80, 0.35);
        gfx.fillCircle(138, 206, 22);
        gfx.lineStyle(4, 0x86efac, 0.75);
        gfx.strokeEllipse(155, 224, 150, 32);

        //  Right Planet: Core Metropolis (High Price)
        gfx.fillStyle(0x2563eb, 1);
        gfx.fillCircle(645, 224, 54);
        gfx.fillStyle(0x93c5fd, 0.35);
        gfx.fillCircle(628, 206, 22);
        gfx.lineStyle(4, 0xfacc15, 0.75);
        gfx.strokeEllipse(645, 224, 150, 32);

        this.spreadText = this.add.text(400, 146, 'PRICE SPREAD: +55 CR / UNIT', {
            font: 'bold 16px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Left Market Card
        this.add.rectangle(168, 412, 286, 174, 0x0f172a, 0.92).setStrokeStyle(2, 0x22c55e);
        this.add.text(168, 344, 'MINING WORLD (SUPPLY)', { font: 'bold 15px Arial', fill: '#86efac' }).setOrigin(0.5);
        this.buyPriceText = this.add.text(168, 378, 'BUY ORE: 40 CR', { font: 'bold 20px Arial', fill: '#4ade80' }).setOrigin(0.5);

        const buyBtn = this.add.rectangle(168, 424, 232, 36, 0x16a34a).setStrokeStyle(2, 0x86efac).setInteractive({ useHandCursor: true });
        this.add.text(168, 424, 'BUY CARGO (+1 ORE)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const flyLeftBtn = this.add.rectangle(168, 470, 232, 32, 0x1e293b).setStrokeStyle(1.5, 0x64748b).setInteractive({ useHandCursor: true });
        this.add.text(168, 470, 'FLY TO MINING WORLD', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        //  Right Market Card
        this.add.rectangle(632, 412, 286, 174, 0x0f172a, 0.92).setStrokeStyle(2, 0x3b82f6);
        this.add.text(632, 344, 'CORE METROPOLIS (DEMAND)', { font: 'bold 15px Arial', fill: '#93c5fd' }).setOrigin(0.5);
        this.sellPriceText = this.add.text(632, 378, 'SELL ORE: 95 CR', { font: 'bold 20px Arial', fill: '#fde047' }).setOrigin(0.5);

        const sellBtn = this.add.rectangle(632, 424, 232, 36, 0xd97706).setStrokeStyle(2, 0xfde047).setInteractive({ useHandCursor: true });
        this.add.text(632, 424, 'SELL ALL CARGO', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        const flyRightBtn = this.add.rectangle(632, 470, 232, 32, 0x1e293b).setStrokeStyle(1.5, 0x64748b).setInteractive({ useHandCursor: true });
        this.add.text(632, 470, 'FLY TO METROPOLIS', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        //  Cargo freighter ship + attached ore pod
        this.ship = this.add.image(320, 224, 'ship').setScale(0.95);
        this.cargoIcon = this.add.image(320, 258, 'match3', 'Match3_Icon_24').setDisplaySize(28, 28);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: 420,
            speed: { min: 60, max: 180 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.credits = 220;
        this.cargo = 2;
        this.maxCargo = 3;
        this.costBasis = 80;
        this.profit = 110;
        this.buyPrice = 40;
        this.sellPrice = 95;
        this.port = 'transit';
        this.targetX = 560;
        this.autoDemo = true;

        buyBtn.on('pointerdown', () => { this.autoDemo = false; this.buyCargo(); });
        sellBtn.on('pointerdown', () => { this.autoDemo = false; this.sellCargo(); });
        flyLeftBtn.on('pointerdown', () => { this.autoDemo = false; this.flyTo('left'); });
        flyRightBtn.on('pointerdown', () => { this.autoDemo = false; this.flyTo('right'); });

        this.refreshHud();

        this.add.text(400, 570, 'Buy Ore cheap at Mining World, fly across the trade lane, and sell high at Core Metropolis!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    flyTo (dest)
    {
        this.port = 'transit';
        this.targetX = dest === 'right' ? 560 : 240;
    }

    buyCargo ()
    {
        if (this.port !== 'left')
        {
            this.flyTo('left');
            this.floatMsg(this.ship.x, 184, 'FLYING TO MINING WORLD...', '#93c5fd');
            return;
        }
        if (this.cargo >= this.maxCargo || this.credits < this.buyPrice)
        {
            this.floatMsg(168, 306, this.cargo >= this.maxCargo ? 'CARGO HOLD FULL!' : 'NOT ENOUGH CR!', '#f87171');
            return;
        }
        this.credits -= this.buyPrice;
        this.costBasis += this.buyPrice;
        this.cargo++;
        this.sparks.explode(10, 155, 224);
        this.floatMsg(168, 174, `BOUGHT 1 ORE (-${this.buyPrice} CR)`, '#4ade80');
        this.refreshHud();
    }

    sellCargo ()
    {
        if (this.port !== 'right')
        {
            this.flyTo('right');
            this.floatMsg(this.ship.x, 184, 'FLYING TO METROPOLIS...', '#fde047');
            return;
        }
        if (this.cargo <= 0)
        {
            this.floatMsg(632, 306, 'NO CARGO TO SELL!', '#f87171');
            return;
        }
        const revenue = this.cargo * this.sellPrice;
        const net = revenue - this.costBasis;
        this.credits += revenue;
        this.profit += net;
        this.cargo = 0;
        this.costBasis = 0;
        this.sparks.explode(22, 645, 224);
        this.floatMsg(645, 168, `+${revenue} CR  (NET +${net})`, '#fde047');

        //  Gentle supply/demand price fluctuation after each trade
        this.buyPrice = Phaser.Math.Between(35, 48);
        this.sellPrice = Phaser.Math.Between(88, 108);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.creditsText.setText(`CREDITS: ${this.credits} CR`);
        this.cargoText.setText(`CARGO: ${this.cargo} / ${this.maxCargo} ORE`);
        this.profitText.setText(`PROFIT: +${this.profit} CR`);
        this.buyPriceText.setText(`BUY ORE: ${this.buyPrice} CR`);
        this.sellPriceText.setText(`SELL ORE: ${this.sellPrice} CR`);
        this.spreadText.setText(`PRICE SPREAD: +${this.sellPrice - this.buyPrice} CR / UNIT`);
        this.cargoIcon.setVisible(this.cargo > 0);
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

    update (time, delta)
    {
        const dt = delta / 1000;
        this.space.tilePositionX += 14 * dt;

        const dx = this.targetX - this.ship.x;
        if (Math.abs(dx) > 4)
        {
            const dir = Math.sign(dx);
            this.ship.x += dir * 145 * dt;
            this.ship.setFlipX(dir < 0);
            this.ship.y = 224 + Math.sin(time * 0.008) * 6;
            this.cargoIcon.setPosition(this.ship.x, this.ship.y + 34);
        }
        else if (this.port === 'transit')
        {
            this.port = this.targetX > 400 ? 'right' : 'left';
            if (this.autoDemo)
            {
                if (this.port === 'right')
                {
                    this.sellCargo();
                    this.time.delayedCall(650, () => { if (this.autoDemo) this.flyTo('left'); });
                }
                else
                {
                    while (this.cargo < 2 && this.credits >= this.buyPrice)
                    {
                        this.buyCargo();
                    }
                    this.time.delayedCall(650, () => { if (this.autoDemo) this.flyTo('right'); });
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
