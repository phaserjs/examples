//  Poker Solitaire
//  Inspired by "Poker Solitaire" by Allen R. Breon,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 3, pp. 84-102.
//  Reimagined in Phaser 4 with 5x5 card tableau, live 10-hand scoring, and 1P / 2P Same-Deck modes.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.suits = [ 'clubs', 'diamonds', 'hearts', 'spades' ];
        this.ranks = [ '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King', 'Ace' ];
        this.gridStartX = 76;
        this.gridStartY = 104;
        this.cellW = 74;
        this.cellH = 88;
    }

    preload ()
    {
        this.load.image('felt', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.twoPlayerSameDeck = false;
        this.currentPlayer = 0;
        this.playerScores = [ 0, 0 ];
        this.bestScore = 0;
        this.demoMode = true;
        this.demoTimer = 550;
        this.cursor = { r: 0, c: 0 };

        this.add.image(400, 300, 'felt').setDisplaySize(800, 600).setTint(0x88b896);

        this.bgGraphics = this.add.graphics().setDepth(1);
        this.slotGraphics = this.add.graphics().setDepth(3);
        this.cardSprites = [];

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: { min: 350, max: 750 },
            speed: { min: 55, max: 190 },
            scale: { start: 0.4, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(30);

        this.drawLayout();
        this.buildHudAndSlots();
        this.setupInput();
        this.startNewMatch();
    }

    drawLayout ()
    {
        const g = this.bgGraphics;

        g.fillRadialGradient(300, 300, 60, 480, [ { color: 0x165b3a, alpha: 0.45 }, { color: 0x072115, alpha: 0.85 } ]);
        g.fillRect(0, 0, 800, 600);

        //  Top bar and bottom bar
        g.fillStyle(0x061b12, 0.9);
        g.fillRect(0, 0, 800, 54);
        g.fillRect(0, 560, 800, 40);
        g.lineStyle(2, 0xd8a948, 0.75);
        g.lineBetween(0, 54, 800, 54);
        g.lineBetween(0, 560, 800, 560);

        //  Right side dealer & payout panel
        g.fillLinearGradient(518, 66, 518, 548, [ { color: 0x0e3422, alpha: 0.94 }, { color: 0x061a11, alpha: 0.96 } ]);
        g.fillRoundedRect(518, 66, 264, 482, 14);
        g.lineStyle(2, 0xd8a948, 0.75);
        g.strokeRoundedRect(518, 66, 264, 482, 14);
    }

    buildHudAndSlots ()
    {
        this.add.text(28, 16, 'POKER SOLITAIRE', {
            fontFamily: 'Georgia, serif',
            fontSize: '23px',
            fontStyle: 'bold',
            color: '#f8dc88'
        }).setDepth(20);

        this.modeBtn = this.add.text(468, 16, 'MODE: 1P SOLO [M]', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#7ef7c7',
            backgroundColor: '#134e32cc',
            padding: { x: 8, y: 4 }
        }).setOrigin(0.5, 0).setInteractive({ useHandCursor: true }).setDepth(20);

        this.modeBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.twoPlayerSameDeck = !this.twoPlayerSameDeck;
            this.startNewMatch();
        });

        this.demoBadge = this.add.text(776, 20, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9ee7ff'
        }).setOrigin(1, 0).setDepth(20);

        //  Interactive 5x5 grid hit zones + row/column score badges
        this.rowScoreTexts = [];
        this.colScoreTexts = [];
        this.slotHits = [];

        for (let r = 0; r < 5; r++)
        {
            const rowHits = [];
            for (let c = 0; c < 5; c++)
            {
                const cx = this.gridStartX + c * this.cellW;
                const cy = this.gridStartY + r * this.cellH;
                const hit = this.add.rectangle(cx, cy, 64, 82, 0x000000, 0)
                    .setInteractive({ useHandCursor: true })
                    .setDepth(15);

                hit.on('pointerover', () =>
                {
                    if (!this.demoMode)
                    {
                        this.cursor.r = r;
                        this.cursor.c = c;
                        this.drawSlots();
                    }
                });

                hit.on('pointerdown', () =>
                {
                    if (this.demoMode)
                    {
                        this.demoMode = false;
                        this.startNewMatch();
                        return;
                    }
                    this.cursor.r = r;
                    this.cursor.c = c;
                    this.placeCurrentCard(r, c);
                });

                rowHits.push(hit);
            }
            this.slotHits.push(rowHits);

            const ry = this.gridStartY + r * this.cellH;
            this.rowScoreTexts.push(this.add.text(468, ry, '0', {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#fde68a',
                align: 'center'
            }).setOrigin(0.5).setDepth(15));
        }

        for (let c = 0; c < 5; c++)
        {
            const cx = this.gridStartX + c * this.cellW;
            this.colScoreTexts.push(this.add.text(cx, 535, '0', {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#fde68a',
                align: 'center'
            }).setOrigin(0.5).setDepth(15));
        }

        //  Right side panel content
        this.playerHeader = this.add.text(650, 82, 'PLAYER 1', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#7ef7c7'
        }).setOrigin(0.5, 0).setDepth(20);

        this.deckCounterText = this.add.text(650, 104, 'CARD 1 / 25', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5, 0).setDepth(20);

        this.nextCardSprite = this.add.image(650, 194, 'cards', 'back').setScale(0.72).setDepth(20);

        this.scoreText = this.add.text(650, 276, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#f8dc88'
        }).setOrigin(0.5, 0).setDepth(20);

        this.bestText = this.add.text(650, 304, 'BEST: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#a7f3d0'
        }).setOrigin(0.5, 0).setDepth(20);

        //  Exact original Allen Breon payout chart (p. 85)
        const payoutLines = [
            'HAND SCORING (10 HANDS)',
            'Royal Flush        100',
            'Straight Flush      75',
            'Four of a Kind      50',
            'Full House          25',
            'Flush               20',
            'Straight            15',
            'Three of a Kind     10',
            'Two Pair             5',
            'One Pair             2'
        ];

        this.add.text(650, 336, payoutLines.join('\n'), {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#d8e9dd',
            lineSpacing: 4
        }).setOrigin(0.5, 0).setDepth(20);

        this.bannerText = this.add.text(260, 290, '', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#051910ee',
            padding: { x: 16, y: 12 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 580, 'Click any empty slot (or Arrows + SPACE) to place card  •  25th card auto-places  •  M 1P/2P  •  R deal new', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#e5d4b3'
        }).setOrigin(0.5).setDepth(20);
    }

    setupInput ()
    {
        const moveCursor = (dc, dr) =>
        {
            if (this.demoMode)
            {
                this.demoMode = false;
                this.startNewMatch();
                return;
            }
            this.cursor.c = Phaser.Math.Wrap(this.cursor.c + dc, 0, 5);
            this.cursor.r = Phaser.Math.Wrap(this.cursor.r + dr, 0, 5);
            this.drawSlots();
        };

        this.input.keyboard.addKey('LEFT').on('down', () => moveCursor(-1, 0));
        this.input.keyboard.addKey('RIGHT').on('down', () => moveCursor(1, 0));
        this.input.keyboard.addKey('UP').on('down', () => moveCursor(0, -1));
        this.input.keyboard.addKey('DOWN').on('down', () => moveCursor(0, 1));
        this.input.keyboard.addKey('A').on('down', () => moveCursor(-1, 0));
        this.input.keyboard.addKey('D').on('down', () => moveCursor(1, 0));
        this.input.keyboard.addKey('W').on('down', () => moveCursor(0, -1));
        this.input.keyboard.addKey('S').on('down', () => moveCursor(0, 1));

        const confirm = () =>
        {
            if (this.demoMode)
            {
                this.demoMode = false;
                this.startNewMatch();
                return;
            }
            if (this.roundComplete)
            {
                this.advanceAfterRound();
            }
            else
            {
                this.placeCurrentCard(this.cursor.r, this.cursor.c);
            }
        };

        this.input.keyboard.addKey('SPACE').on('down', confirm);
        this.input.keyboard.addKey('ENTER').on('down', confirm);

        this.input.keyboard.addKey('M').on('down', () =>
        {
            this.demoMode = false;
            this.twoPlayerSameDeck = !this.twoPlayerSameDeck;
            this.startNewMatch();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.startNewMatch();
        });
    }

    createShuffledDeck ()
    {
        const deck = [];
        for (let s = 0; s < 4; s++)
        {
            for (let r = 0; r < 13; r++)
            {
                deck.push({
                    suit: s,
                    rank: r + 2,
                    frame: this.suits[s] + this.ranks[r]
                });
            }
        }
        return Phaser.Utils.Array.Shuffle(deck).slice(0, 25);
    }

    startNewMatch ()
    {
        this.sharedDeck = this.createShuffledDeck();
        this.currentPlayer = 0;
        this.playerScores = [ 0, 0 ];
        this.startBoardForPlayer();
    }

    startBoardForPlayer ()
    {
        //  Clear old card sprites
        for (let i = 0; i < this.cardSprites.length; i++)
        {
            this.cardSprites[i].destroy();
        }
        this.cardSprites = [];

        this.board = [];
        for (let r = 0; r < 5; r++)
        {
            this.board.push(new Array(5).fill(null));
        }

        this.deck = this.sharedDeck.slice();
        this.dealIndex = 0;
        this.roundComplete = false;
        this.cursor = { r: 0, c: 0 };
        this.bannerText.setVisible(false);

        this.drawSlots();
        this.updateScoresAndHud();
    }

    drawSlots ()
    {
        const g = this.slotGraphics;
        g.clear();

        for (let r = 0; r < 5; r++)
        {
            for (let c = 0; c < 5; c++)
            {
                const cx = this.gridStartX + c * this.cellW;
                const cy = this.gridStartY + r * this.cellH;
                const selected = !this.roundComplete && this.cursor.r === r && this.cursor.c === c;

                g.fillStyle(0x062316, 0.72);
                g.fillRoundedRect(cx - 32, cy - 41, 64, 82, 7);

                if (selected)
                {
                    g.lineStyle(3, 0xfef08a, 1);
                    g.strokeRoundedRect(cx - 33, cy - 42, 66, 84, 7);
                }
                else
                {
                    g.lineStyle(1.2, 0x4ade80, 0.35);
                    g.strokeRoundedRect(cx - 32, cy - 41, 64, 82, 7);
                }
            }
        }
    }

    evaluateHand (cards)
    {
        const present = cards.filter(c => c !== null);
        if (present.length < 2)
        {
            return { points: 0, tag: '' };
        }

        const counts = {};
        const ranks = [];
        for (let i = 0; i < present.length; i++)
        {
            const r = present[i].rank;
            counts[r] = (counts[r] || 0) + 1;
            ranks.push(r);
        }

        const freq = Object.values(counts).sort((a, b) => b - a);

        if (present.length === 5)
        {
            const allSameSuit = present.every(c => c.suit === present[0].suit);
            ranks.sort((a, b) => a - b);

            let isStraight = true;
            for (let i = 1; i < 5; i++)
            {
                if (ranks[i] !== ranks[i - 1] + 1)
                {
                    isStraight = false;
                    break;
                }
            }

            //  Ace-low straight A-2-3-4-5
            const isWheel = ranks[0] === 2 && ranks[1] === 3 && ranks[2] === 4 && ranks[3] === 5 && ranks[4] === 14;
            if (isWheel)
            {
                isStraight = true;
            }

            const isRoyal = allSameSuit && ranks[0] === 10 && ranks[4] === 14 && isStraight;

            if (isRoyal)
            {
                return { points: 100, tag: 'RF' };
            }
            if (allSameSuit && isStraight)
            {
                return { points: 75, tag: 'SF' };
            }
            if (freq[0] === 4)
            {
                return { points: 50, tag: '4K' };
            }
            if (freq[0] === 3 && freq[1] === 2)
            {
                return { points: 25, tag: 'FH' };
            }
            if (allSameSuit)
            {
                return { points: 20, tag: 'FL' };
            }
            if (isStraight)
            {
                return { points: 15, tag: 'ST' };
            }
        }

        if (freq[0] === 4)
        {
            return { points: 50, tag: '4K' };
        }
        if (freq[0] === 3 && freq[1] === 2)
        {
            return { points: 25, tag: 'FH' };
        }
        if (freq[0] === 3)
        {
            return { points: 10, tag: '3K' };
        }
        if (freq[0] === 2 && freq[1] === 2)
        {
            return { points: 5, tag: '2P' };
        }
        if (freq[0] === 2)
        {
            return { points: 2, tag: '1P' };
        }

        return { points: 0, tag: '' };
    }

    placeCurrentCard (r, c)
    {
        if (this.roundComplete || this.dealIndex >= 25 || this.board[r][c] !== null)
        {
            return false;
        }

        const card = this.deck[this.dealIndex];
        this.board[r][c] = card;
        this.dealIndex++;

        const tx = this.gridStartX + c * this.cellW;
        const ty = this.gridStartY + r * this.cellH;
        const sprite = this.add.image(650, 194, 'cards', card.frame).setScale(0.44).setDepth(10);
        this.cardSprites.push(sprite);

        this.tweens.add({
            targets: sprite,
            x: tx,
            y: ty,
            duration: 180,
            ease: 'Cubic.Out'
        });

        //  Faithful to p. 85: auto-place the 25th card into the single remaining empty cell!
        if (this.dealIndex === 24)
        {
            for (let rr = 0; rr < 5; rr++)
            {
                for (let cc = 0; cc < 5; cc++)
                {
                    if (this.board[rr][cc] === null)
                    {
                        this.time.delayedCall(200, () => this.placeCurrentCard(rr, cc));
                        break;
                    }
                }
            }
        }

        //  Move cursor to next free cell automatically
        if (this.dealIndex < 25)
        {
            outer:
            for (let rr = 0; rr < 5; rr++)
            {
                for (let cc = 0; cc < 5; cc++)
                {
                    if (this.board[rr][cc] === null)
                    {
                        this.cursor.r = rr;
                        this.cursor.c = cc;
                        break outer;
                    }
                }
            }
        }
        else
        {
            this.finishBoard();
        }

        this.drawSlots();
        this.updateScoresAndHud();
        return true;
    }

    finishBoard ()
    {
        this.roundComplete = true;
        const total = this.computeTotalScore();
        this.playerScores[this.currentPlayer] = total;

        if (total > this.bestScore)
        {
            this.bestScore = total;
        }

        this.particles.explode(30, 224, 280);

        if (this.demoMode)
        {
            this.bannerText.setText('DEMO BOARD SCORED: ' + total + ' PTS').setVisible(true);
            this.time.delayedCall(2200, () =>
            {
                if (this.demoMode)
                {
                    this.startNewMatch();
                }
            });
            return;
        }

        if (this.twoPlayerSameDeck && this.currentPlayer === 0)
        {
            this.bannerText.setText('PLAYER 1 SCORED ' + total + ' PTS!\nPASS TO PLAYER 2 (SAME DECK)\nPRESS SPACE OR CLICK TO START').setVisible(true);
        }
        else if (this.twoPlayerSameDeck && this.currentPlayer === 1)
        {
            const p1 = this.playerScores[0];
            const p2 = this.playerScores[1];
            const win = p1 > p2 ? 'PLAYER 1 WINS!' : (p2 > p1 ? 'PLAYER 2 WINS!' : 'TIE MATCH!');
            this.bannerText.setText('P1: ' + p1 + '  vs  P2: ' + p2 + '\n' + win + '\nPRESS SPACE OR R FOR NEW DECK').setVisible(true);
        }
        else
        {
            this.bannerText.setText('FINAL SCORE: ' + total + ' PTS!\nPRESS SPACE OR R FOR NEW DECK').setVisible(true);
        }
    }

    advanceAfterRound ()
    {
        if (this.twoPlayerSameDeck && this.currentPlayer === 0)
        {
            this.currentPlayer = 1;
            this.startBoardForPlayer();
        }
        else
        {
            this.startNewMatch();
        }
    }

    computeTotalScore ()
    {
        let total = 0;

        for (let r = 0; r < 5; r++)
        {
            const res = this.evaluateHand(this.board[r]);
            total += res.points;
        }

        for (let c = 0; c < 5; c++)
        {
            const col = [
                this.board[0][c],
                this.board[1][c],
                this.board[2][c],
                this.board[3][c],
                this.board[4][c]
            ];
            const res = this.evaluateHand(col);
            total += res.points;
        }

        return total;
    }

    updateScoresAndHud ()
    {
        let total = 0;

        for (let r = 0; r < 5; r++)
        {
            const res = this.evaluateHand(this.board[r]);
            total += res.points;
            this.rowScoreTexts[r].setText(res.points > 0 ? (res.tag + '\n+' + res.points) : '0')
                .setColor(res.points >= 15 ? '#6effb8' : (res.points > 0 ? '#fde68a' : '#94a3b8'));
        }

        for (let c = 0; c < 5; c++)
        {
            const col = [
                this.board[0][c],
                this.board[1][c],
                this.board[2][c],
                this.board[3][c],
                this.board[4][c]
            ];
            const res = this.evaluateHand(col);
            total += res.points;
            this.colScoreTexts[c].setText(res.points > 0 ? (res.tag + ' +' + res.points) : '0')
                .setColor(res.points >= 15 ? '#6effb8' : (res.points > 0 ? '#fde68a' : '#94a3b8'));
        }

        this.scoreText.setText('SCORE: ' + total);
        this.bestText.setText('BEST: ' + Math.max(this.bestScore, total));
        this.playerHeader.setText(this.twoPlayerSameDeck ? 'PLAYER ' + (this.currentPlayer + 1) + ' (SAME DECK)' : 'SOLO TABLEAU');
        this.modeBtn.setText('MODE: ' + (this.twoPlayerSameDeck ? '2P SAME DECK [M]' : '1P SOLO [M]'));
        this.demoBadge.setText(this.demoMode ? 'AUTO DEMO (CLICK TO PLAY)' : 'LIVE HAND');

        if (this.dealIndex < 25)
        {
            this.deckCounterText.setText('CARD ' + (this.dealIndex + 1) + ' / 25');
            this.nextCardSprite.setFrame(this.deck[this.dealIndex].frame).setAlpha(1);
        }
        else
        {
            this.deckCounterText.setText('ALL 25 DEALT');
            this.nextCardSprite.setFrame('back').setAlpha(0.5);
        }
    }

    pickSmartDemoCell ()
    {
        const card = this.deck[this.dealIndex];
        let bestCell = null;
        let bestVal = -1e9;

        for (let r = 0; r < 5; r++)
        {
            for (let c = 0; c < 5; c++)
            {
                if (this.board[r][c] !== null)
                {
                    continue;
                }

                //  Evaluate gain in row + col plus suit/rank synergy
                const beforeRow = this.evaluateHand(this.board[r]).points;
                const colArr = [ this.board[0][c], this.board[1][c], this.board[2][c], this.board[3][c], this.board[4][c] ];
                const beforeCol = this.evaluateHand(colArr).points;

                this.board[r][c] = card;
                const afterRow = this.evaluateHand(this.board[r]).points;
                colArr[r] = card;
                const afterCol = this.evaluateHand(colArr).points;
                this.board[r][c] = null;

                let synergy = 0;
                for (let k = 0; k < 5; k++)
                {
                    if (this.board[r][k] && this.board[r][k].suit === card.suit)
                    {
                        synergy += 1.5;
                    }
                    if (this.board[k][c] && this.board[k][c].rank === card.rank)
                    {
                        synergy += 2.2;
                    }
                }

                const val = (afterRow - beforeRow) * 2.5 + (afterCol - beforeCol) * 2.5 + synergy + Phaser.Math.FloatBetween(0, 0.8);
                if (val > bestVal)
                {
                    bestVal = val;
                    bestCell = { r, c };
                }
            }
        }

        return bestCell;
    }

    update (time, delta)
    {
        if (this.demoMode && !this.roundComplete && this.dealIndex < 24)
        {
            this.demoTimer -= delta;
            if (this.demoTimer <= 0)
            {
                this.demoTimer = 260;
                const cell = this.pickSmartDemoCell();
                if (cell)
                {
                    this.cursor = cell;
                    this.placeCurrentCard(cell.r, cell.c);
                }
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#072115',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
