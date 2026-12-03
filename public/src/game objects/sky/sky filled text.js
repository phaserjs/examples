class Example extends Phaser.Scene
{
    create ()
    {
        //  A Sky is a rectangle, so it can be masked like any other Game Object.
        //  Here a small Sky is masked by a Text object, which fills the text with
        //  scrolling bands of color, as on the title screen of a 16-bit game.
        const text = this.make.text({
            x: 400,
            y: 300,
            text: 'PHASER',
            origin: 0.5,
            style: { font: 'bold 160px Arial', fill: '#ffffff' },
            add: false
        });

        const bounds = text.getBounds();

        //  The Sky covers the text, and no more
        const sky = this.add.sky({
            colors: [ 0xfff275, 0xff8c42, 0xff3c38, 0xa23e48, 0xfff275 ],
            bandHeight: 8,
            repeat: true,
            scrollSpeed: 60
        }, bounds.x, bounds.y, bounds.width, bounds.height);

        sky.enableFilters().filters.external.addMask(text);

        this.add.text(16, 16, [
            `Sky: ${Math.round(sky.width)} x ${Math.round(sky.height)} at ${Math.round(sky.x)}, ${Math.round(sky.y)}`,
            'Masked by a Text object'
        ], { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1a1a2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
