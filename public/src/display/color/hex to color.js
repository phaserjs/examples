class Example extends Phaser.Scene
{
    samples = [];
    swatchGfx;
    rowTexts = [];

    create ()
    {
        this.add.text(400, 22, 'Phaser.Display.Color.HexStringToColor()', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 50, 'Parses 3-digit and 6-digit CSS hex strings into Phaser Color objects', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.swatchGfx = this.add.graphics();

        this.samples = [
            '#ff00ff',
            '#0155dd',
            '#03f',
            '#FFAAEE',
            '#00e5a0',
            '#ff7b3a'
        ];

        for (let i = 0; i < this.samples.length; i++)
        {
            const y = 96 + i * 74;

            const inputText = this.add.text(190, y + 16, '', {
                fontFamily: 'monospace',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff'
            });

            const detailText = this.add.text(190, y + 40, '', {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#a8bfd6'
            });

            this.rowTexts.push({ inputText, detailText });
        }

        this.renderSamples();

        this.add.text(400, 566, 'Click or press SPACE to randomize the last 2 hex samples', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        const randomize = () =>
        {
            for (let i = 4; i < this.samples.length; i++)
            {
                const hex = '#' + Phaser.Math.Between(0x101010, 0xffffff).toString(16).padStart(6, '0');
                this.samples[i] = hex;
            }
            this.renderSamples();
        };

        this.input.on('pointerdown', randomize);
        this.input.keyboard.on('keydown-SPACE', randomize);
    }

    renderSamples ()
    {
        const g = this.swatchGfx;
        g.clear();

        for (let i = 0; i < this.samples.length; i++)
        {
            const hexStr = this.samples[i];
            const color = Phaser.Display.Color.HexStringToColor(hexStr);
            const y = 96 + i * 74;

            //  Card background.
            g.fillStyle(0x181f2e, 1);
            g.fillRoundedRect(48, y, 704, 62, 8);
            g.lineStyle(1, 0x2f3c54, 1);
            g.strokeRoundedRect(48, y, 704, 62, 8);

            //  Color swatch parsed from hex string.
            g.fillStyle(color.color, 1);
            g.fillRoundedRect(62, y + 9, 110, 44, 6);
            g.lineStyle(1, 0xffffff, 0.35);
            g.strokeRoundedRect(62, y + 9, 110, 44, 6);

            const hexInt = '0x' + color.color.toString(16).padStart(6, '0');
            this.rowTexts[i].inputText.setText(`HexStringToColor('${hexStr}')`);
            this.rowTexts[i].detailText.setText(
                `r: ${color.red}   g: ${color.green}   b: ${color.blue}   a: ${color.alpha}   |   int: ${hexInt}   |   ${color.rgba}`
            );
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
