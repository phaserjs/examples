class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('stone', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'stone').setTint(0x334155);

        //  Title
        this.add.text(400, 26, 'Hot Seat', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.players = [
            { id: 'P1', name: 'P1 WARRIOR', frame: 'hero-warrior', color: 0xfbbf24, hex: '#fbbf24', tiles: 1 },
            { id: 'P2', name: 'P2 MAGE', frame: 'hero-mage', color: 0x38bdf8, hex: '#38bdf8', tiles: 1 },
            { id: 'P3', name: 'P3 RANGER', frame: 'hero-ranger', color: 0x4ade80, hex: '#4ade80', tiles: 0 }
        ];
        this.turnIdx = 0;
        this.autoDemo = true;
        this.demoTimer = 0;

        //  Shared Computer / Device Monitor in Center
        this.add.rectangle(400, 304, 28, 28, 0x475569);
        this.add.rectangle(400, 318, 130, 10, 0x64748b);
        this.monitorFrame = this.add.rectangle(400, 182, 430, 218, 0x0b1120, 0.96).setStrokeStyle(4, 0xfbbf24);
        this.screenHeader = this.add.text(400, 94, 'SHARED SCREEN  —  P1 WARRIOR TURN', {
            font: 'bold 16px Arial',
            fill: '#fbbf24'
        }).setOrigin(0.5);

        //  Interactive 3x3 territory grid inside the shared screen
        this.cells = [];
        for (let r = 0; r < 3; r++)
        {
            for (let c = 0; c < 3; c++)
            {
                const cx = 310 + c * 90;
                const cy = 138 + r * 48;
                const rect = this.add.rectangle(cx, cy, 78, 38, 0x1e293b)
                    .setStrokeStyle(2, 0x475569)
                    .setInteractive({ useHandCursor: true });
                const lbl = this.add.text(cx, cy, 'CLAIM', { font: 'bold 12px Arial', fill: '#64748b' }).setOrigin(0.5);
                const cell = { rect, lbl, owner: -1, x: cx, y: cy };
                rect.on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.claimCell(cell);
                });
                this.cells.push(cell);
            }
        }

        //  Seed 2 claimed tiles so an ongoing multiplayer game is visible immediately
        this.setCellOwner(this.cells[0], 0);
        this.setCellOwner(this.cells[8], 1);

        //  Hot Seat chair pedestal directly in front of the shared monitor
        this.seatGlow = this.add.ellipse(400, 502, 174, 42, 0xfbbf24, 0.24);
        this.add.rectangle(400, 500, 152, 20, 0x1e293b).setStrokeStyle(2, 0x94a3b8);
        this.add.text(400, 526, 'THE HOT SEAT (ACTIVE PLAYER)', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0.5);

        //  Waiting benches on left & right
        this.add.text(135, 526, 'WAITING QUEUE', { font: 'bold 12px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.add.text(665, 526, 'NEXT UP', { font: 'bold 12px Arial', fill: '#94a3b8' }).setOrigin(0.5);

        //  3 Player avatars that physically swap into the Hot Seat
        this.avatars = this.players.map((p) =>
        {
            const cont = this.add.container(400, 448);
            const ring = this.add.circle(0, 10, 44, p.color, 0.16).setStrokeStyle(2, p.color);
            const sprite = this.add.image(0, 2, 'monsters', p.frame).setScale(0.6);
            const tag = this.add.text(0, -54, p.id, {
                font: 'bold 13px Arial',
                fill: p.hex,
                backgroundColor: '#0f172a',
                padding: { x: 6, y: 2 }
            }).setOrigin(0.5);
            cont.add([ ring, sprite, tag ]);
            cont.ring = ring;
            cont.tag = tag;
            return cont;
        });

        this.passToast = this.add.text(400, 344, 'CLICK A TILE ON SCREEN OR PASS SEAT', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0',
            backgroundColor: '#0f172a',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        //  Pass Seat Button
        const passBtn = this.add.rectangle(692, 182, 126, 46, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(692, 182, 'PASS SEAT\n(SPACE)', { font: 'bold 13px Arial', fill: '#ffffff', align: 'center' }).setOrigin(0.5);
        passBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.passSeat();
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'green' ],
            speed: { min: 40, max: 140 },
            lifespan: 360,
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.positionSeats(true);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Any Tile on the Shared Monitor to Take a Turn & Swap Seats  |  SPACE to Pass the Hot Seat', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    setCellOwner (cell, idx)
    {
        cell.owner = idx;
        const p = this.players[idx];
        cell.rect.setFillStyle(p.color, 0.28).setStrokeStyle(2, p.color);
        cell.lbl.setText(p.id).setColor(p.hex);
    }

    claimCell (cell)
    {
        if (cell.owner !== -1)
        {
            return;
        }
        this.setCellOwner(cell, this.turnIdx);
        this.sparks.explode(12, cell.x, cell.y);

        //  Reset board once all 9 cells are claimed
        if (this.cells.every((c) => c.owner !== -1))
        {
            this.time.delayedCall(600, () =>
            {
                for (const c of this.cells)
                {
                    c.owner = -1;
                    c.rect.setFillStyle(0x1e293b, 1).setStrokeStyle(2, 0x475569);
                    c.lbl.setText('CLAIM').setColor('#64748b');
                }
            });
        }
        this.passSeat();
    }

    passSeat ()
    {
        this.turnIdx = (this.turnIdx + 1) % this.players.length;
        const p = this.players[this.turnIdx];
        this.passToast.setText(`↻ SWAP SEATS!  ${p.name} TAKES THE HOT SEAT`).setColor(p.hex);
        this.positionSeats(false);
    }

    positionSeats (instant)
    {
        const active = this.players[this.turnIdx];
        this.monitorFrame.setStrokeStyle(4, active.color);
        this.screenHeader.setText(`SHARED SCREEN  —  ${active.name} TURN`).setColor(active.hex);
        this.seatGlow.setFillStyle(active.color, 0.24);

        const nextIdx = (this.turnIdx + 1) % this.players.length;
        const waitIdx = (this.turnIdx + 2) % this.players.length;
        const slots = {};
        slots[this.turnIdx] = { x: 400, y: 452, scale: 1.02, alpha: 1, label: `${active.id} AT KEYBOARD` };
        slots[nextIdx] = { x: 665, y: 462, scale: 0.82, alpha: 0.72, label: `${this.players[nextIdx].id} NEXT` };
        slots[waitIdx] = { x: 135, y: 462, scale: 0.82, alpha: 0.62, label: `${this.players[waitIdx].id} WAITING` };

        this.avatars.forEach((av, i) =>
        {
            const s = slots[i];
            av.tag.setText(s.label);
            av.setDepth(i === this.turnIdx ? 10 : 5);
            if (instant)
            {
                av.setPosition(s.x, s.y).setScale(s.scale).setAlpha(s.alpha);
            }
            else
            {
                this.tweens.add({
                    targets: av,
                    x: s.x,
                    y: s.y,
                    scale: s.scale,
                    alpha: s.alpha,
                    duration: 420,
                    ease: 'Cubic.easeOut'
                });
            }
        });
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
        {
            this.autoDemo = false;
            this.passSeat();
        }

        if (this.autoDemo)
        {
            this.demoTimer += delta;
            if (this.demoTimer > 2100)
            {
                this.demoTimer = 0;
                const open = this.cells.filter((c) => c.owner === -1);
                if (open.length > 0)
                {
                    this.claimCell(open[0]);
                }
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
