class Example extends Phaser.Scene
{
    preload ()
    {
        // this.load.setBaseURL('https://cdn.phaserfiles.com/v385');
        this.load.glsl('fireball', 'assets/shaders/shader0.frag');
    }

    create ()
    {
        this.add.shader({
            name: 'fireball',
            fragmentKey: 'fireball',
            setupUniforms: (setUniform, drawingContext) =>
            {
                setUniform('time', this.game.loop.time * 0.001);
                setUniform('resolution', [ drawingContext.width, drawingContext.height ]);
            }
        }, 400, 300, 800, 600);
    }
}

const config = {
    type: Phaser.WEBGL,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    scene: Example
};

const game = new Phaser.Game(config);
