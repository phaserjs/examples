class Example extends Phaser.Scene
{
    create ()
    {
        //  A Sky only needs the color at its top and the color at its bottom.
        //  It fills the game, in bands 16 pixels tall, and stays still as the Camera moves.
        const sky = this.add.sky([ 0x1e6fd9, 0xd8f1ff ]);

        const top = sky.stops[0];
        const bottom = sky.stops[1];

        this.add.text(16, 16, [
            `Sky: ${sky.width} x ${sky.height}, bands of ${sky.bandHeight} pixels`,
            `Top band: rgb(${top.r}, ${top.g}, ${top.b})`,
            `Bottom band: rgb(${bottom.r}, ${bottom.g}, ${bottom.b})`
        ], { font: '16px Courier', fill: '#ffffff' });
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
