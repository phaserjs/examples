class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Deck Building', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Table trays for Market and Player Deck
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.84);
        g.fillRoundedRect(46, 56, 708, 224, 14);
        g.lineStyle(2, 0xd4af37, 0.85);
        g.strokeRoundedRect(46, 56, 708, 224, 14);

        g.fillStyle(0x0f172a, 0.86);
        g.fillRoundedRect(46, 298, 708, 246, 14);
        g.lineStyle(2, 0x38bdf8, 0.75);
        g.strokeRoundedRect(46, 298, 708, 246, 14);

        this.add.text(68, 70, 'CARD MARKET  (Click a card to buy & add to your deck)', {
            font: 'bold 14px Arial',
            fill: '#fde68a'
        });

        this.gold = 9;
        this.deck = [
            { frame: 'clubs2', power: 1 },
            { frame: 'diamonds2', power: 1 },
            { frame: 'hearts3', power: 2 }
        ];
        this.autoDemo = true;
        this.buying = false;

        this.marketOffers = [
            { frame: 'diamonds7', cost: 2, power: 3, label: 'Scout' },
            { frame: 'heartsJack', cost: 3, power: 5, label: 'Knight' },
            { frame: 'clubsQueen', cost: 5, power: 8, label: 'Archmage' },
            { frame: 'spadesAce', cost: 7, power: 12, label: 'Titan' }
        ];

        this.marketNodes = [];
        this.marketOffers.forEach((offer, i) =>
        {
            const x = 152 + i * 165;
            const y = 166;
            const card = this.add.image(x, y, 'cards', offer.frame)
                .setScale(0.64)
                .setInteractive({ useHandCursor: true });

            this.add.image(x - 42, y + 78, 'match3', 'Match3_Icon_28').setDisplaySize(20, 20);
            const costTxt = this.add.text(x - 28, y + 78, `${offer.cost}G`, {
                font: 'bold 13px Arial',
                fill: '#facc15'
            }).setOrigin(0, 0.5);

            const powTxt = this.add.text(x + 48, y + 78, `+${offer.power} PWR`, {
                font: 'bold 13px Arial',
                fill: '#4ade80'
            }).setOrigin(1, 0.5);

            card.on('pointerover', () => card.setScale(0.7));
            card.on('pointerout', () => card.setScale(0.64));
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.buyCard(i);
            });

            this.marketNodes.push({ card, costTxt, powTxt, x, y });
        });

        //  Bottom-left: Gold & Deck Engine Power meter
        this.add.image(90, 344, 'match3', 'Match3_Icon_28').setDisplaySize(34, 34);
        this.goldText = this.add.text(116, 344, '', {
            font: 'bold 24px Arial',
            fill: '#facc15'
        }).setOrigin(0, 0.5);

        this.powerLabel = this.add.text(74, 392, '', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        });

        this.add.rectangle(234, 434, 320, 22, 0x1e293b).setStrokeStyle(2, 0x475569);
        this.powerFill = this.add.rectangle(76, 434, 40, 18, 0x22c55e).setOrigin(0, 0.5);

        this.statusText = this.add.text(74, 464, 'Starter deck is weak — buy strong cards to build an engine!', {
            font: '13px Arial',
            fill: '#94a3b8'
        });

        this.makeButton(148, 510, 150, 34, 'NEXT TURN (+5G)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.gold += 5;
            this.statusText.setText('New turn! +5 Gold earned from your deck.');
            this.refreshHUD();
        });

        this.makeButton(302, 510, 118, 34, 'RESET DECK', 0x475569, () =>
        {
            this.autoDemo = false;
            this.resetDeck();
        });

        //  Bottom-right: Growing Deck Stack
        this.deckTitle = this.add.text(588, 318, '', {
            font: 'bold 15px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        this.deckContainer = this.add.container(572, 434);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green' ],
            lifespan: 450,
            speed: { min: 60, max: 160 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 572, 'Click market cards to acquire them into your deck  |  Tweens fly cards into a Container stack', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.refreshDeckStack();
        this.refreshHUD();

        //  Auto-demonstrate buying a card immediately so the flight & deck growth show right away
        this.buyCard(1);

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.deck.length >= 8)
                {
                    this.resetDeck();
                }
                else
                {
                    this.gold += 3;
                    const idx = Phaser.Math.Clamp(this.deck.length - 3, 0, 3);
                    this.buyCard(idx);
                }
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', onClick);
        return btn;
    }

    buyCard (index)
    {
        const offer = this.marketOffers[index];
        const node = this.marketNodes[index];
        if (this.buying)
        {
            return;
        }
        if (this.gold < offer.cost)
        {
            this.statusText.setText(`Need ${offer.cost}G for ${offer.label} — click NEXT TURN (+5G)!`).setFill('#f87171');
            return;
        }

        this.buying = true;
        this.gold -= offer.cost;
        this.refreshHUD();

        const flyer = this.add.image(node.x, node.y, 'cards', offer.frame).setScale(0.64).setDepth(20);
        this.tweens.add({
            targets: flyer,
            x: 572 + Math.min(this.deck.length, 7) * 6,
            y: 434 - Math.min(this.deck.length, 7) * 4,
            angle: 12,
            scale: 0.62,
            duration: 520,
            ease: 'Cubic.easeInOut',
            onComplete: () =>
            {
                flyer.destroy();
                this.deck.push({ frame: offer.frame, power: offer.power });
                this.buying = false;
                this.sparks.explode(14, 588, 420);
                this.statusText.setText(`Added ${offer.label} (+${offer.power} PWR) to your deck!`).setFill('#4ade80');
                this.refreshDeckStack();
                this.refreshHUD();
            }
        });
    }

    resetDeck ()
    {
        this.gold = 9;
        this.deck = [
            { frame: 'clubs2', power: 1 },
            { frame: 'diamonds2', power: 1 },
            { frame: 'hearts3', power: 2 }
        ];
        this.statusText.setText('Deck reset to 3 starter cards.').setFill('#94a3b8');
        this.refreshDeckStack();
        this.refreshHUD();
    }

    refreshDeckStack ()
    {
        this.deckContainer.removeAll(true);
        const shown = this.deck.slice(-8);
        shown.forEach((c, i) =>
        {
            const img = this.add.image(i * 7 - 24, -i * 4 + 12, 'cards', c.frame).setScale(0.6);
            this.deckContainer.add(img);
        });
        this.deckTitle.setText(`YOUR DECK  (${this.deck.length} cards)`);
    }

    refreshHUD ()
    {
        const totalPower = this.deck.reduce((sum, c) => sum + c.power, 0);
        this.goldText.setText(`${this.gold} GOLD`);
        this.powerLabel.setText(`DECK ENGINE POWER: ${totalPower} / 40`);
        const ratio = Phaser.Math.Clamp(totalPower / 40, 0.06, 1);
        this.tweens.add({ targets: this.powerFill, width: Math.round(316 * ratio), duration: 240 });

        this.marketOffers.forEach((offer, i) =>
        {
            const canBuy = this.gold >= offer.cost;
            this.marketNodes[i].card.setAlpha(canBuy ? 1 : 0.45);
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
