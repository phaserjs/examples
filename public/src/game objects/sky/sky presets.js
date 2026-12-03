class Example extends Phaser.Scene
{
    create ()
    {
        //  A Sky can be given the name of a preset, instead of its colors.
        //  Click to see the next one.
        const names = Object.keys(Phaser.GameObjects.Sky.Presets);

        let current = names.indexOf('sunset');

        const sky = this.add.sky(names[current]).setBandHeight(20);

        const text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' });

        const show = () =>
        {
            text.setText(`this.add.sky('${names[current]}')\n${sky.stops.length} colors. Click for the next preset`);
        };

        show();

        this.input.on('pointerdown', () =>
        {
            current = (current + 1) % names.length;

            //  The colors of a Sky can be changed at any time
            sky.setColors(names[current]);

            show();
        });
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
