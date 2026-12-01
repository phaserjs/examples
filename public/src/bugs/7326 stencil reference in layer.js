//  #7326: A StencilReference can be added to a Layer.
//  Previously, the Layer renderer called setAlpha on it, which StencilReference doesn't have, and threw an error.
//  The nebula should be clipped to the circle, and the Layer alpha applied to the images.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('spookysky', 'assets/skies/spookysky.jpg');
        this.load.image('nebula', 'assets/skies/nebula.jpg');
    }

    create ()
    {
        const layer = this.add.layer();

        const sky = this.add.image(400, 300, 'spookysky');

        const gate = this.add.ellipse(0, 0, 400, 400, 0xffffff);
        const stencil = this.add.stencil(400, 300, gate);

        const nebula = this.add.image(400, 300, 'nebula');

        //  Re-render the same Stencil, which used to throw an error inside a Layer
        const reference = this.add.stencilreference(stencil);

        layer.add([ sky, stencil, nebula, reference ]);

        layer.setAlpha(0.75);

        this.add.text(10, 10, 'StencilReference in a Layer: no errors', { color: '#ffffff' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#7799bb',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
