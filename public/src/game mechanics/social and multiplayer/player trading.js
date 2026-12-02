class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stone', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'stone').setTint(0x334155);

        //  Title
        this.add.text(400, 24, 'Player Trading', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Two Players on Opposite Sides
        this.add.image(102, 160, 'monsters', 'hero-warrior').setScale(0.66);
        this.add.text(102, 86, 'PLAYER 1', { font: 'bold 15px Arial', fill: '#fde047', backgroundColor: '#0f172a', padding: { x: 8, y: 2 } }).setOrigin(0.5);

        this.add.image(698, 160, 'monsters', 'hero-mage').setScale(0.66).setFlipX(true);
        this.add.text(698, 86, 'PLAYER 2', { font: 'bold 15px Arial', fill: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 8, y: 2 } }).setOrigin(0.5);

        //  Central Split Trade Window
        this.add.rectangle(400, 242, 360, 248, 0x0b1120, 0.94).setStrokeStyle(3, 0x94a3b8);
        this.add.rectangle(400, 250, 2, 198, 0x475569);
        this.add.text(400, 138, 'DIRECT TRADE WINDOW', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.add.text(310, 166, 'P1 OFFER', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.add.text(490, 166, 'P2 OFFER', { font: 'bold 13px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        this.p1OfferSlot = this.add.rectangle(310, 244, 108, 108, 0x1e293b).setStrokeStyle(2, 0xfbbf24);
        this.p2OfferSlot = this.add.rectangle(490, 244, 108, 108, 0x1e293b).setStrokeStyle(2, 0x38bdf8);

        this.p1ValTxt = this.add.text(310, 322, 'VALUE: 180g', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.p2ValTxt = this.add.text(490, 322, 'VALUE: 175g', { font: 'bold 13px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.dealBanner = this.add.text(400, 82, 'FAIR EXCHANGE — READY TO TRADE', {
            font: 'bold 15px Arial',
            fill: '#4ade80',
            backgroundColor: '#0f172a',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5);
        this.add.text(400, 244, '⇄', { font: 'bold 30px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        //  Inventories (4 items per player matching the match3 atlas icons)
        this.p1Items = [
            { frame: 'Match3_Icon_19', name: 'Diamond', value: 220 },
            { frame: 'Match3_Icon_06', name: 'Pumpkin', value: 140 },
            { frame: 'Match3_Icon_12', name: 'Banana', value: 85 },
            { frame: 'Match3_Icon_16', name: 'Berries', value: 115 }
        ];
        this.p2Items = [
            { frame: 'Match3_Icon_24', name: 'Amber Gem', value: 210 },
            { frame: 'Match3_Icon_09', name: 'Grapes', value: 130 },
            { frame: 'Match3_Icon_02', name: 'Burger', value: 165 },
            { frame: 'Match3_Icon_14', name: 'Kiwi', value: 95 }
        ];

        this.p1Selected = 0;
        this.p2Selected = 0;
        this.swapping = false;
        this.tradesDone = 2;
        this.autoDemo = true;
        this.demoTimer = 0;

        this.p1OfferIcon = this.add.image(310, 236, 'match3', this.p1Items[0].frame).setDisplaySize(64, 64);
        this.p1OfferName = this.add.text(310, 282, '', { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.p2OfferIcon = this.add.image(490, 236, 'match3', this.p2Items[0].frame).setDisplaySize(64, 64);
        this.p2OfferName = this.add.text(490, 282, '', { font: 'bold 12px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green', 'white' ],
            speed: { min: 50, max: 160 },
            lifespan: 420,
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Inventory Grids for Both Players
        this.p1Cards = [];
        this.p2Cards = [];
        this.buildInventory(1, 56, 250, this.p1Items, this.p1Cards, 0xfbbf24);
        this.buildInventory(2, 650, 250, this.p2Items, this.p2Cards, 0x38bdf8);

        //  Accept Trade Button
        const acceptBtn = this.add.rectangle(400, 412, 224, 44, 0x059669)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 412, '✓ ACCEPT & SWAP ITEMS', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        acceptBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.executeTrade();
        });

        this.tradeCountTxt = this.add.text(400, 456, 'COMPLETED TRADES: 2', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        this.refreshDisplay();

        //  Kick off an animated swap slightly after load so item exchange is live in screenshot
        this.time.delayedCall(450, () =>
        {
            if (this.autoDemo) this.executeTrade();
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Item in Either Inventory to Change the Offer  |  Click ACCEPT to Complete the Trade', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    buildInventory (playerNum, startX, startY, items, list, color)
    {
        for (let i = 0; i < items.length; i++)
        {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = startX + col * 92;
            const y = startY + row * 102;
            const bg = this.add.rectangle(x, y, 82, 90, 0x0f172a, 0.92)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const icon = this.add.image(x, y - 10, 'match3', items[i].frame).setDisplaySize(44, 44);
            const price = this.add.text(x, y + 28, `${items[i].value}g`, { font: 'bold 12px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
            bg.on('pointerdown', () =>
            {
                if (this.swapping) return;
                this.autoDemo = false;
                if (playerNum === 1) this.p1Selected = i;
                else this.p2Selected = i;
                this.refreshDisplay();
            });
            list.push({ bg, icon, price, color });
        }
    }

    refreshDisplay ()
    {
        const a = this.p1Items[this.p1Selected];
        const b = this.p2Items[this.p2Selected];

        this.p1Cards.forEach((c, i) =>
        {
            c.icon.setFrame(this.p1Items[i].frame).setDisplaySize(44, 44);
            c.price.setText(`${this.p1Items[i].value}g`);
            c.bg.setStrokeStyle(i === this.p1Selected ? 3 : 1, i === this.p1Selected ? 0xfbbf24 : 0x475569);
        });
        this.p2Cards.forEach((c, i) =>
        {
            c.icon.setFrame(this.p2Items[i].frame).setDisplaySize(44, 44);
            c.price.setText(`${this.p2Items[i].value}g`);
            c.bg.setStrokeStyle(i === this.p2Selected ? 3 : 1, i === this.p2Selected ? 0x38bdf8 : 0x475569);
        });

        this.p1OfferIcon.setPosition(310, 236).setFrame(a.frame).setDisplaySize(64, 64);
        this.p1OfferName.setText(a.name);
        this.p1ValTxt.setText(`VALUE: ${a.value}g`);

        this.p2OfferIcon.setPosition(490, 236).setFrame(b.frame).setDisplaySize(64, 64);
        this.p2OfferName.setText(b.name);
        this.p2ValTxt.setText(`VALUE: ${b.value}g`);

        const diff = Math.abs(a.value - b.value);
        if (diff <= 40)
        {
            this.dealBanner.setText(`✓ FAIR DEAL  (Δ ${diff}g)  —  BOTH READY`).setColor('#4ade80');
        }
        else
        {
            this.dealBanner.setText(`UNEVEN OFFER  (Δ ${diff}g)  —  CLICK TO ADJUST`).setColor('#fbbf24');
        }
    }

    executeTrade ()
    {
        if (this.swapping)
        {
            return;
        }
        this.swapping = true;
        this.dealBanner.setText('⇄ EXCHANGING ITEMS...').setColor('#fde047');

        //  Arc items across to opposite traders
        this.tweens.add({
            targets: this.p1OfferIcon,
            x: 490,
            y: 196,
            duration: 380,
            ease: 'Sine.easeInOut',
            yoyo: false
        });
        this.tweens.add({
            targets: this.p2OfferIcon,
            x: 310,
            y: 274,
            duration: 380,
            ease: 'Sine.easeInOut',
            onComplete: () =>
            {
                const tmp = this.p1Items[this.p1Selected];
                this.p1Items[this.p1Selected] = this.p2Items[this.p2Selected];
                this.p2Items[this.p2Selected] = tmp;

                this.tradesDone++;
                this.tradeCountTxt.setText(`COMPLETED TRADES: ${this.tradesDone}`);
                this.sparks.explode(20, 400, 240);
                this.swapping = false;
                this.refreshDisplay();
                this.dealBanner.setText('★ DEAL! ITEMS EXCHANGED ★').setColor('#4ade80');
            }
        });
    }

    update (time, delta)
    {
        if (this.autoDemo && !this.swapping)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 2600)
            {
                this.demoTimer = 0;
                this.p1Selected = (this.p1Selected + 1) % 4;
                this.p2Selected = (this.p2Selected + 1) % 4;
                this.refreshDisplay();
                this.time.delayedCall(600, () =>
                {
                    if (this.autoDemo) this.executeTrade();
                });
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
