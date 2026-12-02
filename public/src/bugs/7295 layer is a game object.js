//  #7295: A Layer should be a Game Object, so code which checks for one, such as the
//  AddEffectShine action, works with it. The three mushrooms in the Layer should shine.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const layer = this.add.layer();

        layer.add([
            this.add.image(200, 300, 'mushroom').setScale(3),
            this.add.image(400, 300, 'mushroom').setScale(3),
            this.add.image(600, 300, 'mushroom').setScale(3)
        ]);

        //  This enables the filters of a Game Object for you.
        Phaser.Actions.AddEffectShine(layer, { duration: 1500 });

        const text = [
            'layer instanceof GameObject: ' + (layer instanceof Phaser.GameObjects.GameObject),
            'layer.length: ' + layer.length,
            'layer.filters: ' + (layer.filters ? 'enabled' : 'null')
        ];

        this.add.text(16, 16, text, { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
