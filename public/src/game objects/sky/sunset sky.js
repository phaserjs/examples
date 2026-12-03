class Example extends Phaser.Scene
{
    create ()
    {
        //  A Sky fills the game, and stays still as the Camera moves.
        //  Give it the key colors, from top to bottom, and it blends between them.
        //  Each can have a percentage, which is how far down the Sky it is.
        const sky = this.add.sky([
            [ 0x1b1446, 0 ],
            [ 0x6a2c70, 35 ],
            [ 0xd9455f, 60 ],
            [ 0xff8a3d, 85 ],
            [ 0xffd166, 100 ]
        ]);

        //  Each band of color is 24 pixels tall
        sky.setBandHeight(24);

        this.add.text(16, 16, `5 colors, in ${Math.ceil(sky.height / sky.bandHeight)} bands of ${sky.bandHeight} pixels`, { font: '16px Courier', fill: '#ffffff' });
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
