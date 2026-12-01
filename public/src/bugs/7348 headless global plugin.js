//  #7348: A global plugin with a mapping should be available on the Scene when using the HEADLESS renderer.
//  There is no canvas, so the result is written to the page.

class TestPlugin extends Phaser.Plugins.BasePlugin
{
    constructor (pluginManager)
    {
        super(pluginManager);
    }

    wibble ()
    {
        return 'hello from TestPlugin';
    }
}

class Example extends Phaser.Scene
{
    create ()
    {
        const result = (this.test) ? 'PASS: this.test.wibble() = ' + this.test.wibble() : 'FAIL: this.test is undefined';

        console.log(result);

        const div = document.createElement('div');

        div.id = 'result';
        div.style.cssText = 'font: 20px monospace; color: #fff; padding: 16px';
        div.innerText = result;

        document.getElementById('phaser-example').appendChild(div);
    }
}

const config = {
    type: Phaser.HEADLESS,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    plugins: {
        global: [
            { key: 'TestPlugin', plugin: TestPlugin, start: false, mapping: 'test' }
        ]
    },
    scene: Example
};

const game = new Phaser.Game(config);
