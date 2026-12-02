class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Auction & Bidding', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Auction podium (top center)
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.88);
        g.fillRoundedRect(230, 58, 340, 224, 16);
        g.lineStyle(3, 0xd4af37, 0.9);
        g.strokeRoundedRect(230, 58, 340, 224, 16);

        this.lotTitle = this.add.text(400, 78, '', { font: 'bold 16px Arial', fill: '#fde68a' }).setOrigin(0.5);
        this.lotCard = this.add.image(330, 174, 'cards', 'spadesAce').setScale(0.68);
        this.lotGem = this.add.image(466, 148, 'match3', 'Match3_Icon_19').setDisplaySize(54, 54);
        this.lotEst = this.add.text(466, 198, '', { font: 'bold 13px Arial', fill: '#cbd5e1', align: 'center' }).setOrigin(0.5);

        this.highBidBanner = this.add.text(400, 258, '', {
            font: 'bold 18px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left bidder (YOU) & Right bidder (RIVAL)
        this.add.circle(132, 360, 48, 0x0f172a, 0.9).setStrokeStyle(3, 0xf97316);
        this.add.circle(668, 360, 48, 0x0f172a, 0.9).setStrokeStyle(3, 0x38bdf8);
        this.add.image(132, 356, 'monsters', 'hero-warrior').setScale(0.64);
        this.add.image(668, 356, 'monsters', 'hero-mage').setScale(0.58).setFlipX(true);

        this.youGoldTxt = this.add.text(132, 434, '', { font: 'bold 16px Arial', fill: '#facc15' }).setOrigin(0.5);
        this.rivalGoldTxt = this.add.text(668, 434, '', { font: 'bold 16px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        this.youBubble = this.makeBubble(250, 344, 0xf97316, 'BID: 4G');
        this.rivalBubble = this.makeBubble(550, 344, 0x0284c7, 'BID: 5G');

        this.verdictText = this.add.text(400, 346, '', {
            font: 'bold 28px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.lots = [
            { name: 'ROYAL DIAMOND ACE', card: 'spadesAce', gem: 'Match3_Icon_19', trueVal: 11, maxAi: 9 },
            { name: 'CRIMSON RUBY KING', card: 'heartsKing', gem: 'Match3_Icon_17', trueVal: 9, maxAi: 7 },
            { name: 'EMERALD QUEEN', card: 'clubsQueen', gem: 'Match3_Icon_18', trueVal: 12, maxAi: 10 }
        ];

        this.youGold = 25;
        this.rivalGold = 25;
        this.youLots = 0;
        this.rivalLots = 0;
        this.lotIdx = 0;
        this.autoDemo = true;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 160 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive bidding buttons
        this.makeButton(180, 508, 128, 38, 'BID +1G', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.playerBid(1);
        });
        this.makeButton(324, 508, 128, 38, 'BID +3G', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.playerBid(3);
        });
        this.makeButton(468, 508, 128, 38, 'PASS (FOLD)', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.resolveSale('rival');
        });
        this.makeButton(616, 508, 134, 38, 'NEXT LOT', 0x475569, () =>
        {
            this.autoDemo = false;
            this.startLot((this.lotIdx + 1) % this.lots.length);
        });

        this.add.text(400, 570, 'Bid higher to win valuable lots — overbidding drains your purse while passing saves gold for the next item', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.startLot(0);

        //  Auto-demo raises bids dynamically so thumbnail captures live auction tension
        this.time.delayedCall(180, () =>
        {
            if (this.autoDemo && !this.sold)
            {
                this.playerBid(2);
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
                if (this.sold)
                {
                    this.startLot((this.lotIdx + 1) % this.lots.length);
                }
                else if (this.currentBid < this.currentLot.maxAi)
                {
                    this.playerBid(2);
                }
                else
                {
                    this.resolveSale(this.leader);
                }
            }
        });
    }

    makeBubble (x, y, color, text)
    {
        const box = this.add.rectangle(x, y, 114, 40, color, 0.92).setStrokeStyle(2, 0xffffff);
        const txt = this.add.text(x, y, text, { font: 'bold 16px Arial', fill: '#ffffff' }).setOrigin(0.5);
        return { box, txt };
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

    startLot (idx)
    {
        this.lotIdx = idx;
        this.currentLot = this.lots[idx];
        this.currentBid = 3;
        this.leader = 'rival';
        this.sold = false;

        this.lotTitle.setText(`LOT #${idx + 1}: ${this.currentLot.name}`);
        this.lotCard.setFrame(this.currentLot.card);
        this.lotGem.setFrame(this.currentLot.gem).setDisplaySize(54, 54);
        this.lotEst.setText(`EST. VALUE\n${this.currentLot.trueVal - 2}–${this.currentLot.trueVal + 2}G`);

        this.youBubble.txt.setText('BID: 2G');
        this.rivalBubble.txt.setText('BID: 3G');
        this.verdictText.setText('');
        this.refreshHUD();
    }

    playerBid (raise)
    {
        if (this.sold)
        {
            return;
        }
        const next = this.currentBid + raise;
        if (next > this.youGold)
        {
            this.verdictText.setText('NOT ENOUGH GOLD').setFill('#f87171');
            return;
        }

        this.currentBid = next;
        this.leader = 'you';
        this.youBubble.txt.setText(`BID: ${next}G`);
        this.tweens.add({ targets: [ this.youBubble.box, this.youBubble.txt ], scale: { from: 1.2, to: 1 }, duration: 180 });
        this.refreshHUD();

        //  Rival decides whether to counter-bid or fold
        this.time.delayedCall(600, () =>
        {
            if (this.sold)
            {
                return;
            }
            if (this.currentBid + 1 <= this.currentLot.maxAi && this.currentBid + 1 <= this.rivalGold)
            {
                this.currentBid += 1;
                this.leader = 'rival';
                this.rivalBubble.txt.setText(`BID: ${this.currentBid}G`);
                this.tweens.add({ targets: [ this.rivalBubble.box, this.rivalBubble.txt ], scale: { from: 1.2, to: 1 }, duration: 180 });
                this.refreshHUD();
            }
            else
            {
                this.rivalBubble.txt.setText('PASS!');
                this.resolveSale('you');
            }
        });
    }

    resolveSale (winner)
    {
        if (this.sold)
        {
            return;
        }
        this.sold = true;
        if (winner === 'you')
        {
            this.youGold = Math.max(0, this.youGold - this.currentBid);
            this.youLots++;
            const profit = this.currentLot.trueVal - this.currentBid;
            this.verdictText.setText(`SOLD TO YOU! (${profit >= 0 ? '+' : ''}${profit}G val)`).setFill('#4ade80');
        }
        else
        {
            this.rivalGold = Math.max(0, this.rivalGold - this.currentBid);
            this.rivalLots++;
            this.verdictText.setText('SOLD TO RIVAL!').setFill('#38bdf8');
        }
        if (this.youGold < 5) this.youGold = 25;
        if (this.rivalGold < 5) this.rivalGold = 25;

        this.sparks.explode(20, 400, 174);
        this.refreshHUD();
    }

    refreshHUD ()
    {
        const who = this.leader === 'you' ? 'YOU' : 'RIVAL';
        this.highBidBanner.setText(`HIGH BID: ${this.currentBid} GOLD (${who})`);
        this.youGoldTxt.setText(`YOU: ${this.youGold}G  (${this.youLots} won)`);
        this.rivalGoldTxt.setText(`RIVAL: ${this.rivalGold}G  (${this.rivalLots} won)`);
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
