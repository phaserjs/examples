class Example extends Phaser.Scene
{
    create ()
    {
        //  The height of the bands, and how smoothly they blend, can be changed at any time.
        //  Move the pointer across to change the band height, and down to blend the bands.
        this.sky = this.add.sky('dawn').setBandHeight(40);

        this.input.on('pointermove', pointer =>
        {
            //  From 1 pixel to 100 pixels. A band height of 0 is a smooth gradient.
            this.sky.bandHeight = Math.max(1, Math.round(pointer.x / 8));

            //  At 0 each band is one flat color. At 1 the Sky is a smooth gradient.
            this.sky.smoothness = Phaser.Math.Clamp((pointer.y - 100) / 400, 0, 1);
        });

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update ()
    {
        const sky = this.sky;

        this.text.setText([
            `bandHeight: ${sky.bandHeight} (${Math.ceil(sky.height / sky.bandHeight)} bands)`,
            `smoothness: ${sky.smoothness.toFixed(2)}`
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
