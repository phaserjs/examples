class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('spaceman', 'assets/sprites/exocet_spaceman.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Sprite setScale vs setDisplaySize', {
            fontFamily: 'Arial',
            fontSize: '26px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Original native size (153 x 175)
        const original = this.add.sprite(130, 260, 'spaceman');
        this.labelSprite(original, 'Native (1x)\n153 x 175');

        //  Uniform scaling via setScale(0.6)
        const uniform = this.add.sprite(310, 260, 'spaceman').setScale(0.6);
        this.labelSprite(uniform, 'setScale(0.6)\n92 x 105');

        //  Non-uniform scaling via setScale(0.9, 0.45)
        const stretched = this.add.sprite(490, 260, 'spaceman').setScale(0.9, 0.45);
        this.labelSprite(stretched, 'setScale(0.9, 0.45)\nStretched');

        //  Exact target dimensions via setDisplaySize(120, 120)
        const exact = this.add.sprite(670, 260, 'spaceman').setDisplaySize(120, 120);
        this.labelSprite(exact, 'setDisplaySize(120, 120)\nExact Square');

        //  Animated scaling preview at bottom
        this.pulseSprite = this.add.sprite(400, 485, 'spaceman').setScale(0.5);
        this.pulseInfo = this.add.text(400, 565, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ddff'
        }).setOrigin(0.5);
    }

    labelSprite (sprite, caption)
    {
        //  Draw bounding rectangle showing exact displayWidth x displayHeight
        const g = this.add.graphics();
        g.lineStyle(1, 0x66ccff, 0.65);
        g.strokeRect(
            sprite.x - sprite.displayWidth * sprite.originX,
            sprite.y - sprite.displayHeight * sprite.originY,
            sprite.displayWidth,
            sprite.displayHeight
        );

        this.add.text(sprite.x, 385, caption, {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e0f0ff',
            align: 'center'
        }).setOrigin(0.5);
    }

    update (time)
    {
        const s = 0.55 + Math.sin(time * 0.003) * 0.2;
        this.pulseSprite.setScale(s);

        this.pulseInfo.setText(
            `scale: (${this.pulseSprite.scaleX.toFixed(2)}, ${this.pulseSprite.scaleY.toFixed(2)})  |  ` +
            `displayWidth: ${Math.round(this.pulseSprite.displayWidth)}px  displayHeight: ${Math.round(this.pulseSprite.displayHeight)}px`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1021',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
