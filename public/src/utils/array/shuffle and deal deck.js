class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('cards', 'assets/atlas/cards.png', 'assets/atlas/cards.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Phaser.Utils.Array.Shuffle() — Deck Shuffle & Deal', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const suits = [ 'spades', 'hearts', 'diamonds', 'clubs' ];
        const ranks = [ 'Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King' ];

        this.allCards = [];
        for (const s of suits)
        {
            for (const r of ranks)
            {
                this.allCards.push(s + r);
            }
        }

        this.handSprites = [];
        this.deckText = this.add.text(400, 110, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const dealBtn = this.add.text(400, 525, 'Shuffle & Deal Fresh 5-Card Hand', {
            fontFamily: 'Arial',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#164a28',
            padding: { x: 24, y: 12 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        dealBtn.on('pointerdown', () => this.shuffleAndDeal());

        this.shuffleAndDeal();
    }

    shuffleAndDeal ()
    {
        for (const s of this.handSprites)
        {
            s.destroy();
        }
        this.handSprites = [];

        //  Clone and shuffle the 52-card deck in-place using Fisher-Yates (Phaser.Utils.Array.Shuffle)
        const deck = Phaser.Utils.Array.Shuffle(this.allCards.slice());
        const hand = deck.slice(0, 5);

        hand.forEach((frame, i) =>
        {
            const targetX = 160 + i * 120;
            const targetY = 310;
            const card = this.add.image(400, 580, 'cards', frame).setScale(0.95);

            this.tweens.add({
                targets: card,
                x: targetX,
                y: targetY,
                angle: (i - 2) * 4,
                delay: i * 65,
                duration: 280,
                ease: 'Back.easeOut'
            });

            this.handSprites.push(card);
        });

        this.deckText.setText(`Dealt 5 of 52 cards: [ ${hand.join(', ')} ]`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1b4722',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
