class Example extends Phaser.Scene
{
    keyCapBg;
    keyCapText;
    detailText;
    logText;
    history = [];
    modPills = {};

    create ()
    {
        this.add.text(400, 24, 'Global Keyboard Event: input.keyboard.on("keydown")', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 52, 'Captures every keydown event on the page — press any key to inspect its KeyboardEvent', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        //  Left card: live active keycap + modifiers.
        const g = this.add.graphics();
        g.fillStyle(0x161f30, 1);
        g.fillRoundedRect(44, 92, 340, 444, 10);
        g.lineStyle(1.5, 0x38bdf8, 0.75);
        g.strokeRoundedRect(44, 92, 340, 444, 10);

        //  Right card: scrolling event log.
        g.fillStyle(0x161f30, 1);
        g.fillRoundedRect(408, 92, 348, 444, 10);
        g.lineStyle(1, 0x2f3f5c, 1);
        g.strokeRoundedRect(408, 92, 348, 444, 10);

        this.add.text(214, 114, 'LAST KEY PRESSED', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setOrigin(0.5, 0);

        this.keyCapBg = this.add.rectangle(214, 218, 220, 112, 0x1e293b)
            .setStrokeStyle(3, 0x38bdf8);
        this.keyCapText = this.add.text(214, 218, 'ANY KEY', {
            fontFamily: 'monospace',
            fontSize: '28px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setOrigin(0.5);

        const mods = [ 'SHIFT', 'CTRL', 'ALT', 'META' ];
        for (let i = 0; i < mods.length; i++)
        {
            const mx = 100 + i * 76;
            const bg = this.add.rectangle(mx, 310, 66, 28, 0x1e293b).setStrokeStyle(1, 0x3b4d6b);
            const txt = this.add.text(mx, 310, mods[i], {
                fontFamily: 'monospace',
                fontSize: '11px',
                fontStyle: 'bold',
                color: '#64748b'
            }).setOrigin(0.5);
            this.modPills[mods[i]] = { bg, txt };
        }

        this.detailText = this.add.text(72, 356, [
            'event.key     : (waiting)',
            'event.code    : -',
            'event.keyCode : -',
            'event.repeat  : -'
        ], {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#cbd5e1',
            lineSpacing: 12
        });

        this.add.text(582, 114, 'RECENT KEYDOWN EVENTS', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0.5, 0);

        this.logText = this.add.text(428, 148, 'Press any key on your keyboard\nto populate the live event log...', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8',
            lineSpacing: 10
        });

        this.add.text(400, 566, 'Click canvas to focus and press keys (letters, arrows, Space, Shift, Ctrl, Alt)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        //  Receives every single keydown event, regardless of origin or key.
        this.input.keyboard.on('keydown', (event) =>
        {
            const displayKey = event.key === ' ' ? 'SPACE' : event.key;
            this.keyCapText.setText(displayKey.length > 9 ? displayKey.slice(0, 9) : displayKey);
            this.keyCapBg.setFillStyle(0x0c4a6e);

            this.setMod('SHIFT', event.shiftKey);
            this.setMod('CTRL', event.ctrlKey);
            this.setMod('ALT', event.altKey);
            this.setMod('META', event.metaKey);

            this.detailText.setText([
                `event.key     : '${event.key}'`,
                `event.code    : ${event.code}`,
                `event.keyCode : ${event.keyCode}`,
                `event.repeat  : ${event.repeat}`
            ]);

            this.history.unshift(`${String(event.keyCode).padStart(3)} | ${event.code.padEnd(14)} | '${displayKey}'`);
            if (this.history.length > 15)
            {
                this.history.pop();
            }

            this.logText.setText(this.history).setColor('#e2e8f0');
        });
    }

    setMod (name, active)
    {
        const pill = this.modPills[name];
        if (active)
        {
            pill.bg.setFillStyle(0x14532d).setStrokeStyle(1, 0x4ade80);
            pill.txt.setColor('#86efac');
        }
        else
        {
            pill.bg.setFillStyle(0x1e293b).setStrokeStyle(1, 0x3b4d6b);
            pill.txt.setColor('#64748b');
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
