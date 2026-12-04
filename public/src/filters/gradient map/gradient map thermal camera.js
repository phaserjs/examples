class Example extends Phaser.Scene
{
    gradFilter;
    ramps = [];
    rampIndex = 0;
    hero;
    statusText;

    preload ()
    {
        this.load.image('bg', 'assets/pics/ra-einstein.png');
        this.load.image('contra', 'assets/pics/contra3.png');
    }

    create ()
    {
        this.ramps = [
            {
                name: 'Thermal Infrared Camera',
                ramp: [
                    { colorStart: 0x050038, colorEnd: 0x6a00a8, size: 0.28 },
                    { colorStart: 0x6a00a8, colorEnd: 0xe13342, size: 0.28 },
                    { colorStart: 0xe13342, colorEnd: 0xfca636, size: 0.24 },
                    { colorStart: 0xfca636, colorEnd: 0xffffd8, size: 0.20 }
                ]
            },
            {
                name: 'Retro Pocket LCD Green',
                ramp: [
                    { colorStart: 0x0f380f, colorEnd: 0x306230, size: 0.34 },
                    { colorStart: 0x306230, colorEnd: 0x8bac0f, size: 0.33 },
                    { colorStart: 0x8bac0f, colorEnd: 0x9bbc0f, size: 0.33 }
                ]
            },
            {
                name: 'Synthwave Neon',
                ramp: [
                    { colorStart: 0x090426, colorEnd: 0x241663, size: 0.30 },
                    { colorStart: 0x241663, colorEnd: 0xff2a85, size: 0.35 },
                    { colorStart: 0xff2a85, colorEnd: 0x38f9ff, size: 0.35 }
                ]
            }
        ];

        //  Left side: original unfiltered artwork; Right side: GradientMap filtered artwork!
        this.add.image(210, 315, 'bg').setDisplaySize(340, 320);
        this.add.image(210, 325, 'contra').setScale(0.9);
        this.add.text(210, 496, 'ORIGINAL', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#94a3b8'
        }).setOrigin(0.5);

        const mappedLayer = this.add.layer();
        mappedLayer.add(this.add.image(590, 315, 'bg').setDisplaySize(340, 320));
        this.hero = this.add.image(590, 325, 'contra').setScale(0.9);
        mappedLayer.add(this.hero);

        mappedLayer.enableFilters();
        this.gradFilter = mappedLayer.filters.internal.addGradientMap({
            ramp: this.ramps[0].ramp
        });
        this.mappedLayer = mappedLayer;

        this.add.text(590, 496, 'GRADIENT MAP FILTER', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 18, 'GradientMap Filter: Thermal & Palette Remapping', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.statusText = this.add.text(400, 558, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.updateStatus();

        const nextRamp = () =>
        {
            this.rampIndex = (this.rampIndex + 1) % this.ramps.length;
            this.mappedLayer.filters.internal.remove(this.gradFilter);
            this.gradFilter = this.mappedLayer.filters.internal.addGradientMap({
                ramp: this.ramps[this.rampIndex].ramp
            });
            this.updateStatus();
        };

        this.input.on('pointerdown', nextRamp);
        this.input.keyboard.on('keydown-SPACE', nextRamp);
    }

    updateStatus ()
    {
        const r = this.ramps[this.rampIndex];
        this.statusText.setText(
            `Ramp ${this.rampIndex + 1}/${this.ramps.length}: ${r.name}  |  Click or press SPACE to cycle ramps`
        );
    }

    update (time)
    {
        this.hero.y = 325 + Math.sin(time * 0.0025) * 10;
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
