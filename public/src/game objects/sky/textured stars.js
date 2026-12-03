class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('snowflake', 'assets/sprites/snowflake-pixel.png');
    }

    create ()
    {
        //  Stars can be drawn with a texture, instead of a single pixel.
        //  Here they are snowflakes, falling in 4 layers over a winter sky.
        //  The furthest are the smallest, the slowest and the faintest.
        const sky = this.add.sky([ 0x24344d, 0x5b7896, 0xc9d6e2 ]).setBandHeight(24);

        this.snow = sky.addStars({
            key: 'snowflake',
            count: 150,
            layers: 4,
            size: 32,
            farSize: 8,
            speedX: 30,
            speedY: 120,
            farSpeed: 0.3,
            farAlpha: 0.5
        });

        //  The pointer is the wind
        this.input.on('pointermove', pointer =>
        {
            this.snow.speedX = (pointer.x - 400) / 2;
        });

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update ()
    {
        this.text.setText([
            'Move the pointer left and right to change the wind',
            `${this.snow.count} snowflakes, from ${this.snow.size} to ${this.snow.farSize} pixels wide`,
            `speedX: ${Math.round(this.snow.speedX)}   speedY: ${this.snow.speedY}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
