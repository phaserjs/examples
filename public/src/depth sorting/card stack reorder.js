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

        this.add.text(400, 32, 'Fanned Card Hand — Hover Depth Lift & Restore', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const hand = [ 'spades10', 'heartsJack', 'clubsQueen', 'diamondsKing', 'spadesAce', 'heartsAce', 'diamonds10' ];
        const mid = (hand.length - 1) / 2;

        hand.forEach((frame, i) =>
        {
            const offset = i - mid;
            const x = 400 + offset * 68;
            const baseY = 345 + Math.abs(offset) * 14;
            const baseAngle = offset * 6;
            const baseDepth = i + 1;

            const card = this.add.image(x, baseY, 'cards', frame)
                .setAngle(baseAngle)
                .setDepth(baseDepth)
                .setInteractive({ useHandCursor: true });

            card.on('pointerover', () =>
            {
                //  Temporarily jump to depth 100 so hovered card renders cleanly on top of all neighbors
                card.setDepth(100);
                this.tweens.add({
                    targets: card,
                    y: baseY - 58,
                    scale: 1.14,
                    angle: 0,
                    duration: 140,
                    ease: 'Back.easeOut'
                });
                this.info.setText(`Hovering: ${frame}  (depth raised from ${baseDepth} -> 100)`);
            });

            card.on('pointerout', () =>
            {
                //  Restore original stack depth cleanly
                card.setDepth(baseDepth);
                this.tweens.add({
                    targets: card,
                    y: baseY,
                    scale: 1,
                    angle: baseAngle,
                    duration: 160,
                    ease: 'Quad.easeOut'
                });
            });
        });

        this.info = this.add.text(400, 540, 'Hover over any card in the fanned hand to lift its depth cleanly above the others', {
            fontFamily: 'Arial',
            fontSize: '15px',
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
