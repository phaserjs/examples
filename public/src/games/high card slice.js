//  High Card Slice
//  Inspired by "High Card Slice" by Richard Mansfield,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 1, pp. 13-17.
//  Reimagined in Phaser 4 with casino card flips, SDF felt & chip styling, and particle bursts.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.suits = [ 'clubs', 'diamonds', 'hearts', 'spades' ];
        this.ranks = [ '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace' ];
        this.betOptions = [ 10, 25, 50, 100, 'ALL' ];
    }

    preload ()
    {
        this.load.image('felt', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bankroll = 500;
        this.bestBankroll = 500;
        this.selectedBetIndex = 2;
        this.streak = 0;
        this.rounds = 0;
        this.history = [];
        this.isDealing = false;
        this.gameOver = false;
        this.demoMode = true;
        this.demoTimer = 700;

        this.buildTable();
        this.buildCards();
        this.buildControls();
        this.buildHud();

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'green' ],
            lifespan: { min: 450, max: 900 },
            speed: { min: 70, max: 230 },
            scale: { start: 0.45, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        this.setupInput();
        this.refreshHud();
        this.refreshChipHighlights();
    }

    buildTable ()
    {
        //  Layered green felt backdrop with SDF mahogany rails and warm table spotlight
        this.add.image(400, 300, 'felt').setDisplaySize(800, 600).setTint(0x98c4a4);

        const bg = this.add.graphics();

        bg.fillRadialGradient(400, 265, 40, 440, [ { color: 0x1b6b45, alpha: 0.45 }, { color: 0x061d12, alpha: 0.85 } ]);
        bg.fillRect(0, 0, 800, 600);

        //  Mahogany outer frame
        bg.fillLinearGradient(0, 0, 0, 60, [ 0x5c2d1c, 0x2a120a ]);
        bg.fillRect(0, 0, 800, 60);
        bg.fillLinearGradient(0, 548, 0, 600, [ 0x3b1c11, 0x1e0c06 ]);
        bg.fillRect(0, 548, 800, 52);

        //  Ornate brass table border
        bg.lineStyle(3, 0xd8a948, 0.85);
        bg.strokeRoundedRect(24, 72, 752, 466, 22);
        bg.lineStyle(1, 0xf6db8b, 0.35);
        bg.strokeRoundedRect(32, 80, 736, 450, 16);

        //  Card pedestal zones
        const drawPedestal = (cx, cy, accent) =>
        {
            bg.fillStyle(0x072619, 0.65);
            bg.fillRoundedRect(cx - 86, cy - 112, 172, 224, 16);
            bg.lineStyle(2, accent, 0.65);
            bg.strokeRoundedRect(cx - 86, cy - 112, 172, 224, 16);
        };

        drawPedestal(252, 232, 0x4de6a8);
        drawPedestal(548, 232, 0xff7b6b);

        //  Center VS medallion
        bg.fillRadialGradient(400, 226, 4, 34, [ 0xfff0a6, 0xf2be42, 0x9b6618 ]);
        bg.fillCircle(400, 232, 30);
        bg.lineStyle(2, 0xfff3c4, 0.9);
        bg.strokeCircle(400, 232, 30);

        this.add.text(400, 232, 'VS', {
            fontFamily: 'Georgia, serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#211304'
        }).setOrigin(0.5);

        this.add.text(252, 102, 'YOUR CARD', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#7ef7c7'
        }).setOrigin(0.5);

        this.add.text(548, 102, 'DEALER', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ff9c8f'
        }).setOrigin(0.5);
    }

    buildCards ()
    {
        //  Card deck visual stack in top center
        for (let i = 0; i < 3; i++)
        {
            this.add.image(400 + i * 2, 146 - i * 2, 'cards', 'back').setScale(0.36).setAlpha(0.85);
        }

        this.playerShadow = this.add.ellipse(252, 326, 124, 24, 0x000000, 0.4);
        this.dealerShadow = this.add.ellipse(548, 326, 124, 24, 0x000000, 0.4);

        this.playerCardSprite = this.add.image(252, 232, 'cards', 'back').setScale(0.92).setDepth(10);
        this.dealerCardSprite = this.add.image(548, 232, 'cards', 'back').setScale(0.92).setDepth(10);

        this.playerCardLabel = this.add.text(252, 354, 'READY TO DRAW', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#b8e8d3'
        }).setOrigin(0.5);

        this.dealerCardLabel = this.add.text(548, 354, 'HOUSE DECK', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#f2c1b8'
        }).setOrigin(0.5);
    }

    buildControls ()
    {
        this.chipButtons = [];
        const chipColors = [ 0x3b82f6, 0x10b981, 0xeab308, 0xef4444, 0xa855f7 ];
        const startX = 112;
        const stepX = 96;
        const y = 458;

        for (let i = 0; i < this.betOptions.length; i++)
        {
            const cx = startX + i * stepX;
            const opt = this.betOptions[i];
            const label = opt === 'ALL' ? 'ALL IN' : '$' + opt;

            const ring = this.add.graphics().setDepth(14);
            const g = this.add.graphics().setDepth(15);

            g.fillRadialGradient(cx - 5, y - 5, 3, 32, [ 0xffffff, chipColors[i], 0x0f172a ]);
            g.fillCircle(cx, y, 28);
            g.lineStyle(3, 0xffffff, 0.85);
            g.strokeCircle(cx, y, 23);
            g.lineStyle(2, 0x121820, 0.55);
            g.strokeCircle(cx, y, 28);

            const txt = this.add.text(cx, y, label, {
                fontFamily: 'monospace',
                fontSize: opt === 'ALL' ? '12px' : '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#0b1410',
                strokeThickness: 3
            }).setOrigin(0.5).setDepth(16);

            const hit = this.add.circle(cx, y, 30, 0x000000, 0)
                .setInteractive({ useHandCursor: true })
                .setDepth(18);

            hit.on('pointerdown', () =>
            {
                this.claimControl();
                if (!this.isDealing && !this.gameOver)
                {
                    this.selectedBetIndex = i;
                    this.refreshChipHighlights();
                    this.refreshHud();
                }
            });

            this.chipButtons.push({ cx, y, ring, txt, hit });
        }

        //  Primary DEAL button
        this.dealBtnBg = this.add.graphics().setDepth(15);
        this.drawDealButton(false);

        this.dealBtnText = this.add.text(656, y, 'DEAL HAND', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#181002'
        }).setOrigin(0.5).setDepth(16);

        const dealHit = this.add.rectangle(656, y, 168, 52, 0x000000, 0)
            .setInteractive({ useHandCursor: true })
            .setDepth(18);

        dealHit.on('pointerover', () => this.drawDealButton(true));
        dealHit.on('pointerout', () => this.drawDealButton(false));
        dealHit.on('pointerdown', () =>
        {
            this.claimControl();
            if (this.gameOver)
            {
                this.resetMatch(false);
            }
            else
            {
                this.dealHand();
            }
        });
    }

    drawDealButton (hover)
    {
        const g = this.dealBtnBg;
        g.clear();
        const top = hover ? 0xffe48a : 0xf4c54f;
        const bot = hover ? 0xd99b1e : 0xb87a12;
        g.fillLinearGradient(572, 432, 572, 484, [ top, bot ]);
        g.fillRoundedRect(572, 432, 168, 52, 14);
        g.lineStyle(2, 0xfff6cf, 0.9);
        g.strokeRoundedRect(572, 432, 168, 52, 14);
    }

    buildHud ()
    {
        this.add.text(400, 26, 'HIGH CARD SLICE', {
            fontFamily: 'Georgia, serif',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#f8dc88',
            stroke: '#1c0c04',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.bankrollText = this.add.text(28, 18, '', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#7ef7c7'
        }).setDepth(20);

        this.betHudText = this.add.text(28, 39, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#d8e9dd'
        }).setDepth(20);

        this.statsText = this.add.text(772, 18, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#f8dc88'
        }).setOrigin(1, 0).setDepth(20);

        this.modeBadge = this.add.text(772, 39, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9ee7ff'
        }).setOrigin(1, 0).setDepth(20);

        this.statusBanner = this.add.text(400, 394, 'PLACE YOUR BET AND DRAW A CARD', {
            fontFamily: 'monospace',
            fontSize: '17px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#071b12',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.historyGraphics = this.add.graphics().setDepth(15);
        this.historyLabels = [];

        for (let i = 0; i < 8; i++)
        {
            const lbl = this.add.text(234 + i * 48, 514, '', {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5).setDepth(16);

            this.historyLabels.push(lbl);
        }

        this.add.text(400, 574, 'Click chips or 1-5 to pick bet   •   SPACE / Click DEAL to draw   •   R to restart', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e5d4b3'
        }).setOrigin(0.5).setDepth(20);
    }

    setupInput ()
    {
        const keyMap = [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE' ];

        for (let i = 0; i < keyMap.length; i++)
        {
            this.input.keyboard.addKey(keyMap[i]).on('down', () =>
            {
                this.claimControl();
                if (!this.isDealing && !this.gameOver)
                {
                    this.selectedBetIndex = i;
                    this.refreshChipHighlights();
                    this.refreshHud();
                }
            });
        }

        this.input.keyboard.addKey('LEFT').on('down', () => this.stepBet(-1));
        this.input.keyboard.addKey('RIGHT').on('down', () => this.stepBet(1));
        this.input.keyboard.addKey('A').on('down', () => this.stepBet(-1));
        this.input.keyboard.addKey('D').on('down', () => this.stepBet(1));

        const fireDeal = () =>
        {
            this.claimControl();
            if (this.gameOver)
            {
                this.resetMatch(false);
            }
            else
            {
                this.dealHand();
            }
        };

        this.input.keyboard.addKey('SPACE').on('down', fireDeal);
        this.input.keyboard.addKey('ENTER').on('down', fireDeal);

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.resetMatch(false);
        });
    }

    stepBet (delta)
    {
        this.claimControl();
        if (this.isDealing || this.gameOver)
        {
            return;
        }
        this.selectedBetIndex = Phaser.Math.Wrap(this.selectedBetIndex + delta, 0, this.betOptions.length);
        this.refreshChipHighlights();
        this.refreshHud();
    }

    claimControl ()
    {
        if (this.demoMode)
        {
            this.demoMode = false;
            this.resetMatch(false);
        }
    }

    getCurrentBet ()
    {
        const opt = this.betOptions[this.selectedBetIndex];

        if (opt === 'ALL')
        {
            return this.bankroll;
        }

        return Math.min(opt, this.bankroll);
    }

    refreshChipHighlights ()
    {
        for (let i = 0; i < this.chipButtons.length; i++)
        {
            const btn = this.chipButtons[i];
            btn.ring.clear();

            if (i === this.selectedBetIndex)
            {
                btn.ring.lineStyle(4, 0xffe478, 1);
                btn.ring.strokeCircle(btn.cx, btn.y, 33);
            }
        }
    }

    refreshHud ()
    {
        this.bankrollText.setText('PURSE: $' + this.bankroll);
        this.betHudText.setText('CURRENT BET: $' + this.getCurrentBet());
        this.statsText.setText('BEST: $' + this.bestBankroll + '  STREAK: ' + this.streak);
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (CLICK/SPACE TO PLAY)' : 'LIVE TABLE');
        this.dealBtnText.setText(this.gameOver ? 'REBUY $500' : 'DEAL HAND');

        this.historyGraphics.clear();

        for (let i = 0; i < 8; i++)
        {
            const entry = this.history[i];
            const bx = 234 + i * 48;

            if (entry)
            {
                const fill = entry === 'W' ? 0x15803d : (entry === 'L' ? 0xb91c1c : 0x64748b);
                this.historyGraphics.fillStyle(fill, 0.92);
                this.historyGraphics.fillRoundedRect(bx - 18, 502, 36, 24, 6);
                this.historyGraphics.lineStyle(1, 0xffffff, 0.4);
                this.historyGraphics.strokeRoundedRect(bx - 18, 502, 36, 24, 6);
                this.historyLabels[i].setText(entry);
            }
            else
            {
                this.historyGraphics.fillStyle(0x0b2a1c, 0.55);
                this.historyGraphics.fillRoundedRect(bx - 18, 502, 36, 24, 6);
                this.historyLabels[i].setText('·');
            }
        }
    }

    drawUniquePair ()
    {
        //  Faithful to line 320 of the original listing: never deal identical card + suit
        const pSuit = Phaser.Math.Between(0, 3);
        const pRank = Phaser.Math.Between(0, 12);
        let dSuit = Phaser.Math.Between(0, 3);
        let dRank = Phaser.Math.Between(0, 12);

        while (dSuit === pSuit && dRank === pRank)
        {
            dSuit = Phaser.Math.Between(0, 3);
            dRank = Phaser.Math.Between(0, 12);
        }

        return {
            player: {
                suit: this.suits[pSuit],
                rank: this.ranks[pRank],
                value: pRank + 2,
                frame: this.suits[pSuit] + this.ranks[pRank]
            },
            dealer: {
                suit: this.suits[dSuit],
                rank: this.ranks[dRank],
                value: dRank + 2,
                frame: this.suits[dSuit] + this.ranks[dRank]
            }
        };
    }

    formatCardName (card)
    {
        return card.rank.toUpperCase() + ' OF ' + card.suit.toUpperCase();
    }

    dealHand ()
    {
        if (this.isDealing || this.gameOver || this.bankroll <= 0)
        {
            return;
        }

        const bet = this.getCurrentBet();
        if (bet <= 0)
        {
            return;
        }

        this.isDealing = true;
        this.rounds++;

        const pair = this.drawUniquePair();
        this.statusBanner.setText('DEALING $' + bet + ' WAGER...').setColor('#f8dc88');
        this.playerCardLabel.setText('DRAWING...');
        this.dealerCardLabel.setText('DRAWING...');

        //  Flip player card then dealer card with crisp scaleX transitions
        this.playerCardSprite.setFrame('back').setPosition(400, 146).setScale(0.36);
        this.dealerCardSprite.setFrame('back').setPosition(400, 146).setScale(0.36);

        this.tweens.add({
            targets: this.playerCardSprite,
            x: 252,
            y: 232,
            scaleX: 0.92,
            scaleY: 0.92,
            duration: 240,
            ease: 'Cubic.Out',
            onComplete: () =>
            {
                this.flipCard(this.playerCardSprite, pair.player.frame, () =>
                {
                    this.playerCardLabel.setText(this.formatCardName(pair.player));
                });
            }
        });

        this.tweens.add({
            targets: this.dealerCardSprite,
            x: 548,
            y: 232,
            scaleX: 0.92,
            scaleY: 0.92,
            delay: 160,
            duration: 240,
            ease: 'Cubic.Out',
            onComplete: () =>
            {
                this.flipCard(this.dealerCardSprite, pair.dealer.frame, () =>
                {
                    this.dealerCardLabel.setText(this.formatCardName(pair.dealer));
                    this.resolveHand(pair, bet);
                });
            }
        });
    }

    flipCard (sprite, targetFrame, onDone)
    {
        this.tweens.add({
            targets: sprite,
            scaleX: 0.02,
            duration: 110,
            ease: 'Sine.In',
            onComplete: () =>
            {
                sprite.setFrame(targetFrame);
                this.tweens.add({
                    targets: sprite,
                    scaleX: 0.92,
                    duration: 120,
                    ease: 'Sine.Out',
                    onComplete: onDone
                });
            }
        });
    }

    resolveHand (pair, bet)
    {
        if (pair.player.value > pair.dealer.value)
        {
            this.bankroll += bet;
            this.bestBankroll = Math.max(this.bestBankroll, this.bankroll);
            this.streak++;
            this.pushHistory('W');
            this.statusBanner.setText('HIGH CARD! YOU WIN +$' + bet + '!').setColor('#6effb8');
            this.particles.explode(26, 252, 232);
            this.tweens.add({
                targets: this.playerCardSprite,
                y: 218,
                duration: 140,
                yoyo: true,
                ease: 'Quad.Out'
            });
        }
        else if (pair.dealer.value > pair.player.value)
        {
            this.bankroll = Math.max(0, this.bankroll - bet);
            this.streak = 0;
            this.pushHistory('L');
            this.statusBanner.setText('DEALER TAKES IT  -$' + bet).setColor('#ff8378');
            this.tweens.add({
                targets: this.dealerCardSprite,
                y: 218,
                duration: 140,
                yoyo: true,
                ease: 'Quad.Out'
            });
        }
        else
        {
            this.pushHistory('T');
            this.statusBanner.setText('DEAD TIE! WAGER PUSHED').setColor('#a5d8ff');
        }

        if (this.bankroll <= 0)
        {
            if (this.demoMode)
            {
                this.bankroll = 500;
            }
            else
            {
                this.gameOver = true;
                this.statusBanner.setText('OUT OF CASH! PRESS R OR CLICK REBUY').setColor('#ff7b6b');
            }
        }

        this.isDealing = false;
        this.refreshHud();
    }

    pushHistory (tag)
    {
        this.history.unshift(tag);
        if (this.history.length > 8)
        {
            this.history.pop();
        }
    }

    resetMatch (asDemo)
    {
        this.tweens.killAll();
        this.bankroll = 500;
        this.streak = 0;
        this.rounds = 0;
        this.history = [];
        this.isDealing = false;
        this.gameOver = false;
        this.demoMode = asDemo;
        this.selectedBetIndex = 2;

        this.playerCardSprite.setFrame('back').setPosition(252, 232).setScale(0.92);
        this.dealerCardSprite.setFrame('back').setPosition(548, 232).setScale(0.92);
        this.playerCardLabel.setText('READY TO DRAW');
        this.dealerCardLabel.setText('HOUSE DECK');
        this.statusBanner.setText('PICK YOUR BET AND DEAL!').setColor('#ffffff');

        this.refreshChipHighlights();
        this.refreshHud();
    }

    update (time, delta)
    {
        if (this.demoMode && !this.isDealing)
        {
            this.demoTimer -= delta;
            if (this.demoTimer <= 0)
            {
                this.selectedBetIndex = Phaser.Math.Between(1, 3);
                this.refreshChipHighlights();
                this.dealHand();
                this.demoTimer = 2100;
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b2b1d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
