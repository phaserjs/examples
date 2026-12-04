class Example extends Phaser.Scene
{
    create ()
    {
        this.add.text(400, 22, 'Phaser.Display.Color.RGBStringToColor()', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 50, 'Parses rgb() / rgba() CSS strings — automatically clamps out-of-range channels', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const samples = [
            { str: 'rgb(255, 155, 55)', note: 'Standard opaque RGB' },
            { str: 'rgba(255, 155, 55, 0.5)', note: '50% alpha (checkerboard visible behind)' },
            { str: 'rgba(345, 50, 100, 2.5)', note: 'Clamps 345 -> 255 and alpha 2.5 -> 255' },
            { str: 'rgb(50, -50, 50)', note: 'Negative channel falls back cleanly' },
            { str: 'RGB(255, 0, 255)', note: 'Case-insensitive RGB() prefix' }
        ];

        const g = this.add.graphics();

        for (let i = 0; i < samples.length; i++)
        {
            const item = samples[i];
            const color = Phaser.Display.Color.RGBStringToColor(item.str);
            const y = 88 + i * 94;

            //  Card background.
            g.fillStyle(0x181f2e, 1);
            g.fillRoundedRect(44, y, 712, 80, 8);
            g.lineStyle(1, 0x2f3c54, 1);
            g.strokeRoundedRect(44, y, 712, 80, 8);

            //  Checkerboard behind swatch so alpha transparency is clearly visible.
            const sx = 58;
            const sy = y + 12;
            const sw = 120;
            const sh = 56;
            const cell = 10;

            for (let cy = 0; cy < sh; cy += cell)
            {
                for (let cx = 0; cx < sw; cx += cell)
                {
                    const even = (((cx / cell) + (cy / cell)) % 2) === 0;
                    g.fillStyle(even ? 0x3a4254 : 0x232936, 1);
                    g.fillRect(sx + cx, sy + cy, Math.min(cell, sw - cx), Math.min(cell, sh - cy));
                }
            }

            //  Parsed color swatch respecting alphaGL.
            g.fillStyle(color.color, color.alphaGL);
            g.fillRect(sx, sy, sw, sh);
            g.lineStyle(1, 0xffffff, 0.4);
            g.strokeRect(sx, sy, sw, sh);

            this.add.text(196, y + 12, `RGBStringToColor('${item.str}')`, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#ffffff'
            });

            this.add.text(196, y + 36, `r: ${color.red}   g: ${color.green}   b: ${color.blue}   a: ${color.alpha}   |   ${color.rgba}`, {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#ffd166'
            });

            this.add.text(196, y + 56, item.note, {
                fontFamily: 'monospace',
                fontSize: '11px',
                color: '#8ca5be'
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101521',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
