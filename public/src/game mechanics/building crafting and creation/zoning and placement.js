class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x263447);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Zoning & Placement', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cols = 12;
        this.rows = 6;
        this.cell = 52;
        this.gx = 88;
        this.gy = 112;

        //  Asphalt outer boulevard frame + crisp city grid
        this.add.rectangle(400, 268, 648, 336, 0x0f172a, 0.95).setStrokeStyle(3, 0x475569);
        this.add.grid(400, 268, 624, 312, 52, 52, 0x162231, 0.95, 0x334155, 0.9)
            .setAltFillStyle(0x1b293b, 0.95);

        this.zoneDefs = {
            R: { name: 'Residential', color: 0x22c55e, light: 0x86efac, roof: 0x15803d },
            C: { name: 'Commercial', color: 0x3b82f6, light: 0x93c5fd, roof: 0x1d4ed8 },
            I: { name: 'Industrial', color: 0xf59e0b, light: 0xfde047, roof: 0xb45309 }
        };

        this.brush = 'R';
        this.grid = Array.from({ length: this.rows }, () =>
            Array.from({ length: this.cols }, () => ({ zone: null, level: 0 }))
        );

        //  Pre-seed three classic SimCity-style districts so simulation is visibly filling them
        const seedRect = (c0, r0, w, h, zone, lvFn) =>
        {
            for (let r = r0; r < r0 + h; r++)
            {
                for (let c = c0; c < c0 + w; c++)
                {
                    this.grid[r][c] = { zone, level: lvFn(c - c0, r - r0) };
                }
            }
        };
        seedRect(0, 0, 5, 3, 'R', (x, y) => (x + y < 4 ? Math.min(3, 1 + ((x + y) % 3)) : 0));
        seedRect(6, 0, 6, 3, 'C', (x, y) => (x + y < 5 ? Math.min(3, 1 + ((x * 2 + y) % 3)) : 0));
        seedRect(0, 4, 12, 2, 'I', (x, y) => (x < 8 ? Math.min(3, 1 + ((x + y) % 2)) : 0));

        this.cityGfx = this.add.graphics();
        this.hoverGfx = this.add.graphics();

        //  Top city telemetry pills
        this.add.rectangle(148, 70, 210, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0x22c55e);
        this.popText = this.add.text(148, 70, '', { font: 'bold 14px Arial', fill: '#86efac' }).setOrigin(0.5);

        this.add.rectangle(400, 70, 210, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0x3b82f6);
        this.comText = this.add.text(400, 70, '', { font: 'bold 14px Arial', fill: '#93c5fd' }).setOrigin(0.5);

        this.add.rectangle(652, 70, 210, 34, 0x0f172a, 0.9).setStrokeStyle(2, 0xf59e0b);
        this.indText = this.add.text(652, 70, '', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);

        //  Zone Brush Toolbar
        const brushes = [
            { id: 'R', label: 'RESIDENTIAL', col: 0x22c55e },
            { id: 'C', label: 'COMMERCIAL', col: 0x3b82f6 },
            { id: 'I', label: 'INDUSTRIAL', col: 0xf59e0b },
            { id: null, label: 'BULLDOZE', col: 0xef4444 }
        ];
        this.brushBtns = [];
        brushes.forEach((b, idx) =>
        {
            const bx = 136 + idx * 176;
            const rect = this.add.rectangle(bx, 486, 160, 42, 0x1e293b)
                .setStrokeStyle(2, b.col)
                .setInteractive({ useHandCursor: true });
            this.add.rectangle(bx - 56, 486, 18, 18, b.col);
            this.add.text(bx + 10, 486, b.label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

            rect.on('pointerdown', (p, lx, ly, ev) =>
            {
                ev.stopPropagation();
                this.brush = b.id;
                this.refreshBrushes();
            });
            this.brushBtns.push({ id: b.id, rect, col: b.col });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'green', 'blue' ],
            lifespan: 380,
            speed: { min: 30, max: 95 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.isPainting = false;
        this.input.on('pointerdown', (p) =>
        {
            this.isPainting = true;
            this.paintAt(p.x, p.y);
        });
        this.input.on('pointerup', () =>
        {
            this.isPainting = false;
        });
        this.input.on('pointermove', (p) =>
        {
            this.drawHover(p.x, p.y);
            if (this.isPainting)
            {
                this.paintAt(p.x, p.y);
            }
        });

        //  Simulation loop automatically develops buildings inside marked zones
        this.time.addEvent({
            delay: 360,
            loop: true,
            callback: () => this.simulateTick()
        });

        this.refreshBrushes();
        this.redrawCity();

        this.add.text(400, 568, 'Select a Zone Brush & click or drag across the Grid — The city simulation automatically fills zoned land!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    refreshBrushes ()
    {
        this.brushBtns.forEach((b) =>
        {
            const active = b.id === this.brush;
            b.rect.setFillStyle(active ? 0x334155 : 0x1e293b);
            b.rect.setStrokeStyle(active ? 3 : 2, active ? 0xffffff : b.col);
        });
    }

    cellAt (px, py)
    {
        const c = Math.floor((px - this.gx) / this.cell);
        const r = Math.floor((py - this.gy) / this.cell);
        if (c >= 0 && c < this.cols && r >= 0 && r < this.rows)
        {
            return { c, r };
        }
        return null;
    }

    paintAt (px, py)
    {
        const hit = this.cellAt(px, py);
        if (!hit)
        {
            return;
        }
        const tile = this.grid[hit.r][hit.c];
        if (tile.zone !== this.brush)
        {
            tile.zone = this.brush;
            tile.level = 0;
            this.redrawCity();
        }
    }

    drawHover (px, py)
    {
        this.hoverGfx.clear();
        const hit = this.cellAt(px, py);
        if (!hit)
        {
            return;
        }
        const col = this.brush ? this.zoneDefs[this.brush].color : 0xef4444;
        this.hoverGfx.lineStyle(3, col, 1);
        this.hoverGfx.strokeRect(this.gx + hit.c * this.cell + 2, this.gy + hit.r * this.cell + 2, this.cell - 4, this.cell - 4);
    }

    simulateTick ()
    {
        const candidates = [];
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const tile = this.grid[r][c];
                if (tile.zone && tile.level < 3)
                {
                    candidates.push({ c, r, tile });
                }
            }
        }
        if (candidates.length === 0)
        {
            return;
        }

        //  Prefer developing empty zoned tiles first, then upgrading existing buildings
        const empty = candidates.filter((x) => x.tile.level === 0);
        const pick = Phaser.Utils.Array.GetRandom(empty.length > 0 ? empty : candidates);
        pick.tile.level++;

        const cx = this.gx + pick.c * this.cell + this.cell / 2;
        const cy = this.gy + pick.r * this.cell + this.cell / 2;
        this.sparks.explode(8, cx, cy);
        this.redrawCity();
    }

    redrawCity ()
    {
        const g = this.cityGfx;
        g.clear();

        let pop = 0;
        let com = 0;
        let ind = 0;

        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const tile = this.grid[r][c];
                if (!tile.zone)
                {
                    continue;
                }
                const def = this.zoneDefs[tile.zone];
                const x = this.gx + c * this.cell;
                const y = this.gy + r * this.cell;

                //  Zone overlay paint
                g.fillStyle(def.color, 0.24);
                g.fillRect(x + 2, y + 2, this.cell - 4, this.cell - 4);
                g.lineStyle(2, def.color, 0.72);
                g.strokeRect(x + 3, y + 3, this.cell - 6, this.cell - 6);

                if (tile.level === 0)
                {
                    continue;
                }

                //  Draw simulated building scaled by growth level (1..3)
                const bw = 20 + tile.level * 6;
                const bh = 16 + tile.level * 8;
                const bx = x + (this.cell - bw) / 2;
                const by = y + this.cell - 6 - bh;

                g.fillStyle(0x000000, 0.35);
                g.fillRect(bx + 3, by + 3, bw, bh);
                g.fillStyle(def.color, 1);
                g.fillRect(bx, by, bw, bh);
                g.fillStyle(def.roof, 1);
                g.fillRect(bx, by, bw, 6);

                //  Tiny lit windows
                g.fillStyle(0xfef08a, 0.9);
                for (let wx = bx + 4; wx < bx + bw - 5; wx += 8)
                {
                    for (let wy = by + 9; wy < by + bh - 5; wy += 8)
                    {
                        g.fillRect(wx, wy, 4, 4);
                    }
                }

                if (tile.zone === 'R')
                {
                    pop += tile.level * 15;
                }
                else if (tile.zone === 'C')
                {
                    com += tile.level * 12;
                }
                else
                {
                    ind += tile.level * 14;
                }
            }
        }

        this.popText.setText(`RESIDENTIAL POP: ${pop}`);
        this.comText.setText(`COMMERCIAL SHOPS: ${com}`);
        this.indText.setText(`INDUSTRIAL JOBS: ${ind}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
