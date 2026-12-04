class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('food', 'assets/games/snake/food.png');
        this.load.image('body', 'assets/games/snake/body.png');
    }

    create ()
    {
        //  Draw subtle 16x16 Snake grid lines on the classic LCD green board.
        const g = this.add.graphics();
        g.lineStyle(1, 0x99a600, 0.45);

        for (let x = 0; x <= 640; x += 16)
        {
            g.lineBetween(x, 0, x, 480);
        }

        for (let y = 0; y <= 480; y += 16)
        {
            g.lineBetween(0, y, 640, y);
        }

        //  Preview the preloaded snake body segments and food sprite.
        for (let i = 0; i < 6; i++)
        {
            this.add.image(192 + i * 16, 256, 'body').setOrigin(0);
        }

        const food = this.add.image(432, 256, 'food').setOrigin(0);
        this.tweens.add({
            targets: food,
            alpha: 0.35,
            duration: 500,
            yoyo: true,
            repeat: -1
        });

        this.add.text(320, 112, 'SNAKE — PART 1', {
            fontFamily: 'monospace',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#222b00'
        }).setOrigin(0.5);

        this.add.text(320, 152, "Board Config (640x480) & Preloaded 'body' + 'food' Assets", {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#344200'
        }).setOrigin(0.5);

        this.add.text(240, 294, "image: 'body' (16x16)", {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#222b00'
        }).setOrigin(0.5);

        this.add.text(440, 294, "image: 'food' (16x16)", {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#222b00'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 640,
    height: 480,
    backgroundColor: '#bfcc00',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
