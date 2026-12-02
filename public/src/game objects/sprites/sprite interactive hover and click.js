class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 36, 'Interactive Sprite Hover, Press & Click', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 520, 'Hover or click any jelly sprite', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const names = [ 'Ruby Jelly', 'Azure Jelly', 'Emerald Jelly', 'Amber Jelly', 'Violet Jelly' ];
        this.clicks = 0;

        names.forEach((name, i) =>
        {
            const x = 120 + i * 140;
            const y = 300;
            const frame = `WithShadow/Jelly${i + 1}`;

            const sprite = this.add.sprite(x, y, 'jellies', frame)
                .setScale(0.42)
                .setInteractive({ useHandCursor: true });

            //  Hover state
            sprite.on('pointerover', () =>
            {
                this.tweens.add({
                    targets: sprite,
                    scale: 0.54,
                    y: y - 16,
                    duration: 140,
                    ease: 'Back.easeOut'
                });
                this.statusText.setText(`Hovering: ${name}`);
            });

            //  Restore idle state
            sprite.on('pointerout', () =>
            {
                sprite.clearTint();
                this.tweens.add({
                    targets: sprite,
                    scale: 0.42,
                    y: y,
                    duration: 160,
                    ease: 'Quad.easeOut'
                });
            });

            //  Pressed state
            sprite.on('pointerdown', () =>
            {
                this.clicks++;
                sprite.setTint(0xffffaa);
                sprite.setScale(0.38);
                this.statusText.setText(`Clicked: ${name}  (Total clicks: ${this.clicks})`);
            });

            //  Release state
            sprite.on('pointerup', () =>
            {
                sprite.clearTint();
                sprite.setScale(0.54);
            });
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e3552',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
