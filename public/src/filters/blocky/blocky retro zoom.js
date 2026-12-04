class Example extends Phaser.Scene
{
    blocky;
    autoWave = true;
    sizes = [ 1, 4, 8, 12, 16, 24 ];
    sizeIndex = 2;
    statusText;

    preload ()
    {
        this.load.image('pic', 'assets/pics/ra-einstein.png');
    }

    create ()
    {
        const pic = this.add.image(400, 300, 'pic').setScale(1.1);
        pic.enableFilters();
        this.blocky = pic.filters.internal.addBlocky({ size: { x: 8, y: 8 } });

        this.add.text(400, 20, 'Blocky Filter: Retro Mosaic Pixel Transition', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 560, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#000000aa',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        const stepSize = () =>
        {
            this.autoWave = false;
            this.sizeIndex = (this.sizeIndex + 1) % this.sizes.length;
            const s = this.sizes[this.sizeIndex];
            this.blocky.size.x = s;
            this.blocky.size.y = s;
        };

        this.input.on('pointerdown', stepSize);
        this.input.keyboard.on('keydown-SPACE', stepSize);
        this.input.keyboard.on('keydown-R', () => { this.autoWave = true; });
    }

    update (time)
    {
        if (this.autoWave)
        {
            const s = Math.max(1, Math.round(1 + (0.5 + 0.5 * Math.sin(time * 0.0022)) * 22));
            this.blocky.size.x = s;
            this.blocky.size.y = s;
        }

        const cur = Math.round(this.blocky.size.x);
        this.statusText.setText(
            `Block Size: ${cur}x${cur}px  |  Click / SPACE: step preset  |  R: auto mosaic wave`
        );
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#101624',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
