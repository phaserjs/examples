class Example extends Phaser.Scene
{
    wheel;
    cmFilter;
    swatchBox;
    barR;
    barG;
    barB;
    hexText;
    rgbText;
    hueAngle = 0;

    preload ()
    {
        this.load.image('wheel', 'assets/pics/color-wheel.png');
    }

    create ()
    {
        this.add.text(400, 18, 'Sampler Filter: Read Post-Filter GPU Color Live', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Sampler reads back the live hue-rotated GPU pixel at the crosshair every frame', {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Spinning + hue-cycling color wheel on the left (key out white square corners cleanly).
        this.wheel = this.add.image(240, 315, 'wheel').setScale(0.6);
        this.wheel.enableFilters();
        this.wheel.filters.internal.addKey({ color: 0xffffff, threshold: 0.08 });
        this.cmFilter = this.wheel.filters.internal.addColorMatrix();

        //  Add Sampler AFTER ColorMatrix so it captures the filtered GPU output!
        this.wheel.filters.internal.addSampler((color) =>
        {
            this.updateReadout(color);
        }, { x: 160, y: 200 });

        //  Crosshair marking the sampled point on the wheel.
        const pin = this.add.graphics();
        pin.lineStyle(2, 0xffffff, 0.95);
        pin.strokeCircle(172, 265, 12);
        pin.lineBetween(156, 265, 188, 265);
        pin.lineBetween(172, 249, 172, 281);

        //  Right-hand live sampled color readout panel.
        const panel = this.add.graphics();
        panel.fillStyle(0x161f30, 1);
        panel.fillRoundedRect(474, 108, 286, 404, 10);
        panel.lineStyle(1.5, 0x38bdf8, 0.75);
        panel.strokeRoundedRect(474, 108, 286, 404, 10);

        this.add.text(617, 134, 'SAMPLED GPU PIXEL', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5);

        this.swatchBox = this.add.rectangle(617, 224, 210, 114, 0xffffff)
            .setStrokeStyle(2, 0xffffff, 0.8);

        this.hexText = this.add.text(617, 312, '#ffffff', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.rgbText = this.add.text(617, 344, 'rgb(255, 255, 255)', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        //  RGB meter bars.
        const labels = [ 'R', 'G', 'B' ];
        const colors = [ 0xef4444, 0x22c55e, 0x3b82f6 ];
        const bars = [];

        for (let i = 0; i < 3; i++)
        {
            const by = 388 + i * 36;
            this.add.text(500, by, labels[i], {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0, 0.5);

            this.add.rectangle(624, by, 200, 16, 0x0f172a).setStrokeStyle(1, 0x334155);
            const bar = this.add.rectangle(526, by, 100, 12, colors[i]).setOrigin(0, 0.5);
            bars.push(bar);
        }

        this.barR = bars[0];
        this.barG = bars[1];
        this.barB = bars[2];

        this.add.text(400, 560, 'Sampler filters inspect post-shader colors directly from the WebGL framebuffer', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);
    }

    updateReadout (color)
    {
        if (!color || !this.swatchBox)
        {
            return;
        }

        const hex = '#' + color.color.toString(16).padStart(6, '0');
        this.swatchBox.setFillStyle(color.color, 1);
        this.hexText.setText(hex);
        this.rgbText.setText(`rgb(${color.red}, ${color.green}, ${color.blue})`);

        this.barR.setDisplaySize(Math.max(2, (color.red / 255) * 196), 12);
        this.barG.setDisplaySize(Math.max(2, (color.green / 255) * 196), 12);
        this.barB.setDisplaySize(Math.max(2, (color.blue / 255) * 196), 12);
    }

    update (time, delta)
    {
        this.hueAngle = (this.hueAngle + delta * 0.05) % 360;
        this.cmFilter.colorMatrix.hue(this.hueAngle, false);
        this.wheel.rotation += delta * 0.0004;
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
