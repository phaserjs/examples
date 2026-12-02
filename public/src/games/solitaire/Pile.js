import { CARD_WIDTH, CARD_HEIGHT } from './Card.js';

//  Pile manages one Klondike stack (stock, waste, foundation, or tableau):
//  slot visuals, Klondike legality checks, card fan layout, and z-depth ordering.

export default class Pile
{
    constructor (scene, type, x, y, label = '')
    {
        this.scene = scene;
        this.type = type;
        this.x = x;
        this.y = y;
        this.cards = [];

        //  Felt outline slot visual + interactive drop zone for empty piles
        this.slotBox = scene.add.rectangle(x, y, CARD_WIDTH, CARD_HEIGHT, 0x0a3019, 0.35)
            .setStrokeStyle(2, 0x74c69d, 0.55)
            .setDepth(1);

        if (label)
        {
            scene.add.bitmapText(x, y, 'arcade', label, 20)
                .setOrigin(0.5)
                .setTint(0x74c69d)
                .setAlpha(0.55)
                .setDepth(2);
        }
    }

    get topCard ()
    {
        return this.cards.length > 0 ? this.cards[this.cards.length - 1] : null;
    }

    pushCard (card)
    {
        card.pile = this;
        this.cards.push(card);
    }

    pushStack (stack)
    {
        for (const card of stack)
        {
            this.pushCard(card);
        }
    }

    popFrom (card)
    {
        const idx = this.cards.indexOf(card);

        if (idx === -1)
        {
            return [];
        }

        const removed = this.cards.splice(idx);

        for (const c of removed)
        {
            c.pile = null;
        }

        return removed;
    }

    canAccept (stack)
    {
        if (stack.length === 0)
        {
            return false;
        }

        const bottom = stack[0];

        if (this.type === 'foundation')
        {
            //  Foundations build single cards ascending Ace (1) -> King (13) by matching suit
            if (stack.length !== 1)
            {
                return false;
            }

            if (this.cards.length === 0)
            {
                return bottom.rank === 1;
            }

            const top = this.topCard;
            return bottom.suit === top.suit && bottom.rank === top.rank + 1;
        }

        if (this.type === 'tableau')
        {
            //  Tableau columns build descending in alternating red/black colors; empty slots take Kings
            if (this.cards.length === 0)
            {
                return bottom.rank === 13;
            }

            const top = this.topCard;
            return top.faceUp && bottom.color !== top.color && bottom.rank === top.rank - 1;
        }

        return false;
    }

    getCardPosition (index)
    {
        if (this.type !== 'tableau')
        {
            //  Tiny subtle stack offset on Stock so the deck height feels tactile
            const offset = this.type === 'stock' ? Math.min(index, 6) * -0.5 : 0;
            return { x: this.x + offset, y: this.y + offset };
        }

        //  Compress vertical fan slightly if a column grows very long so cards stay inside the canvas
        const faceDownGap = 14;
        const maxBottomY = 600;
        let faceUpGap = 28;

        const faceDownCount = this.cards.filter((c) => !c.faceUp).length;
        const faceUpCount = Math.max(0, this.cards.length - faceDownCount - 1);

        if (faceUpCount > 0)
        {
            const available = maxBottomY - this.y - (faceDownCount * faceDownGap);
            faceUpGap = Math.min(28, Math.max(17, Math.floor(available / faceUpCount)));
        }

        let cy = this.y;

        for (let i = 0; i < index; i++)
        {
            cy += this.cards[i].faceUp ? faceUpGap : faceDownGap;
        }

        return { x: this.x, y: cy };
    }

    getHitBounds ()
    {
        //  Expand drop bounds vertically to cover the full fanned tableau column
        const lastPos = this.cards.length > 0
            ? this.getCardPosition(this.cards.length - 1)
            : { x: this.x, y: this.y };

        return new Phaser.Geom.Rectangle(
            this.x - (CARD_WIDTH / 2) - 10,
            this.y - (CARD_HEIGHT / 2) - 10,
            CARD_WIDTH + 20,
            (lastPos.y - this.y) + CARD_HEIGHT + 20
        );
    }

    layout (animate = true)
    {
        this.cards.forEach((card, idx) =>
        {
            const pos = this.getCardPosition(idx);
            card.setDepth(10 + idx);

            //  Only face-up tableau cards or the top card of waste/foundations are draggable
            const draggable = card.faceUp && (
                this.type === 'tableau' ||
                ((this.type === 'waste' || this.type === 'foundation') && idx === this.cards.length - 1)
            );

            this.scene.input.setDraggable(card, draggable);

            if (animate)
            {
                this.scene.tweens.add({
                    targets: card,
                    x: pos.x,
                    y: pos.y,
                    duration: 140,
                    ease: 'Quad.easeOut'
                });
            }
            else
            {
                card.setPosition(pos.x, pos.y);
            }
        });
    }
}
