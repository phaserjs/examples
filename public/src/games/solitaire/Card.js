export const CARD_SCALE = 0.72;
export const CARD_WIDTH = Math.round(140 * CARD_SCALE);
export const CARD_HEIGHT = Math.round(190 * CARD_SCALE);

const RANK_NAMES = {
    1: 'Ace',
    11: 'Jack',
    12: 'Queen',
    13: 'King'
};

//  Card represents a single playing card from assets/atlas/cards.json, storing
//  suit, rank, color, face-up state, and smooth scaleX flip animations.

export default class Card extends Phaser.GameObjects.Image
{
    constructor (scene, x, y, suit, rank)
    {
        super(scene, x, y, 'cards', 'back');

        scene.add.existing(this);

        this.suit = suit;
        this.rank = rank;
        this.color = (suit === 'hearts' || suit === 'diamonds') ? 'red' : 'black';
        this.frontFrame = suit + (RANK_NAMES[rank] || String(rank));

        this.faceUp = false;
        this.pile = null;
        this.lastClickTime = 0;

        this.setScale(CARD_SCALE);
        this.setInteractive({ useHandCursor: true });
    }

    setFaceUp (faceUp, animate = false)
    {
        if (this.faceUp === faceUp)
        {
            return;
        }

        this.faceUp = faceUp;
        const targetFrame = faceUp ? this.frontFrame : 'back';

        if (!animate)
        {
            this.setFrame(targetFrame);
            this.setScale(CARD_SCALE);
            return;
        }

        //  Crisp 2-stage horizontal scaleX flip tween
        this.scene.tweens.add({
            targets: this,
            scaleX: 0,
            duration: 95,
            ease: 'Quad.easeIn',
            onComplete: () =>
            {
                this.setFrame(targetFrame);
                this.scene.tweens.add({
                    targets: this,
                    scaleX: CARD_SCALE,
                    duration: 95,
                    ease: 'Quad.easeOut'
                });
            }
        });
    }
}
