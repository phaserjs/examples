import { createShuffledDeck } from './Deck.js';
import Pile from './Pile.js';

//  MainGame wires together the Klondike piles (Stock, Waste, 4 Foundations,
//  7 Tableaus), smooth multi-card stack drag-and-drop, double-click auto-send,
//  HUD buttons (New Deal + Auto Finish), and the classic winning cascade.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.stock;
        this.waste;
        this.foundations = [];
        this.tableaus = [];
        this.allCards = [];

        this.dragStack = [];
        this.dragOriginPile = null;
        this.dragOffsets = [];
        this.justAutoMoved = null;

        this.scoreText;
        this.movesText;
        this.autoFinishBtn;

        this.score = 0;
        this.moves = 0;
        this.isAutoFinishing = false;
        this.hasWon = false;
    }

    create ()
    {
        this.score = 0;
        this.moves = 0;
        this.isAutoFinishing = false;
        this.hasWon = false;
        this.foundations = [];
        this.tableaus = [];
        this.allCards = [];

        //  Green baize casino table backdrop + crisp top HUD bar
        this.add.image(480, 340, 'felt').setDisplaySize(960, 680).setDepth(0);
        this.add.rectangle(480, 24, 960, 48, 0x0a2e18, 0.72).setDepth(20);

        this.createHUD();
        this.createPiles();
        this.setupDragHandlers();
        this.dealNewGame();
    }

    createHUD ()
    {
        this.scoreText = this.add.bitmapText(20, 14, 'arcade', 'SCORE 0', 16).setDepth(21);
        this.movesText = this.add.bitmapText(240, 14, 'arcade', 'MOVES 0', 16)
            .setTint(0xb7e4c7)
            .setDepth(21);

        //  Auto-Finish shortcut button appears once every tableau card is revealed
        this.autoFinishBtn = this.add.bitmapText(670, 14, 'arcade', 'AUTO FINISH', 14)
            .setOrigin(0.5, 0)
            .setTint(0x66ff99)
            .setDepth(21)
            .setInteractive({ useHandCursor: true })
            .setVisible(false);

        this.autoFinishBtn.on('pointerdown', () => this.startAutoFinish());

        const newDealBtn = this.add.bitmapText(940, 14, 'arcade', 'NEW DEAL', 14)
            .setOrigin(1, 0)
            .setTint(0xffdd66)
            .setDepth(21)
            .setInteractive({ useHandCursor: true });

        newDealBtn.on('pointerdown', () => this.scene.restart());
    }

    createPiles ()
    {
        const startX = 102;
        const colGap = 126;
        const topRowY = 132;
        const tableauY = 296;

        //  Stock pile (top-left) and Waste pile (next to Stock)
        this.stock = new Pile(this, 'stock', startX, topRowY, 'O');
        this.waste = new Pile(this, 'waste', startX + colGap, topRowY);

        //  Clicking an empty Stock slot recycles the Waste pile back into Stock
        this.stock.slotBox.setInteractive({ useHandCursor: true });
        this.stock.slotBox.on('pointerdown', () => this.onClickStock());

        //  Four Suit Foundation slots across columns 3..6
        for (let i = 0; i < 4; i++)
        {
            const f = new Pile(this, 'foundation', startX + ((i + 3) * colGap), topRowY, 'A');
            this.foundations.push(f);
        }

        //  Seven Klondike Tableau columns across the lower table
        for (let i = 0; i < 7; i++)
        {
            const t = new Pile(this, 'tableau', startX + (i * colGap), tableauY, 'K');
            this.tableaus.push(t);
        }
    }

    dealNewGame ()
    {
        this.allCards = createShuffledDeck(this, this.stock.x, this.stock.y);

        //  Attach click handlers for stock draw and double-click auto-send to foundation
        for (const card of this.allCards)
        {
            card.on('pointerdown', () => this.onCardPointerDown(card));
        }

        //  Deal the 7 tableau columns (1 card in col 0 up to 7 cards in col 6, top card face-up)
        let cursor = 0;

        for (let col = 0; col < 7; col++)
        {
            for (let row = 0; row <= col; row++)
            {
                const card = this.allCards[cursor++];
                this.tableaus[col].pushCard(card);
                card.setFaceUp(row === col, false);
            }

            this.tableaus[col].layout(false);
        }

        //  Remaining 24 cards go face-down into the Stock pile
        while (cursor < this.allCards.length)
        {
            const card = this.allCards[cursor++];
            this.stock.pushCard(card);
        }

        this.stock.layout(false);
    }

    onCardPointerDown (card)
    {
        if (this.isAutoFinishing || this.hasWon)
        {
            return;
        }

        //  Clicking any card in Stock draws 1 card to Waste
        if (card.pile === this.stock)
        {
            this.onClickStock();
            return;
        }

        //  Double-click any exposed top card to send it straight to a legal Foundation
        if (card.faceUp && card.pile && card.pile.topCard === card)
        {
            const now = this.time.now;

            if ((now - card.lastClickTime) < 340)
            {
                card.lastClickTime = 0;

                if (this.tryAutoMoveToFoundation(card))
                {
                    this.justAutoMoved = card;
                }

                return;
            }

            card.lastClickTime = now;
        }
    }

    onClickStock ()
    {
        if (this.isAutoFinishing || this.hasWon)
        {
            return;
        }

        if (this.stock.cards.length > 0)
        {
            const card = this.stock.cards.pop();
            card.pile = null;
            this.waste.pushCard(card);
            card.setFaceUp(true, true);
            this.stock.layout(false);
            this.waste.layout(true);
            this.incrementMoves();
        }
        else if (this.waste.cards.length > 0)
        {
            //  Recycle Waste back into Stock preserving order
            while (this.waste.cards.length > 0)
            {
                const card = this.waste.cards.pop();
                card.pile = null;
                card.setFaceUp(false, false);
                this.stock.pushCard(card);
            }

            this.stock.layout(true);
            this.incrementMoves();
        }
    }

    setupDragHandlers ()
    {
        this.input.on('pointerup', () =>
        {
            this.justAutoMoved = null;
        });

        this.input.on('dragstart', (pointer, card) =>
        {
            if (this.isAutoFinishing || this.hasWon || !card.pile || card === this.justAutoMoved)
            {
                return;
            }

            this.dragOriginPile = card.pile;
            this.dragStack = card.pile.popFrom(card);
            this.dragOffsets = this.dragStack.map((c) => ({ dx: c.x - pointer.x, dy: c.y - pointer.y }));

            //  Cancel any in-flight layout tween and lift the entire stack above all piles
            this.dragStack.forEach((c, i) =>
            {
                this.tweens.killTweensOf(c);
                c.setDepth(500 + i);
            });
        });

        this.input.on('drag', (pointer) =>
        {
            if (this.dragStack.length === 0)
            {
                return;
            }

            this.dragStack.forEach((c, i) =>
            {
                c.setPosition(pointer.x + this.dragOffsets[i].dx, pointer.y + this.dragOffsets[i].dy);
            });
        });

        this.input.on('dragend', () =>
        {
            if (this.dragStack.length === 0)
            {
                return;
            }

            const lead = this.dragStack[0];
            const target = this.findDropTarget(lead, this.dragStack);

            if (target && target !== this.dragOriginPile)
            {
                this.completeMove(this.dragOriginPile, target, this.dragStack);
            }
            else
            {
                //  Invalid drop: return the stack smoothly to its source pile
                this.dragOriginPile.pushStack(this.dragStack);
                this.dragOriginPile.layout(true);
            }

            this.dragStack = [];
            this.dragOriginPile = null;
            this.dragOffsets = [];
        });
    }

    findDropTarget (leadCard, stack)
    {
        const candidates = [ ...this.foundations, ...this.tableaus ];
        let bestPile = null;
        let bestDist = Infinity;

        for (const pile of candidates)
        {
            if (pile === this.dragOriginPile || !pile.canAccept(stack))
            {
                continue;
            }

            const bounds = pile.getHitBounds();

            if (bounds.contains(leadCard.x, leadCard.y))
            {
                const d = Phaser.Math.Distance.Between(leadCard.x, leadCard.y, pile.x, pile.y);

                if (d < bestDist)
                {
                    bestDist = d;
                    bestPile = pile;
                }
            }
        }

        return bestPile;
    }

    tryAutoMoveToFoundation (card)
    {
        for (const foundation of this.foundations)
        {
            if (foundation.canAccept([ card ]))
            {
                const origin = card.pile;
                const stack = origin.popFrom(card);
                this.completeMove(origin, foundation, stack);
                return true;
            }
        }

        return false;
    }

    completeMove (origin, target, stack)
    {
        target.pushStack(stack);
        target.layout(true);
        origin.layout(true);

        //  Reveal newly exposed face-down tableau card
        if (origin.type === 'tableau' && origin.topCard && !origin.topCard.faceUp)
        {
            origin.topCard.setFaceUp(true, true);
            origin.layout(false);
            this.addScore(5);
        }

        //  Klondike scoring
        if (target.type === 'foundation' && origin.type !== 'foundation')
        {
            this.addScore(10);
        }
        else if (origin.type === 'waste' && target.type === 'tableau')
        {
            this.addScore(5);
        }

        this.incrementMoves();
        this.checkAutoFinishReady();
        this.checkWinCondition();
    }

    checkAutoFinishReady ()
    {
        if (this.hasWon || this.isAutoFinishing)
        {
            return;
        }

        const anyHidden = this.tableaus.some((t) => t.cards.some((c) => !c.faceUp));
        const stockEmpty = this.stock.cards.length === 0 && this.waste.cards.length === 0;

        this.autoFinishBtn.setVisible(!anyHidden && stockEmpty);
    }

    startAutoFinish ()
    {
        if (this.isAutoFinishing || this.hasWon)
        {
            return;
        }

        this.isAutoFinishing = true;
        this.autoFinishBtn.setVisible(false);

        this.time.addEvent({
            delay: 95,
            loop: true,
            callback: () =>
            {
                if (this.hasWon)
                {
                    return;
                }

                for (const t of this.tableaus)
                {
                    if (t.topCard && this.tryAutoMoveToFoundation(t.topCard))
                    {
                        return;
                    }
                }
            }
        });
    }

    checkWinCondition ()
    {
        const totalInFoundations = this.foundations.reduce((sum, f) => sum + f.cards.length, 0);

        if (totalInFoundations < 52 || this.hasWon)
        {
            return;
        }

        this.hasWon = true;
        this.autoFinishBtn.setVisible(false);
        this.registry.set('wins', (this.registry.get('wins') || 0) + 1);

        //  Classic celebratory card cascade across the table
        this.allCards.forEach((card, idx) =>
        {
            this.tweens.add({
                targets: card,
                x: Phaser.Math.Between(60, 900),
                y: 760,
                angle: Phaser.Math.Between(-360, 360),
                duration: 1000,
                delay: idx * 24,
                ease: 'Quad.easeIn'
            });
        });

        this.add.rectangle(480, 340, 440, 220, 0x0a2e18, 0.94)
            .setStrokeStyle(3, 0xffdd66)
            .setDepth(600);

        this.add.bitmapText(480, 276, 'arcade', 'YOU WIN!', 36)
            .setOrigin(0.5)
            .setTint(0xffdd66)
            .setDepth(601);

        this.add.bitmapText(
            480,
            364,
            'arcade',
            'SCORE ' + this.score +
            '\nMOVES ' + this.moves +
            '\n\nCLICK FOR NEW DEAL',
            15
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(601);

        this.time.delayedCall(600, () =>
        {
            this.input.once('pointerdown', () => this.scene.restart());
        });
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText('SCORE ' + this.score);
    }

    incrementMoves ()
    {
        this.moves++;
        this.movesText.setText('MOVES ' + this.moves);
    }
}
