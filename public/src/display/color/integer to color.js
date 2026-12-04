class Example extends Phaser.Scene
{
    sets = [];
    setIndex = 0;
    swatchGfx;
    rowTexts = [];
    bannerText;

    create ()
    {
        this.sets = [
            {
                label: 'Warm Cream — all 4 formats equal rgb(255, 238, 221)',
                entries: [
                    { code: '0xffeedd', value: 0xffeedd },
                    { code: "'#ffeedd'", value: '#ffeedd' },
                    { code: "'#fed'", value: '#fed' },
                    { code: "'rgb(255, 238, 221)'", value: 'rgb(255, 238, 221)' }
                ]
            },
            {
                label: 'Electric Cyan — all 4 formats equal rgb(51, 204, 255)',
                entries: [
                    { code: '0x33ccff', value: 0x33ccff },
                    { code: "'#33ccff'", value: '#33ccff' },
                    { code: "'#3cf'", value: '#3cf' },
                    { code: "'rgb(51, 204, 255)'", value: 'rgb(51, 204, 255)' }
                ]
            },
            {
                label: 'Neon Coral — all 4 formats equal rgb(255, 102, 136)',
                entries: [
                    { code: '0xff6688', value: 0xff6688 },
                    { code: "'#ff6688'", value: '#ff6688' },
                    { code: "'#f68'", value: '#f68' },
                    { code: "'rgb(255, 102, 136)'", value: 'rgb(255, 102, 136)' }
                ]
            }
        ];

        this.add.text(400, 22, 'Phaser.Display.Color.ValueToColor()', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.bannerText = this.add.text(400, 52, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ffd166'
        }).setOrigin(0.5, 0);

        this.swatchGfx = this.add.graphics();

        for (let i = 0; i < 4; i++)
        {
            const y = 96 + i * 108;

            const titleText = this.add.text(220, y + 22, '', {
                fontFamily: 'monospace',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff'
            });

            const parsedText = this.add.text(220, y + 54, '', {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#a8bfd6'
            });

            this.rowTexts.push({ titleText, parsedText });
        }

        this.renderSet();

        this.add.text(400, 562, 'Click or press SPACE to cycle color sets', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        const nextSet = () =>
        {
            this.setIndex = (this.setIndex + 1) % this.sets.length;
            this.renderSet();
        };

        this.input.on('pointerdown', nextSet);
        this.input.keyboard.on('keydown-SPACE', nextSet);
    }

    renderSet ()
    {
        const set = this.sets[this.setIndex];
        this.bannerText.setText(set.label);

        const g = this.swatchGfx;
        g.clear();

        for (let i = 0; i < set.entries.length; i++)
        {
            const entry = set.entries[i];
            const color = Phaser.Display.Color.ValueToColor(entry.value);
            const y = 96 + i * 108;

            g.fillStyle(0x181f2e, 1);
            g.fillRoundedRect(48, y, 704, 92, 10);
            g.lineStyle(1, 0x2f3c54, 1);
            g.strokeRoundedRect(48, y, 704, 92, 10);

            g.fillStyle(color.color, 1);
            g.fillRoundedRect(64, y + 14, 136, 64, 8);
            g.lineStyle(1, 0xffffff, 0.35);
            g.strokeRoundedRect(64, y + 14, 136, 64, 8);

            const hexInt = '0x' + color.color.toString(16).padStart(6, '0');
            this.rowTexts[i].titleText.setText(`ValueToColor(${entry.code})`);
            this.rowTexts[i].parsedText.setText(
                `r: ${color.red}   g: ${color.green}   b: ${color.blue}   a: ${color.alpha}   |   int: ${hexInt}`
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
