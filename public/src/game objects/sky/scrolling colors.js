class Example extends Phaser.Scene
{
    create ()
    {
        //  The colors of a Sky can scroll by themselves, and repeat forever.
        //  The top Sky keeps its bands still and moves the colors through them.
        //  The bottom Sky moves the bands themselves. Click to reverse them both.
        const top = this.add.sky({
            colors: 'rainbow',
            bandHeight: 20,
            gradientHeight: 600,
            repeat: true,
            scrollSpeed: 200
        }, 0, 0, 800, 300);

        const bottom = this.add.sky({
            colors: 'rainbow',
            bandHeight: 20,
            gradientHeight: 600,
            repeat: true,
            scrollSpeed: 200,
            scrollBands: true
        }, 0, 300, 800, 300);

        this.skies = [ top, bottom ];

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#000000' });

        this.add.text(16, 316, 'scrollBands: true', { font: '16px Courier', fill: '#000000' });

        this.input.on('pointerdown', () =>
        {
            top.scrollSpeed *= -1;
            bottom.scrollSpeed *= -1;
        });
    }

    update ()
    {
        const sky = this.skies[0];

        this.text.setText(`scrollBands: false   scrollSpeed: ${sky.scrollSpeed}   scrollY: ${Math.round(sky.scrollY)}`);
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
