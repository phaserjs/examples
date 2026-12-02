class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('pic', 'assets/pics/acryl-bladerunner.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 30, 'Phaser 4 Image Filters Comparison', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const cards = [
            { x: 215, y: 185, label: 'Original Image', setup: null },
            { x: 585, y: 185, label: 'Vignette + Warm Sepia', setup: (img) =>
            {
                img.enableFilters();
                img.filters.internal.addColorMatrix().colorMatrix.sepia();
                img.filters.internal.addVignette(0.5, 0.5, 0.45, 0.65);
            } },
            { x: 215, y: 425, label: 'Pixelate (amount: 6)', setup: (img) =>
            {
                img.enableFilters();
                img.filters.internal.addPixelate(6);
            } },
            { x: 585, y: 425, label: 'Glow + High Contrast', setup: (img) =>
            {
                img.enableFilters();
                img.filters.internal.addColorMatrix().colorMatrix.contrast(0.5);
                img.filters.external.addGlow(0x44ccff, 3, 0, 1, false, 10);
            } }
        ];

        for (const card of cards)
        {
            const img = this.add.image(card.x, card.y, 'pic').setDisplaySize(290, 175);

            if (card.setup)
            {
                card.setup(img);
            }

            this.add.text(card.x, card.y + 106, card.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ddeeff'
            }).setOrigin(0.5);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#12141a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
