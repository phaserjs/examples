class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Trick Taking', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Felt ring for center trick area
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.78);
        g.fillCircle(400, 254, 152);
        g.lineStyle(3, 0xd4af37, 0.85);
        g.strokeCircle(400, 254, 152);

        //  Trump & Tricks Won HUD panels
        this.add.rectangle(116, 86, 174, 52, 0x0f172a, 0.9).setStrokeStyle(2, 0xfacc15);
        this.add.text(116, 74, 'TRUMP SUIT', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.add.text(116, 96, '♠ SPADES', { font: 'bold 18px Arial', fill: '#fde047' }).setOrigin(0.5);

        this.add.rectangle(684, 86, 174, 52, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.add.text(684, 74, 'TRICKS WON', { font: 'bold 11px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.scoreText = this.add.text(684, 96, '', { font: 'bold 16px Arial', fill: '#4ade80' }).setOrigin(0.5);

        //  3 Rival seats (North, West, East)
        this.add.text(400, 62, 'NORTH', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        this.add.text(116, 232, 'WEST', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        this.add.text(684, 232, 'EAST', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        this.add.image(400, 96, 'cards', 'back').setScale(0.24);
        this.add.image(116, 274, 'cards', 'back').setScale(0.32).setAngle(90);
        this.add.image(684, 274, 'cards', 'back').setScale(0.32).setAngle(90);

        this.leadText = this.add.text(400, 140, '', {
            font: 'bold 14px Arial',
            fill: '#fde68a',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 396, '', {
            font: 'bold 16px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 160 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.youTricks = 1;
        this.rivalTricks = 1;
        this.trickSprites = [];
        this.handSprites = [];
        this.busy = false;
        this.autoDemo = true;

        this.rounds = [
            {
                lead: 'hearts',
                table: [
                    { seat: 'WEST', suit: 'hearts', rank: 7, frame: 'hearts7', x: 326, y: 254 },
                    { seat: 'NORTH', suit: 'hearts', rank: 11, frame: 'heartsJack', x: 400, y: 204 },
                    { seat: 'EAST', suit: 'hearts', rank: 3, frame: 'hearts3', x: 474, y: 254 }
                ],
                hand: [
                    { suit: 'hearts', rank: 5, frame: 'hearts5' },
                    { suit: 'hearts', rank: 14, frame: 'heartsAce' },
                    { suit: 'spades', rank: 9, frame: 'spades9' },
                    { suit: 'clubs', rank: 10, frame: 'clubs10' }
                ]
            },
            {
                lead: 'diamonds',
                table: [
                    { seat: 'WEST', suit: 'diamonds', rank: 9, frame: 'diamonds9', x: 326, y: 254 },
                    { seat: 'NORTH', suit: 'diamonds', rank: 13, frame: 'diamondsKing', x: 400, y: 204 },
                    { seat: 'EAST', suit: 'clubs', rank: 8, frame: 'clubs8', x: 474, y: 254 }
                ],
                hand: [
                    { suit: 'diamonds', rank: 4, frame: 'diamonds4' },
                    { suit: 'spades', rank: 6, frame: 'spades6' },
                    { suit: 'spades', rank: 14, frame: 'spadesAce' },
                    { suit: 'hearts', rank: 12, frame: 'heartsQueen' }
                ]
            }
        ];
        this.roundIdx = 0;

        this.add.text(400, 570, 'Click a card in your hand to play into the trick — highest lead suit or ♠ Spades Trump wins!', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.dealRound(0);

        //  Auto-play a winning card periodically so the trick sweep is clearly shown
        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo && !this.busy)
                {
                    this.playFromHand(1);
                }
            }
        });
    }

    dealRound (idx)
    {
        this.roundIdx = idx;
        this.busy = false;
        this.trickSprites.forEach((s) => s.destroy());
        this.handSprites.forEach((s) => s.destroy());
        this.trickSprites.length = 0;
        this.handSprites.length = 0;

        const r = this.rounds[idx];
        const suitSym = r.lead === 'hearts' ? '♥ HEARTS' : '♦ DIAMONDS';
        this.leadText.setText(`LEAD SUIT: ${suitSym}`);
        this.statusText.setText('Your turn! Beat North or play a ♠ Trump!').setFill('#fde68a');
        this.scoreText.setText(`YOU ${this.youTricks} — ${this.rivalTricks} AI`);

        //  Place the 3 rival cards already in the center trick (highlight current highest)
        r.table.forEach((play, i) =>
        {
            if (i === 1)
            {
                const glow = this.add.rectangle(play.x, play.y, 84, 112, 0xfacc15, 0.25).setStrokeStyle(3, 0xfacc15);
                this.trickSprites.push(glow);
            }
            const img = this.add.image(play.x, play.y, 'cards', play.frame).setScale(0.54);
            this.trickSprites.push(img);
        });

        //  Layout player's South hand
        const startX = 244;
        r.hand.forEach((card, i) =>
        {
            const x = startX + i * 104;
            const img = this.add.image(x, 486, 'cards', card.frame)
                .setScale(0.58)
                .setInteractive({ useHandCursor: true });

            img.on('pointerover', () => this.tweens.add({ targets: img, y: 466, scale: 0.64, duration: 110 }));
            img.on('pointerout', () => this.tweens.add({ targets: img, y: 486, scale: 0.58, duration: 110 }));
            img.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.playFromHand(i);
            });
            this.handSprites.push(img);
        });
    }

    cardStrength (card, leadSuit)
    {
        if (card.suit === 'spades')
        {
            return 100 + card.rank;
        }
        return card.suit === leadSuit ? card.rank : 0;
    }

    playFromHand (index)
    {
        if (this.busy)
        {
            return;
        }
        this.busy = true;
        const r = this.rounds[this.roundIdx];
        const card = r.hand[index];
        const sprite = this.handSprites[index];
        this.handSprites.forEach((s) => s.disableInteractive());

        //  Move player's card into center trick
        this.tweens.add({
            targets: sprite,
            x: 400,
            y: 304,
            scale: 0.54,
            duration: 300,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                const cardSprites = this.trickSprites.filter((s) => s.type === 'Image');
                const allPlays = [
                    ...r.table.map((p, i) => ({ ...p, sprite: cardSprites[i] })),
                    { seat: 'YOU', ...card, sprite }
                ];
                let best = allPlays[0];
                allPlays.forEach((p) =>
                {
                    if (this.cardStrength(p, r.lead) > this.cardStrength(best, r.lead))
                    {
                        best = p;
                    }
                });

                const winByTrump = best.suit === 'spades';
                const youWon = best.seat === 'YOU';
                if (youWon) this.youTricks++;
                else this.rivalTricks++;
                this.scoreText.setText(`YOU ${this.youTricks} — ${this.rivalTricks} AI`);

                this.statusText.setText(`${best.seat} WINS THE TRICK${winByTrump ? ' WITH ♠ TRUMP!' : '!'}`)
                    .setFill(youWon ? '#4ade80' : '#f87171');
                this.sparks.explode(18, best.sprite.x, best.sprite.y);

                //  Sweep all 4 trick cards to the winner's seat
                const dest = { YOU: [ 400, 480 ], NORTH: [ 400, 108 ], WEST: [ 116, 294 ], EAST: [ 684, 294 ] }[best.seat];
                this.time.delayedCall(750, () =>
                {
                    this.tweens.add({
                        targets: allPlays.map((p) => p.sprite),
                        x: dest[0],
                        y: dest[1],
                        alpha: 0.15,
                        scale: 0.35,
                        duration: 420,
                        onComplete: () => this.dealRound((this.roundIdx + 1) % this.rounds.length)
                    });
                });
            }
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
