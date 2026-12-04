class Example extends Phaser.Scene
{
    masked;
    combine;
    inverted = false;
    statusText;

    preload ()
    {
        this.load.image('gold', 'assets/textures/gold.png');
        this.load.image('maskTex', 'assets/textures/distortion7.png');
        this.load.image('bg', 'assets/skies/space3.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 18, 'CombineColorMatrix: Luminance-to-Alpha Texture Mask', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Transfers brightness from a mask texture directly into the alpha channel of another texture', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Left inset thumbnails showing the 2 source textures.
        this.add.image(118, 224, 'gold').setDisplaySize(136, 136);
        this.add.text(118, 306, 'SOURCE: gold.png', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.image(118, 424, 'maskTex').setDisplaySize(136, 136);
        this.add.text(118, 506, 'MASK: distortion7', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#38bdf8'
        }).setOrigin(0.5);

        //  Main composited result on the right using addCombineColorMatrix().
        this.masked = this.add.image(505, 315, 'gold').setDisplaySize(410, 410);
        this.combine = this.masked.enableFilters().filters.internal.addCombineColorMatrix('maskTex');
        this.applyTransfer();

        this.statusText = this.add.text(400, 566, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.updateStatus();

        const toggleInvert = () =>
        {
            this.inverted = !this.inverted;
            this.applyTransfer();
            this.updateStatus();
        };

        this.input.on('pointerdown', toggleInvert);
        this.input.keyboard.on('keydown-SPACE', toggleInvert);
    }

    applyTransfer ()
    {
        this.combine.setupAlphaTransfer(true, false, undefined, !this.inverted, undefined, this.inverted);
    }

    updateStatus ()
    {
        this.statusText.setText(
            `Alpha Mask Polarity: ${this.inverted ? 'INVERTED' : 'NORMAL'}  |  Click or press SPACE to invert alpha transfer`
        );
    }

    update (time)
    {
        this.masked.rotation = Math.sin(time * 0.0012) * 0.25;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
