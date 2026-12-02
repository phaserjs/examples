class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Text Badges, Fixed-Size Boxes & Live Word Wrap', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Row of pill badges using backgroundColor + padding
        const tags = [
            { text: 'PHASER 4', bg: '#1e6091' },
            { text: 'WEBGL', bg: '#2d6a4f' },
            { text: 'NEW FEATURE', bg: '#b5179e' },
            { text: 'RARE LOOT', bg: '#c77d0a' }
        ];

        tags.forEach((tag, i) =>
        {
            this.add.text(135 + i * 175, 110, tag.text, {
                fontFamily: 'Arial',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: tag.bg,
                padding: { left: 16, right: 16, top: 8, bottom: 8 }
            }).setOrigin(0.5);
        });

        //  Fixed-size Text boxes keeping consistent button widths regardless of label length
        const buttons = [ 'PLAY', 'SETTINGS', 'LEADERBOARDS' ];
        buttons.forEach((label, i) =>
        {
            const btn = this.add.text(180 + i * 220, 195, label, {
                fontFamily: 'Arial',
                fontSize: '18px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#1b3a5c',
                align: 'center',
                fixedWidth: 190,
                fixedHeight: 46,
                padding: { top: 12 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerover', () => btn.setBackgroundColor('#2e6aa8'));
            btn.on('pointerout', () => btn.setBackgroundColor('#1b3a5c'));
        });

        //  Dynamic word-wrap demonstration box whose width oscillates smoothly
        this.wrapBox = this.add.rectangle(400, 395, 520, 180, 0x0b192c, 0.85).setStrokeStyle(2, 0x66ccff);
        this.wrapText = this.add.text(400, 395,
            'setWordWrapWidth() dynamically reflows paragraph text whenever a panel or screen changes width — great for responsive UI boxes and dialog cards!',
            {
                fontFamily: 'Arial',
                fontSize: '18px',
                color: '#e8f4ff',
                align: 'center',
                lineSpacing: 6,
                wordWrap: { width: 480 }
            }
        ).setOrigin(0.5);

        this.widthLabel = this.add.text(400, 540, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const w = Math.round(440 + Math.sin(time * 0.0018) * 160);
        this.wrapBox.setSize(w + 40, 190);
        this.wrapText.setWordWrapWidth(w);
        this.widthLabel.setText(`Live wordWrapWidth: ${w}px`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
