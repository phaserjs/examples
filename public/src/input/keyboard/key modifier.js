class Example extends Phaser.Scene
{
    cards = [];
    lastResultText;

    create ()
    {
        this.add.text(400, 26, 'Keyboard Modifiers: keydown-A + Shift / Ctrl / Alt', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 54, 'Press A by itself, or hold SHIFT / CTRL / ALT while pressing A', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const specs = [
            { id: 'none', title: 'A', subtitle: 'No Modifier', color: 0x38bdf8, hex: '#38bdf8' },
            { id: 'shift', title: 'SHIFT + A', subtitle: 'event.shiftKey', color: 0x4ade80, hex: '#4ade80' },
            { id: 'ctrl', title: 'CTRL + A', subtitle: 'event.ctrlKey', color: 0xfbbf24, hex: '#fbbf24' },
            { id: 'alt', title: 'ALT + A', subtitle: 'event.altKey', color: 0xc084fc, hex: '#c084fc' }
        ];

        const cols = 2;
        const cardW = 336;
        const cardH = 164;
        const gapX = 28;
        const gapY = 24;
        const startX = (800 - (cols * cardW + gapX)) * 0.5;
        const startY = 104;

        for (let i = 0; i < specs.length; i++)
        {
            const spec = specs[i];
            const col = i % cols;
            const row = Math.floor(i / cols);
            const cx = startX + col * (cardW + gapX) + cardW * 0.5;
            const cy = startY + row * (cardH + gapY) + cardH * 0.5;

            const bg = this.add.rectangle(cx, cy, cardW, cardH, 0x161f30)
                .setStrokeStyle(2, spec.color, 0.55);

            this.add.text(cx, cy - 42, spec.title, {
                fontFamily: 'monospace',
                fontSize: '26px',
                fontStyle: 'bold',
                color: spec.hex
            }).setOrigin(0.5);

            this.add.text(cx, cy + 2, spec.subtitle, {
                fontFamily: 'monospace',
                fontSize: '13px',
                color: '#9bb3cc'
            }).setOrigin(0.5);

            const countText = this.add.text(cx, cy + 44, 'Hits: 0', {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#e2e8f0'
            }).setOrigin(0.5);

            this.cards.push({ id: spec.id, spec, bg, countText, hits: 0 });
        }

        this.lastResultText = this.add.text(400, 514, 'Waiting for A key...', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5);

        this.add.text(400, 560, 'Click canvas to focus, then press A, Shift+A, Ctrl+A, or Alt+A', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-A', (event) =>
        {
            if (event.ctrlKey)
            {
                this.triggerCard('ctrl', 'A + CTRL');
            }
            else if (event.altKey)
            {
                this.triggerCard('alt', 'A + ALT');
            }
            else if (event.shiftKey)
            {
                this.triggerCard('shift', 'A + SHIFT');
            }
            else
            {
                this.triggerCard('none', 'A without modifier');
            }
        });
    }

    triggerCard (id, label)
    {
        this.lastResultText.setText('Detected: ' + label);

        for (let i = 0; i < this.cards.length; i++)
        {
            const card = this.cards[i];
            if (card.id === id)
            {
                card.hits++;
                card.countText.setText('Hits: ' + card.hits);
                card.bg.setFillStyle(0x24344f).setStrokeStyle(3, card.spec.color, 1);

                this.tweens.killTweensOf(card.bg);
                card.bg.setScale(1.04);
                this.tweens.add({
                    targets: card.bg,
                    scale: 1,
                    duration: 180,
                    ease: 'Quad.easeOut'
                });
            }
            else
            {
                card.bg.setFillStyle(0x161f30).setStrokeStyle(2, card.spec.color, 0.45);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f1624',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
