class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stone', 'assets/skies/darkstone.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'stone').setTint(0x475569);

        //  Title
        this.add.text(400, 26, 'Completion Percentage', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left panel: 6x4 Metroidvania World Map (24 rooms)
        this.add.rectangle(262, 276, 444, 344, 0x0b1120, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.text(262, 124, 'WORLD MAP — CLICK ROOMS TO EXPLORE', {
            font: 'bold 13px Arial',
            fill: '#38bdf8'
        }).setOrigin(0.5);

        //  Right panel: Completion Tracker Summary
        this.add.rectangle(630, 276, 258, 344, 0x0b1120, 0.92).setStrokeStyle(2, 0x334155);
        this.add.text(630, 130, 'TOTAL COMPLETION', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        this.pctText = this.add.text(630, 182, '50%', {
            font: 'bold 54px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.roomsText = this.add.text(630, 232, '12 / 24 ROOMS', { font: 'bold 15px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        this.relicsText = this.add.text(630, 264, 'RELICS: 3 / 6', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.secretsText = this.add.text(630, 292, 'SECRETS: 2 / 4', { font: 'bold 14px Arial', fill: '#c084fc' }).setOrigin(0.5);

        //  Action buttons in right panel
        const makeBtn = (x, y, label, fill, cb) =>
        {
            const b = this.add.rectangle(x, y, 206, 34, fill, 0.95)
                .setStrokeStyle(2, 0xe2e8f0)
                .setInteractive({ useHandCursor: true });
            const t = this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            b.on('pointerdown', cb);
            return { b, t };
        };

        this.autoBtn = makeBtn(630, 352, 'AUTO-EXPLORE: ON', 0x0284c7, () =>
        {
            this.autoDemo = !this.autoDemo;
            this.autoBtn.t.setText(this.autoDemo ? 'AUTO-EXPLORE: ON' : 'AUTO-EXPLORE: OFF');
            this.autoBtn.b.setFillStyle(this.autoDemo ? 0x0284c7 : 0x334155);
        });

        makeBtn(630, 400, 'RESET MAP', 0x334155, () =>
        {
            this.autoDemo = false;
            this.autoBtn.t.setText('AUTO-EXPLORE: OFF');
            this.autoBtn.b.setFillStyle(0x334155);
            this.clearAllRooms();
        });

        //  Master progress bar below both panels
        this.add.rectangle(400, 496, 720, 54, 0x0b1120, 0.92).setStrokeStyle(2, 0x334155);
        this.add.text(64, 480, 'MASTER PROGRESS', { font: 'bold 12px Arial', fill: '#94a3b8' });
        this.barLabel = this.add.text(736, 480, '12 / 24', { font: 'bold 12px Arial', fill: '#4ade80' }).setOrigin(1, 0);
        this.add.image(400, 507, 'darkui', 'track-empty').setDisplaySize(674, 16);
        this.progressFill = this.add.image(63, 507, 'darkui', 'track-rainbow').setOrigin(0, 0.5).setDisplaySize(337, 16);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'green', 'yellow', 'white' ],
            speed: { min: 50, max: 160 },
            lifespan: 450,
            scale: { start: 0.32, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Build 6x4 rooms with special relic and secret room markers
        this.relicIndices = new Set([ 2, 5, 10, 14, 19, 23 ]);
        this.secretIndices = new Set([ 7, 12, 17, 21 ]);

        this.rooms = [];

        for (let r = 0; r < 4; r++)
        {
            for (let c = 0; c < 6; c++)
            {
                const idx = r * 6 + c;
                const x = 92 + c * 68;
                const y = 176 + r * 68;
                const isRelic = this.relicIndices.has(idx);
                const isSecret = this.secretIndices.has(idx);

                const tile = this.add.rectangle(x, y, 58, 58, 0x1e293b)
                    .setStrokeStyle(2, 0x334155)
                    .setInteractive({ useHandCursor: true });

                const qMark = this.add.text(x, y, '?', { font: 'bold 20px Arial', fill: '#475569' }).setOrigin(0.5);
                let icon = null;
                if (isRelic)
                {
                    icon = this.add.image(x, y, 'diamond')
                        .setScale(1.0)
                        .setTint(idx % 2 === 0 ? 0xffffff : 0xfde047)
                        .setVisible(false);
                }
                else if (isSecret)
                {
                    icon = this.add.image(x, y, 'star')
                        .setScale(0.32).setVisible(false);
                }

                const room = { idx, x, y, tile, qMark, icon, isRelic, isSecret, found: false };
                tile.on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.autoBtn.t.setText('AUTO-EXPLORE: OFF');
                    this.autoBtn.b.setFillStyle(0x334155);
                    this.setRoomFound(room, !room.found, true);
                });
                this.rooms.push(room);
            }
        }

        //  Player cursor beacon on latest discovered room
        this.beacon = this.add.circle(92, 176, 8, 0xfde047).setStrokeStyle(2, 0xffffff);
        this.tweens.add({ targets: this.beacon, scale: { from: 0.85, to: 1.35 }, duration: 480, yoyo: true, repeat: -1 });

        //  Pre-explore first 12 rooms (50%) so thumbnail looks rich immediately
        for (let i = 0; i < 12; i++)
        {
            this.setRoomFound(this.rooms[i], true, false);
        }
        this.autoDemo = true;
        this.demoTimer = 0;

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Room Tile to Discover or Hide It  |  Reach 100% Completion Across Map, Relics & Secrets', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    clearAllRooms ()
    {
        for (const room of this.rooms)
        {
            this.setRoomFound(room, false, false);
        }
        this.beacon.setVisible(false);
    }

    setRoomFound (room, found, animate)
    {
        room.found = found;
        if (found)
        {
            const fill = room.isSecret ? 0x581c87 : (room.isRelic ? 0x0e7490 : 0x15803d);
            const stroke = room.isSecret ? 0xc084fc : (room.isRelic ? 0x38bdf8 : 0x4ade80);
            room.tile.setFillStyle(fill).setStrokeStyle(2, stroke);
            room.qMark.setVisible(false);
            if (room.icon) room.icon.setVisible(true);
            this.beacon.setPosition(room.x, room.y).setVisible(true);
            if (animate)
            {
                this.sparks.explode(14, room.x, room.y);
            }
        }
        else
        {
            room.tile.setFillStyle(0x1e293b).setStrokeStyle(2, 0x334155);
            room.qMark.setVisible(true);
            if (room.icon) room.icon.setVisible(false);
        }
        this.refreshTotals();
    }

    refreshTotals ()
    {
        const foundCount = this.rooms.filter((r) => r.found).length;
        const relicCount = this.rooms.filter((r) => r.found && r.isRelic).length;
        const secretCount = this.rooms.filter((r) => r.found && r.isSecret).length;
        const pct = Math.round((foundCount / this.rooms.length) * 100);

        this.pctText.setText(`${pct}%`).setColor(pct === 100 ? '#fde047' : '#4ade80');
        this.roomsText.setText(`${foundCount} / 24 ROOMS`);
        this.relicsText.setText(`RELICS: ${relicCount} / 6`);
        this.secretsText.setText(`SECRETS: ${secretCount} / 4`);
        this.barLabel.setText(`${foundCount} / 24 (${pct}%)`);
        this.progressFill.setDisplaySize(Math.max(4, 674 * (foundCount / this.rooms.length)), 16);
    }

    update (time, delta)
    {
        if (!this.autoDemo)
        {
            return;
        }

        this.demoTimer += delta;
        if (this.demoTimer >= 420)
        {
            this.demoTimer = 0;
            const next = this.rooms.find((r) => !r.found);
            if (next)
            {
                this.setRoomFound(next, true, true);
            }
            else
            {
                this.clearAllRooms();
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
