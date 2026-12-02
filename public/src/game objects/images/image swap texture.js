class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('apple', 'assets/sprites/apple.png');
        this.load.image('carrot', 'assets/sprites/carrot.png');
        this.load.image('pineapple', 'assets/sprites/pineapple.png');
        this.load.image('tomato', 'assets/sprites/tomato.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Swap Image Texture Dynamically (setTexture)', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const keys = [ 'apple', 'pineapple', 'carrot', 'tomato', 'diamond' ];

        //  Main showcase image
        this.mainImg = this.add.image(400, 260, 'apple').setScale(2.8);
        this.currentLabel = this.add.text(400, 390, "Current Texture: 'apple'", {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#ffee88'
        }).setOrigin(0.5);

        //  Thumbnail selector bar along the bottom
        keys.forEach((key, i) =>
        {
            const x = 160 + i * 120;
            const y = 490;

            const bg = this.add.rectangle(x, y, 86, 86, 0x162238, 0.85)
                .setStrokeStyle(2, 0x5588cc)
                .setInteractive({ useHandCursor: true });

            this.add.image(x, y, key).setDisplaySize(54, 54);

            bg.on('pointerover', () => bg.setStrokeStyle(3, 0xffee55));
            bg.on('pointerout', () => bg.setStrokeStyle(2, 0x5588cc));

            bg.on('pointerdown', () =>
            {
                this.mainImg.setTexture(key);
                this.currentLabel.setText(`Current Texture: '${key}'`);

                this.tweens.add({
                    targets: this.mainImg,
                    scale: { from: 3.3, to: 2.8 },
                    duration: 200,
                    ease: 'Back.easeOut'
                });
            });
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#141428',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
