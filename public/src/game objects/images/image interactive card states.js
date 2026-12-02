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

        this.add.text(400, 36, 'Interactive Image Card Flip & Hover States', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const faces = [ 'spadesAce', 'heartsKing', 'diamondsQueen', 'clubsJack' ];

        faces.forEach((face, i) =>
        {
            const x = 160 + i * 160;
            const baseY = 310;

            const card = this.add.image(x, baseY, 'cards', i % 2 === 0 ? face : 'back')
                .setInteractive({ useHandCursor: true });

            card.setData({ face, faceUp: i % 2 === 0, flipping: false });

            card.on('pointerover', () =>
            {
                this.tweens.add({
                    targets: card,
                    y: baseY - 22,
                    duration: 140,
                    ease: 'Quad.easeOut'
                });
            });

            card.on('pointerout', () =>
            {
                this.tweens.add({
                    targets: card,
                    y: baseY,
                    duration: 160,
                    ease: 'Quad.easeOut'
                });
            });

            card.on('pointerdown', () =>
            {
                if (card.getData('flipping'))
                {
                    return;
                }

                card.setData('flipping', true);
                const nextFaceUp = !card.getData('faceUp');

                //  Classic horizontal scaleX flip swapping texture frame at the midpoint
                this.tweens.add({
                    targets: card,
                    scaleX: 0,
                    duration: 130,
                    ease: 'Quad.easeIn',
                    onComplete: () =>
                    {
                        card.setFrame(nextFaceUp ? card.getData('face') : 'back');
                        card.setData('faceUp', nextFaceUp);

                        this.tweens.add({
                            targets: card,
                            scaleX: 1,
                            duration: 130,
                            ease: 'Quad.easeOut',
                            onComplete: () => card.setData('flipping', false)
                        });
                    }
                });
            });
        });

        this.add.text(400, 535, 'Hover to raise a card — click any card to flip between front face and back', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#d8ffd8'
        }).setOrigin(0.5);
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
