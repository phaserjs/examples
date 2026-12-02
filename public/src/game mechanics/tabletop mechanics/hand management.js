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

        this.add.text(400, 26, 'Hand Management', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Table play zone (top)
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.85);
        g.fillRoundedRect(86, 62, 628, 206, 14);
        g.lineStyle(2, 0xd4af37, 0.85);
        g.strokeRoundedRect(86, 62, 628, 206, 14);

        this.add.text(108, 76, 'PLAYED TO TABLE', { font: 'bold 14px Arial', fill: '#fde68a' });

        //  Mana & Score HUD strip
        this.mana = 5;
        this.maxMana = 5;
        this.score = 4;
        this.autoDemo = true;

        this.add.image(442, 84, 'match3', 'Match3_Icon_23').setDisplaySize(22, 22);
        this.manaText = this.add.text(458, 84, '', { font: 'bold 15px Arial', fill: '#38bdf8' }).setOrigin(0, 0.5);
        this.scoreText = this.add.text(694, 84, '', { font: 'bold 15px Arial', fill: '#4ade80' }).setOrigin(1, 0.5);

        this.statusText = this.add.text(400, 288, 'Hover to inspect, click to play now, or hold cards for combo!', {
            font: 'bold 14px Arial',
            fill: '#f8fafc',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.deckPool = [
            { frame: 'hearts2', cost: 1, val: 2 },
            { frame: 'spades4', cost: 2, val: 4 },
            { frame: 'diamonds6', cost: 2, val: 6 },
            { frame: 'clubs8', cost: 3, val: 8 },
            { frame: 'heartsJack', cost: 4, val: 11 },
            { frame: 'spadesKing', cost: 5, val: 14 },
            { frame: 'diamonds3', cost: 1, val: 3 },
            { frame: 'clubs5', cost: 2, val: 5 },
            { frame: 'spades9', cost: 3, val: 9 },
            { frame: 'heartsAce', cost: 4, val: 13 }
        ];

        this.tableCards = [
            { frame: 'clubs4', cost: 2, val: 4 },
            { frame: 'spades7', cost: 2, val: 7 }
        ];
        this.score = 11;
        this.hand = [
            { frame: 'hearts2', cost: 1, val: 2 },
            { frame: 'diamonds6', cost: 2, val: 6 },
            { frame: 'clubs8', cost: 3, val: 8 },
            { frame: 'heartsJack', cost: 4, val: 11 },
            { frame: 'spadesKing', cost: 5, val: 14 }
        ];

        this.tableGroup = [];
        this.handNodes = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow' ],
            lifespan: 400,
            speed: { min: 50, max: 140 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        const endBtn = this.add.rectangle(400, 524, 180, 34, 0x2563eb)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 524, 'END TURN (DRAW)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        endBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.endTurn();
        });

        this.add.text(400, 570, 'Choose which cards to spend Mana on now and which to hold back  |  END TURN refills Mana & draws', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.renderTable();
        this.renderHand();
        this.refreshHUD();

        //  Auto-lift a card so screenshot shows lifted selection and table state
        this.time.delayedCall(220, () =>
        {
            if (this.autoDemo && this.handNodes[1])
            {
                this.tweens.add({ targets: this.handNodes[1].box, y: 372, scale: 1.08, duration: 260, ease: 'Back.easeOut' });
            }
        });

        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const idx = this.hand.findIndex((c) => c.cost <= this.mana);
                if (idx >= 0 && this.tableCards.length < 5)
                {
                    this.playCard(idx);
                }
                else
                {
                    this.endTurn();
                }
            }
        });
    }

    renderTable ()
    {
        this.tableGroup.forEach((o) => o.destroy());
        this.tableGroup.length = 0;
        const spacing = 108;
        const startX = 400 - ((this.tableCards.length - 1) * spacing) / 2;

        this.tableCards.forEach((c, i) =>
        {
            const img = this.add.image(startX + i * spacing, 178, 'cards', c.frame).setScale(0.62);
            this.tableGroup.push(img);
        });
    }

    renderHand ()
    {
        this.handNodes.forEach((n) => n.box.destroy());
        this.handNodes.length = 0;
        const n = this.hand.length;
        const spacing = 110;
        const startX = 400 - ((n - 1) * spacing) / 2;

        this.hand.forEach((card, i) =>
        {
            const x = startX + i * spacing;
            const y = 404;
            const canPlay = card.cost <= this.mana;
            const box = this.add.container(x, y);

            const img = this.add.image(0, 0, 'cards', card.frame)
                .setScale(0.64)
                .setAlpha(canPlay ? 1 : 0.5)
                .setInteractive({ useHandCursor: true });

            const badge = this.add.circle(-34, -50, 14, canPlay ? 0x0284c7 : 0x475569).setStrokeStyle(2, 0xffffff);
            const costTxt = this.add.text(-34, -50, String(card.cost), { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            const valTxt = this.add.text(0, 72, `+${card.val} PTS`, {
                font: 'bold 13px Arial',
                fill: canPlay ? '#fde047' : '#94a3b8'
            }).setOrigin(0.5);

            box.add([ img, badge, costTxt, valTxt ]);
            box.setAngle((i - (n - 1) / 2) * 3);

            img.on('pointerover', () =>
            {
                box.setDepth(10);
                this.tweens.add({ targets: box, y: 372, scale: 1.08, duration: 130 });
            });
            img.on('pointerout', () =>
            {
                box.setDepth(1);
                this.tweens.add({ targets: box, y: 404, scale: 1, duration: 130 });
            });
            img.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.playCard(i);
            });

            this.handNodes.push({ box, img });
        });
    }

    playCard (index)
    {
        const card = this.hand[index];
        if (!card)
        {
            return;
        }
        if (card.cost > this.mana)
        {
            this.statusText.setText(`Not enough Mana (${card.cost} needed) — hold it or END TURN!`).setFill('#f87171');
            return;
        }

        this.mana -= card.cost;
        this.score += card.val;
        this.hand.splice(index, 1);
        this.tableCards.push(card);
        if (this.tableCards.length > 5)
        {
            this.tableCards.shift();
        }

        this.sparks.explode(14, 400, 178);
        this.statusText.setText(`Played for ${card.cost} Mana (+${card.val} pts). ${this.hand.length} cards held back.`).setFill('#4ade80');
        this.renderTable();
        this.renderHand();
        this.refreshHUD();
    }

    endTurn ()
    {
        this.mana = this.maxMana;
        if (this.tableCards.length >= 5)
        {
            this.tableCards = this.tableCards.slice(-1);
        }
        while (this.hand.length < 5)
        {
            this.hand.push(Phaser.Utils.Array.GetRandom(this.deckPool));
        }
        this.statusText.setText('New turn! Mana refilled to 5 and hand replenished to 5 cards.').setFill('#38bdf8');
        this.renderTable();
        this.renderHand();
        this.refreshHUD();
    }

    refreshHUD ()
    {
        this.manaText.setText(`MANA: ${this.mana} / ${this.maxMana}`);
        this.scoreText.setText(`SCORE: ${this.score}`);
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
