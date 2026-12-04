class Example extends Phaser.Scene
{
    parallel;
    enabled = true;
    hero;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        const layer = this.add.layer();
        layer.add(this.add.image(400, 300, 'bg'));
        this.hero = this.add.image(400, 315, 'contra').setScale(1.3);
        layer.add(this.hero);

        //  ParallelFilters splits the image into TWO independent filter pipelines
        //  and blends them back together:
        //    bottom -> moody desaturated dark base
        //    top    -> bright threshold highlights blurred & shifted to vivid cyan
        layer.enableFilters();
        this.parallel = layer.filters.internal.addParallelFilters();

        this.parallel.bottom.addColorMatrix().colorMatrix.grayscale(0.95);
        this.parallel.bottom.addColorMatrix().colorMatrix.brightness(0.55);

        this.parallel.top.addThreshold(0.52, 0.95);
        this.parallel.top.addBlur(1, 3, 3, 2.2);
        this.parallel.top.addColorMatrix().colorMatrix.hue(190);

        this.parallel.blend.blendMode = Phaser.BlendModes.ADD;
        this.parallel.blend.amount = 1.65;

        this.add.text(400, 18, 'ParallelFilters: Noir Base + Glowing Cyan Highlights', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 562, '', {
            fontFamily: 'monospace',
            fontSize: '12.5px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#000000aa',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.updateStatus();

        const toggle = () =>
        {
            this.enabled = !this.enabled;
            this.parallel.active = this.enabled;
            this.updateStatus();
        };

        this.input.on('pointerdown', toggle);
        this.input.keyboard.on('keydown-SPACE', toggle);
    }

    updateStatus ()
    {
        this.statusText.setText(
            `ParallelFilters: ${this.enabled ? 'ON (bottom=Noir + top=Cyan Glow)' : 'OFF (Original)'}  |  Click / SPACE: toggle`
        );
    }

    update (time)
    {
        const t = time * 0.002;
        this.hero.y = 315 + Math.sin(t) * 12;
        if (this.enabled)
        {
            this.parallel.blend.amount = 1.45 + Math.sin(t * 1.4) * 0.45;
        }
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
