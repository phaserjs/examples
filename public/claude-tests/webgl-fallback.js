//  Phaser 4.3 PR check: #7371 Canvas fallback under AUTO
//  Simulate a device where the WebGL context is created, but a required extension is missing.
//  The canvas is then already bound to WebGL, so the fallback must use a fresh canvas.

const getExtension = WebGLRenderingContext.prototype.getExtension;

WebGLRenderingContext.prototype.getExtension = function (name)
{
    if (name === 'OES_vertex_array_object')
    {
        return null;
    }

    return getExtension.call(this, name);
};

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('logo', 'assets/sprites/phaser3-logo.png');
    }

    create ()
    {
        this.add.image(400, 250, 'logo');

        const type = (this.sys.game.config.renderType === Phaser.CANVAS) ? 'CANVAS' : 'WEBGL';

        this.add.text(400, 420, 'Renderer: ' + type, { fontSize: '32px' }).setOrigin(0.5);

        window.fallbackResult = type;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d88',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
