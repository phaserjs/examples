class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Hidden Information', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#07140d', strokeThickness: 5
        }).setOrigin(0.5);

        //  Left panel (Player's private hand) vs Right panel (Rival's hidden hand)
        const g = this.add.graphics();
        g.fillStyle(0x0b1f17, 0.82);
        g.fillRoundedRect(34, 86, 342, 362, 14);
        g.lineStyle(2, 0x4ade80, 0.85);
        g.strokeRoundedRect(34, 86, 342, 362, 14);

        g.fillStyle(0x13162a, 0.84);
        g.fillRoundedRect(424, 86, 342, 362, 14);
        g.lineStyle(2, 0xf87171, 0.85);
        g.strokeRoundedRect(424, 86, 342, 362, 14);

        //  Dashed information barrier down the center
        g.lineStyle(3, 0xfacc15, 0.9);
        for (let y = 86; y < 448; y += 22)
        {
            g.lineBetween(400, y, 400, y + 11);
        }

        this.add.rectangle(400, 66, 134, 24, 0x1e293b).setStrokeStyle(1.5, 0xfacc15);
        this.add.text(400, 66, 'INFO BARRIER', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        //  Player side
        this.add.text(205, 108, 'YOUR VIEW (VISIBLE)', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0.5);
        this.add.image(102, 372, 'monsters', 'hero-warrior').setScale(0.58);
        this.playerEval = this.add.text(255, 368, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#bbf7d0', align: 'center'
        }).setOrigin(0.5);

        //  Rival side
        this.add.text(595, 108, 'RIVAL HAND (HIDDEN)', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#fca5a5'
        }).setOrigin(0.5);
        this.add.image(698, 372, 'monsters', 'swashbuckler').setScale(0.58).setFlipX(true);

        this.tellBubble = this.add.rectangle(546, 368, 190, 56, 0x1e293b, 0.95)
            .setStrokeStyle(2, 0xfacc15);
        this.tellText = this.add.text(546, 368, '', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#fde047', align: 'center'
        }).setOrigin(0.5);

        this.outcomeBanner = this.add.text(400, 474, '', {
            fontFamily: 'Arial', fontSize: '17px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        //  Interactive action buttons
        this.makeButton(240, 520, 'CALL & REVEAL', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.revealShowdown('CALL');
        });
        this.makeButton(400, 520, 'FOLD HAND', 0xb91c1c, () =>
        {
            this.autoDemo = false;
            this.revealShowdown('FOLD');
        });
        this.makeButton(560, 520, 'NEW DEAL', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.dealRound(false);
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ], lifespan: 420, speed: { min: 50, max: 140 },
            scale: { start: 0.35, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(10);

        this.add.text(400, 572, 'Your cards are open; your rival\'s stay hidden — read their tell, then CALL, FOLD, or click a hidden card to peek', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.playerSprites = [];
        this.rivalSprites = [];
        this.qMarks = [];
        this.autoDemo = true;
        this.revealed = false;

        this.dealRound(true);

        //  Auto-demo keeps rival cards hidden through the 800ms screenshot, then cycles reveals
        this.time.addEvent({
            delay: 2600,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (!this.revealed)
                {
                    this.revealShowdown('CALL');
                }
                else
                {
                    this.dealRound(false);
                }
            }
        });
    }

    makeButton (x, y, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, 144, 34, color)
            .setStrokeStyle(2, 0xffffff, 0.75).setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', onClick);
        return btn;
    }

    scoreHand (cards)
    {
        const vals = cards.map((c) => c.v).sort((a, b) => b - a);
        const isPair = vals[0] === vals[1] || vals[1] === vals[2];
        const total = vals[0] + vals[1] + vals[2] + (isPair ? 20 : 0);
        return { total, label: isPair ? `PAIR! (Score ${total})` : `HIGH ${cards.find((c) => c.v === vals[0]).r} (${total})` };
    }

    dealRound (preset)
    {
        this.playerSprites.forEach((s) => s.destroy());
        this.rivalSprites.forEach((s) => s.destroy());
        this.qMarks.forEach((t) => t.destroy());
        this.playerSprites = [];
        this.rivalSprites = [];
        this.qMarks = [];
        this.revealed = false;

        const deck = [
            { f: 'spadesAce', v: 14, r: 'A' }, { f: 'heartsKing', v: 13, r: 'K' },
            { f: 'diamondsQueen', v: 12, r: 'Q' }, { f: 'clubsJack', v: 11, r: 'J' },
            { f: 'heartsAce', v: 14, r: 'A' }, { f: 'spades10', v: 10, r: '10' },
            { f: 'diamonds7', v: 7, r: '7' }, { f: 'clubs5', v: 5, r: '5' },
            { f: 'hearts4', v: 4, r: '4' }, { f: 'spades8', v: 8, r: '8' }
        ];

        if (preset)
        {
            this.playerHand = [ deck[0], deck[1], deck[6] ];
            this.rivalHand = [ deck[7], deck[8], deck[9] ];
        }
        else
        {
            Phaser.Utils.Array.Shuffle(deck);
            this.playerHand = deck.slice(0, 3);
            this.rivalHand = deck.slice(3, 6);
        }

        const pScore = this.scoreHand(this.playerHand);
        const rScore = this.scoreHand(this.rivalHand);
        this.playerEval.setText(`YOUR HAND\n${pScore.label}`);

        const bluffing = rScore.total < 24;
        this.tellText.setText(bluffing ? '"I RAISE +50!"\n(Sweating... Bluff?)' : '"ALL IN +80!"\n(Calm smirk...)');
        this.outcomeBanner.setText('Read the rival\'s bet — do they hold a stronger hand, or a bluff?').setColor('#e2e8f0');

        //  Draw player's 3 visible cards
        this.playerHand.forEach((c, i) =>
        {
            const card = this.add.image(118 + i * 88, 224, 'cards', c.f).setScale(0.58);
            this.playerSprites.push(card);
        });

        //  Draw rival's 3 hidden face-down cards with floating '?' markers
        this.rivalHand.forEach((c, i) =>
        {
            const x = 508 + i * 88;
            const card = this.add.image(x, 224, 'cards', 'back').setScale(0.58)
                .setInteractive({ useHandCursor: true });
            const q = this.add.text(x, 148, '?', {
                fontFamily: 'Arial', fontSize: '30px', fontStyle: 'bold',
                color: '#facc15', stroke: '#0b0f1a', strokeThickness: 5
            }).setOrigin(0.5);

            this.tweens.add({ targets: q, y: 140, duration: 550, yoyo: true, repeat: -1, ease: 'Sine.easeInOut', delay: i * 140 });

            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.flipCard(card, c.f, q);
            });

            this.rivalSprites.push(card);
            this.qMarks.push(q);
        });
    }

    flipCard (sprite, faceFrame, qMark)
    {
        if (sprite.frame.name !== 'back')
        {
            return;
        }
        this.tweens.add({
            targets: sprite, scaleX: 0, duration: 120,
            onComplete: () =>
            {
                sprite.setFrame(faceFrame);
                if (qMark)
                {
                    qMark.setVisible(false);
                }
                this.tweens.add({ targets: sprite, scaleX: 0.58, duration: 140 });
            }
        });
    }

    revealShowdown (action)
    {
        if (this.revealed)
        {
            return;
        }
        this.revealed = true;

        this.rivalSprites.forEach((s, i) => this.flipCard(s, this.rivalHand[i].f, this.qMarks[i]));

        const pScore = this.scoreHand(this.playerHand).total;
        const rScore = this.scoreHand(this.rivalHand).total;

        if (action === 'FOLD')
        {
            const msg = pScore > rScore ? 'YOU FOLDED THE BETTER HAND — Rival successfully bluffed!' : 'GOOD FOLD — Rival really had the stronger hand!';
            this.outcomeBanner.setText(msg).setColor(pScore > rScore ? '#fb923c' : '#4ade80');
        }
        else if (pScore >= rScore)
        {
            this.outcomeBanner.setText(`SHOWDOWN: YOU WIN (${pScore} vs ${rScore}) — Bluff caught!`).setColor('#4ade80');
            this.sparks.explode(18, 205, 224);
        }
        else
        {
            this.outcomeBanner.setText(`SHOWDOWN: RIVAL WINS (${rScore} vs ${pScore}) — They weren't bluffing!`).setColor('#f87171');
            this.sparks.explode(18, 595, 224);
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
