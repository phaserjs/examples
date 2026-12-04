class Example extends Phaser.Scene
{
    threshold;
    autoSweep = true;
    edge1 = 0.25;
    edge2 = 0.65;
    statusText;

    preload ()
    {
        this.load.image('pic', 'assets/pics/ra-einstein.png');
    }

    create ()
    {
        //  Left: original image; Right: graphic-novel ink threshold cutout!
        this.add.image(210, 310, 'pic').setDisplaySize(330, 310);
        this.add.text(210, 488, 'ORIGINAL', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5);

        const inked = this.add.image(590, 310, 'pic').setDisplaySize(330, 310);
        inked.enableFilters();
        this.threshold = inked.filters.internal.addThreshold(this.edge1, this.edge2, false);

        this.add.text(590, 488, 'THRESHOLD FILTER', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.text(400, 18, 'Threshold Filter: High-Contrast Graphic Ink Cutout', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Remaps pixel luminance sharply between edge1 (black) and edge2 (white)', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 554, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 40 && pointer.x < 760)
            {
                this.autoSweep = false;
                const center = Phaser.Math.Clamp((pointer.x - 40) / 720, 0.1, 0.9);
                this.edge1 = Math.max(0.02, center - 0.12);
                this.edge2 = Math.min(0.98, center + 0.12);
            }
        });

        const toggleInvert = () =>
        {
            this.threshold.invert = !this.threshold.invert;
        };

        this.input.on('pointerdown', toggleInvert);
        this.input.keyboard.on('keydown-SPACE', toggleInvert);
        this.input.keyboard.on('keydown-R', () => { this.autoSweep = true; });
    }

    update (time)
    {
        if (this.autoSweep)
        {
            const center = 0.45 + Math.sin(time * 0.002) * 0.25;
            this.edge1 = center - 0.14;
            this.edge2 = center + 0.14;
        }

        this.threshold.edge1 = [ this.edge1, this.edge1, this.edge1, 0 ];
        this.threshold.edge2 = [ this.edge2, this.edge2, this.edge2, 1 ];

        this.statusText.setText(
            `edge1: ${this.edge1.toFixed(2)}  edge2: ${this.edge2.toFixed(2)}  invert: ${this.threshold.invert ? 'ON' : 'OFF'}  |  Move X: threshold  |  Click/SPACE: invert  |  R: auto`
        );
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
