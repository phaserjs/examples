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

        this.add.text(400, 32, 'DisplayList Ordering (bringToTop, sendToBack, swap)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const frames = [ 'clubsAce', 'diamondsKing', 'heartsQueen', 'spadesJack', 'heartsAce' ];
        this.cards = [];

        frames.forEach((frame, i) =>
        {
            const card = this.add.image(260 + i * 70, 290 + (i % 2) * 18, 'cards', frame)
                .setInteractive({ useHandCursor: true });

            card.on('pointerdown', () =>
            {
                //  Move clicked card to the very front of the Scene DisplayList
                this.children.bringToTop(card);
                this.status.setText(`this.children.bringToTop('${frame}')`);
            });

            this.cards.push(card);
        });

        this.status = this.add.text(400, 475, 'Click any card to bringToTop(), or use the DisplayList controls below', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const controls = [
            { x: 185, label: 'sendToBack(top)', fn: () =>
            {
                const top = this.children.list[this.children.list.length - 1];
                if (this.cards.includes(top))
                {
                    this.children.sendToBack(top);
                    //  Keep background behind everything
                    this.children.sendToBack(this.children.list.find((c) => c.texture && c.texture.key === 'bg'));
                    this.status.setText(`Sent '${top.frame.name}' to back`);
                }
            } },
            { x: 400, label: 'swap(First, Last)', fn: () =>
            {
                this.children.swap(this.cards[0], this.cards[4]);
                this.status.setText('Swapped DisplayList positions of cards[0] and cards[4]');
            } },
            { x: 615, label: 'bringToTop(Ace)', fn: () =>
            {
                this.children.bringToTop(this.cards[0]);
                this.status.setText("Brought 'clubsAce' to top of DisplayList");
            } }
        ];

        for (const c of controls)
        {
            const btn = this.add.text(c.x, 535, c.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ffffff',
                backgroundColor: '#133d1f',
                padding: { x: 14, y: 8 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', c.fn);
        }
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
