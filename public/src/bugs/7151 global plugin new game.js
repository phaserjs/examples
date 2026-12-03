//  #7151: A global plugin, mapped into every Scene from the game config, should be
//  in the Scenes of a new game made straight after the old one was destroyed, as
//  happens when a page is hot-reloaded. Click to destroy the game and make a new one.

class CounterPlugin extends Phaser.Plugins.BasePlugin
{
    constructor (pluginManager)
    {
        super(pluginManager);

        this.count = 0;
    }

    next ()
    {
        this.count++;

        return this.count;
    }
}

class Example extends Phaser.Scene
{
    create ()
    {
        const generation = window.generation || 1;

        const hasPlugin = (this.counter !== undefined);

        this.add.text(10, 10, [
            `Game ${generation}`,
            hasPlugin ? `The plugin is in this Scene: count ${this.counter.next()}` : 'The plugin is missing from this Scene!',
            '',
            'Click to destroy this game and make a new one, as a hot reload does.'
        ], { font: '16px Courier', fill: hasPlugin ? '#00ff00' : '#ff0000' });

        this.input.once('pointerdown', () =>
        {
            window.generation = generation + 1;

            //  The old game is destroyed on its next frame, but the new one is made now.
            this.game.destroy(true);

            window.game = new Phaser.Game(config);
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    plugins: {
        global: [
            { key: 'CounterPlugin', plugin: CounterPlugin, mapping: 'counter' }
        ]
    },
    scene: Example
};

window.game = new Phaser.Game(config);
