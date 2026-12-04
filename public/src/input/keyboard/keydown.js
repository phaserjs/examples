class Example extends Phaser.Scene
{
    BKey;
    rows = {};
    bHoldFrames = 0;
    stopped = false;

    create ()
    {
        this.bHoldFrames = 0;
        this.stopped = false;

        this.add.text(400, 22, 'Keyboard Listener Patterns in Phaser 4', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 50, 'Compare global events, key-specific events, Key.isDown polling, and stopListeners()', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        const specs = [
            { id: 'global', code: "keyboard.on('keydown')", prompt: 'Press any key', color: 0x38bdf8 },
            { id: 'a', code: "keyboard.on('keydown-A')", prompt: 'Press A', color: 0x4ade80 },
            { id: 'right', code: "keyboard.on('keyup-RIGHT')", prompt: 'Press & release RIGHT arrow', color: 0xfbbf24 },
            { id: 'b', code: "addKey('B') -> BKey.isDown", prompt: 'Hold B (polled in update)', color: 0xc084fc },
            { id: 's', code: "keyboard.on('keyup-S') -> stopListeners()", prompt: 'Press & release S to stop all listeners', color: 0xf87171 }
        ];

        for (let i = 0; i < specs.length; i++)
        {
            const s = specs[i];
            const y = 92 + i * 86;

            const bg = this.add.rectangle(400, y + 34, 712, 72, 0x161f30)
                .setStrokeStyle(1.5, s.color, 0.55);

            this.add.text(64, y + 12, s.code, {
                fontFamily: 'monospace',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#ffffff'
            });

            const status = this.add.text(64, y + 38, s.prompt, {
                fontFamily: 'monospace',
                fontSize: '12px',
                color: '#94a3b8'
            });

            const badge = this.add.text(736, y + 34, 'IDLE', {
                fontFamily: 'monospace',
                fontSize: '13px',
                fontStyle: 'bold',
                color: '#64748b'
            }).setOrigin(1, 0.5);

            this.rows[s.id] = { bg, status, badge, color: s.color, hits: 0 };
        }

        this.add.text(400, 558, 'Click canvas to focus  |  After pressing S, click canvas to restart listeners', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        //  1. Global event listener, catches all keys.
        this.input.keyboard.on('keydown', (event) =>
        {
            const row = this.rows.global;
            row.hits++;
            row.status.setText(`Last key: '${event.key}' (${event.code})`).setColor('#e2e8f0');
            row.badge.setText(`x${row.hits}`).setColor('#38bdf8');
            this.flashRow(row);
        });

        //  2. Hook to a specific key without creating a Key object.
        this.input.keyboard.on('keydown-A', () =>
        {
            const row = this.rows.a;
            row.hits++;
            row.status.setText('Hello from the A Key!').setColor('#86efac');
            row.badge.setText(`x${row.hits}`).setColor('#4ade80');
            this.flashRow(row);
        });

        //  3. Specific keyup event.
        this.input.keyboard.on('keyup-RIGHT', () =>
        {
            const row = this.rows.right;
            row.hits++;
            row.status.setText('RIGHT arrow released!').setColor('#fde68a');
            row.badge.setText(`x${row.hits}`).setColor('#fbbf24');
            this.flashRow(row);
        });

        //  4. Stop all keyboard listeners on S keyup.
        this.input.keyboard.on('keyup-S', () =>
        {
            this.stopped = true;
            const row = this.rows.s;
            row.status.setText('Keyboard Events Stopped — click canvas to restart').setColor('#fca5a5');
            row.badge.setText('STOPPED').setColor('#f87171');
            row.bg.setFillStyle(0x3b1520).setStrokeStyle(2, 0xf87171, 1);
            this.input.keyboard.stopListeners();
        });

        //  5. Key object polled directly in update().
        this.BKey = this.input.keyboard.addKey('B');

        this.input.on('pointerdown', () =>
        {
            if (this.stopped)
            {
                this.scene.restart();
            }
        });
    }

    flashRow (row)
    {
        row.bg.setFillStyle(0x21314d).setStrokeStyle(2, row.color, 1);
        this.time.delayedCall(180, () =>
        {
            if (!this.stopped)
            {
                row.bg.setFillStyle(0x161f30).setStrokeStyle(1.5, row.color, 0.55);
            }
        });
    }

    update ()
    {
        if (this.BKey.isDown)
        {
            this.bHoldFrames++;
            const row = this.rows.b;
            row.status.setText(`B is held down! Polled frames: ${this.bHoldFrames}`).setColor('#e9d5ff');
            row.badge.setText('DOWN').setColor('#c084fc');
            row.bg.setFillStyle(0x2b1d45).setStrokeStyle(2, 0xc084fc, 1);
        }
        else if (this.bHoldFrames > 0)
        {
            const row = this.rows.b;
            row.badge.setText('UP').setColor('#94a3b8');
            row.bg.setFillStyle(0x161f30).setStrokeStyle(1.5, 0xc084fc, 0.55);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f1624',
    parent: 'phaser-example',
    input: {
        queue: true
    },
    scene: Example
};

const game = new Phaser.Game(config);
