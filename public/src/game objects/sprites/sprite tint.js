class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('bunny', 'assets/sprites/bunny.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Sprite Tint & Four-Corner Gradient Tint', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  1. Untinted original
        this.add.sprite(130, 290, 'bunny').setScale(0.65);
        this.add.text(130, 440, 'No Tint\nOriginal Texture', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#dddddd',
            align: 'center'
        }).setOrigin(0.5);

        //  2. Single color tint
        this.add.sprite(310, 290, 'bunny').setScale(0.65).setTint(0xff6666);
        this.add.text(310, 440, 'setTint(0xff6666)\nSingle Color', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffaaaa',
            align: 'center'
        }).setOrigin(0.5);

        //  3. Vertical two-tone gradient tint (top-left, top-right, bottom-left, bottom-right)
        this.add.sprite(490, 290, 'bunny')
            .setScale(0.65)
            .setTint(0x66eeff, 0x66eeff, 0xff44cc, 0xff44cc);
        this.add.text(490, 440, 'Vertical Gradient\nCyan to Magenta', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#aaffff',
            align: 'center'
        }).setOrigin(0.5);

        //  4. Interactive four-corner rainbow tint — click to toggle clearTint()
        this.rainbow = this.add.sprite(670, 290, 'bunny')
            .setScale(0.65)
            .setTint(0xff4444, 0x44ff66, 0x4488ff, 0xffee44)
            .setInteractive({ useHandCursor: true });

        this.rainbowLabel = this.add.text(670, 440, '4-Corner Gradient\n(Click to toggle)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee99',
            align: 'center'
        }).setOrigin(0.5);

        this.rainbow.on('pointerdown', () =>
        {
            if (this.rainbow.isTinted)
            {
                this.rainbow.clearTint();
                this.rainbowLabel.setText('clearTint()\n(Click to restore)');
            }
            else
            {
                this.rainbow.setTint(0xff4444, 0x44ff66, 0x4488ff, 0xffee44);
                this.rainbowLabel.setText('4-Corner Gradient\n(Click to toggle)');
            }
        });

        this.add.text(400, 540, 'setTint(topLeft, topRight, bottomLeft, bottomRight) interpolates across the quad in WebGL', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaaaaa'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1c1c1c',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
