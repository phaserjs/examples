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

        this.add.text(400, 32, 'Draggable Sprites with Lift & Bring-to-Top', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const frames = [ 'spadesAce', 'heartsKing', 'diamondsQueen', 'clubsJack', 'hearts10' ];
        let topDepth = 10;

        frames.forEach((frame, i) =>
        {
            const card = this.add.sprite(190 + i * 105, 310 + (i % 2) * 20, 'cards', frame)
                .setScale(0.95)
                .setAngle((i - 2) * 5)
                .setDepth(i + 1)
                .setInteractive({ draggable: true, useHandCursor: true });

            card.setData('baseAngle', card.angle);

            card.on('dragstart', () =>
            {
                topDepth++;
                card.setDepth(topDepth);
                card.setTint(0xfff5cc);

                this.tweens.add({
                    targets: card,
                    scale: 1.08,
                    angle: 0,
                    duration: 120,
                    ease: 'Quad.easeOut'
                });
            });

            card.on('drag', (pointer, dragX, dragY) =>
            {
                card.setPosition(dragX, dragY);
            });

            card.on('dragend', () =>
            {
                card.clearTint();

                this.tweens.add({
                    targets: card,
                    scale: 0.95,
                    angle: card.getData('baseAngle'),
                    duration: 160,
                    ease: 'Back.easeOut'
                });
            });
        });

        this.add.text(400, 550, 'Drag any card — setInteractive({ draggable: true }) with dragstart / drag / dragend', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#d8f5d8'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1e5028',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
