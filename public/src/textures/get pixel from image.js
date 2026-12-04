class Example extends Phaser.Scene
{
    wheelX = 40;
    wheelY = 92;
    wheelScale = 0.72;
    liveSwatch;
    liveText;
    pinGfx;

    preload ()
    {
        this.load.image('wheel', 'assets/pics/color-wheel.png');
    }

    create ()
    {
        this.add.text(400, 18, 'TextureManager.getPixel() — Live & Preset Sampling', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 44, 'Move the pointer over the color wheel to sample any pixel via this.textures.getPixel(x, y, key)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const wheel = this.add.image(this.wheelX, this.wheelY, 'wheel')
            .setOrigin(0)
            .setScale(this.wheelScale);

        const presets = [
            { x: 0, y: 0 },
            { x: 140, y: 170 },
            { x: 412, y: 300 },
            { x: 100, y: 420 },
            { x: 520, y: 260 }
        ];

        const g = this.add.graphics();
        this.pinGfx = this.add.graphics();

        //  Right panel: preset sampled pixels.
        g.fillStyle(0x161d2b, 1);
        g.fillRoundedRect(468, 86, 304, 344, 10);
        g.lineStyle(1, 0x2f3c54, 1);
        g.strokeRoundedRect(468, 86, 304, 344, 10);

        this.add.text(620, 102, 'PRESET getPixel() SAMPLES', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5, 0);

        for (let i = 0; i < presets.length; i++)
        {
            const pt = presets[i];
            const color = this.textures.getPixel(pt.x, pt.y, 'wheel');
            const rowY = 132 + i * 56;

            //  Draw marker pin on the wheel image.
            const wx = this.wheelX + pt.x * this.wheelScale;
            const wy = this.wheelY + pt.y * this.wheelScale;
            g.fillStyle(0x000000, 0.85);
            g.fillCircle(wx, wy, 10);
            g.fillStyle(color.color, 1);
            g.fillCircle(wx, wy, 7);
            g.lineStyle(2, 0xffffff, 1);
            g.strokeCircle(wx, wy, 10);

            this.add.text(wx + 12, wy - 7, String(i + 1), {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#ffffff',
                backgroundColor: '#000000',
                padding: { x: 3, y: 1 }
            });

            //  Swatch & hex readout in panel.
            g.fillStyle(color.color, color.alphaGL);
            g.fillRoundedRect(484, rowY, 44, 38, 6);
            g.lineStyle(1, 0xffffff, 0.4);
            g.strokeRoundedRect(484, rowY, 44, 38, 6);

            const hex = '#' + color.color.toString(16).padStart(6, '0');
            this.add.text(540, rowY + 3, `#${i + 1}  (${pt.x}, ${pt.y})  ${hex}`, {
                fontFamily: 'monospace',
                fontSize: '12px',
                fontStyle: 'bold',
                color: '#ffffff'
            });
            this.add.text(540, rowY + 21, `rgb(${color.red}, ${color.green}, ${color.blue})`, {
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#9bb3cc'
            });
        }

        //  Live pointer sample card at bottom right.
        g.fillStyle(0x161d2b, 1);
        g.fillRoundedRect(468, 446, 304, 114, 10);
        g.lineStyle(1.5, 0x38bdf8, 0.8);
        g.strokeRoundedRect(468, 446, 304, 114, 10);

        this.add.text(620, 460, 'LIVE POINTER PIXEL', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5, 0);

        this.liveSwatch = this.add.rectangle(518, 514, 62, 54, 0x43bed8).setStrokeStyle(1, 0xffffff);
        this.liveText = this.add.text(562, 488, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffffff',
            lineSpacing: 5
        });

        this.sampleAt(412, 300);

        const texW = wheel.width;
        const texH = wheel.height;

        this.input.on('pointermove', (pointer) =>
        {
            const tx = Math.floor((pointer.x - this.wheelX) / this.wheelScale);
            const ty = Math.floor((pointer.y - this.wheelY) / this.wheelScale);

            if (tx >= 0 && tx < texW && ty >= 0 && ty < texH)
            {
                this.sampleAt(tx, ty);
            }
        });
    }

    sampleAt (tx, ty)
    {
        const color = this.textures.getPixel(tx, ty, 'wheel');
        if (!color)
        {
            return;
        }

        const hex = '#' + color.color.toString(16).padStart(6, '0');
        this.liveSwatch.setFillStyle(color.color, color.alphaGL);
        this.liveText.setText([
            `pos : (${tx}, ${ty})`,
            `hex : ${hex}`,
            `rgba: ${color.red},${color.green},${color.blue},${color.alpha}`
        ]);

        const wx = this.wheelX + tx * this.wheelScale;
        const wy = this.wheelY + ty * this.wheelScale;
        this.pinGfx.clear();
        this.pinGfx.lineStyle(2, 0x38bdf8, 1);
        this.pinGfx.strokeCircle(wx, wy, 12);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#101521',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
