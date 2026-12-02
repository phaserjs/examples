class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('pic', 'assets/pics/acryl-bladerunner.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Phaser 4 Sprite Mask Filter (filters.external.addMask)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(10);

        //  Dim reference behind the masked spotlight
        this.add.sprite(400, 310, 'pic').setDisplaySize(640, 380).setAlpha(0.18);

        //  Hidden circular shape acting as a dynamic mask source
        this.maskShape = this.add.circle(400, 310, 115, 0xffffff).setVisible(false);

        //  Full-brightness sprite masked through Phaser 4's Mask Filter
        this.maskedSprite = this.add.sprite(400, 310, 'pic').setDisplaySize(640, 380);
        this.maskedSprite.enableFilters();
        this.maskFilter = this.maskedSprite.filters.external.addMask(this.maskShape);

        //  Glowing ring outlining the spotlight
        this.ring = this.add.circle(400, 310, 115).setStrokeStyle(3, 0x66eeff, 0.9);
        this.manual = false;

        this.input.on('pointermove', (p) =>
        {
            this.manual = true;
            this.maskShape.setPosition(p.x, p.y);
            this.ring.setPosition(p.x, p.y);
        });

        this.input.on('pointerdown', () =>
        {
            this.maskFilter.invert = !this.maskFilter.invert;
        });

        this.add.text(400, 560, 'Move pointer to steer the spotlight mask — click to toggle maskFilter.invert!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5).setDepth(10);
    }

    update (time)
    {
        if (!this.manual)
        {
            const mx = 400 + Math.cos(time * 0.0018) * 165;
            const my = 310 + Math.sin(time * 0.0024) * 75;
            this.maskShape.setPosition(mx, my);
            this.ring.setPosition(mx, my);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
