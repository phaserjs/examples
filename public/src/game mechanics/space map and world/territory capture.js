class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('orb', 'assets/sprites/orb-blue.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.image('spike', 'assets/sprites/spikedball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x1f2544);

        //  Qix-style territory grid (56 x 36 cells, 10px each = 560 x 360 arena)
        this.cols = 56;
        this.rows = 36;
        this.cell = 10;
        this.ox = 120;
        this.oy = 128;

        this.arenaGfx = this.add.graphics().setDepth(3);
        this.sparkles = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 40, max: 150 },
            scale: { start: 0.4, end: 0 },
            lifespan: 480,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(12);

        this.player = this.add.image(0, 0, 'orb').setScale(0.9).setDepth(10);

        //  Two enemy hazards roaming strictly inside unclaimed space
        this.enemies = [
            { sprite: this.add.image(0, 0, 'ufo').setScale(1.3).setDepth(9), x: 40, y: 14, vx: 11, vy: 8 },
            { sprite: this.add.image(0, 0, 'spike').setScale(0.32).setDepth(9), x: 46, y: 26, vx: -9, vy: 11 }
        ];

        //  Header, Progress Bar & Footer
        this.add.text(400, 26, 'Territory Capture', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0e1a',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        this.pctText = this.add.text(400, 74, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#38bdf8',
            backgroundColor: '#0b1020dd',
            padding: { x: 14, y: 5 }
        }).setOrigin(0.5).setDepth(20);

        this.barBg = this.add.rectangle(400, 106, 560, 12, 0x1e293b).setStrokeStyle(1.5, 0x475569).setDepth(19);
        this.barFill = this.add.rectangle(120, 106, 0, 10, 0x22d3ee).setOrigin(0, 0.5).setDepth(20);

        const resetBtn = this.add.text(768, 26, 'Reset Arena', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#334155',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });
        resetBtn.on('pointerdown', () => this.resetArena(false));

        this.add.text(400, 572, 'Arrows / WASD to carve lines across unclaimed space — close a loop to capture territory!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.manual = false;
        this.moveTimer = 0;
        this.resetArena(true);
    }

    resetArena (seedInitial)
    {
        //  0 = unclaimed, 1 = claimed, 2 = active cutting trail
        this.grid = Array.from({ length: this.rows }, (_, r) =>
            Array.from({ length: this.cols }, (__, c) =>
                (r === 0 || r === this.rows - 1 || c === 0 || c === this.cols - 1) ? 1 : 0
            )
        );
        this.carving = false;

        if (seedInitial)
        {
            //  Pre-claim two blocks on the left (~26%) AND start an active yellow Qix cut across open space!
            for (let r = 1; r < 22; r++)
            {
                for (let c = 1; c < 18; c++) this.grid[r][c] = 1;
            }
            for (let r = 22; r < this.rows - 1; r++)
            {
                for (let c = 1; c < 11; c++) this.grid[r][c] = 1;
            }
            for (let c = 18; c <= 26; c++) this.grid[14][c] = 2;
            this.carving = true;
            this.px = 26;
            this.py = 14;
            this.demoSteps = [
                { dx: 1, dy: 0, n: 6 },
                { dx: 0, dy: -1, n: 13 },
                { dx: 0, dy: 1, n: 22 },
                { dx: -1, dy: 0, n: 21 },
                { dx: 1, dy: 0, n: 18 },
                { dx: 0, dy: 1, n: 13 }
            ];
            this.demoIdx = 0;
            this.demoRem = this.demoSteps[0].n;
        }
        else
        {
            this.px = 0;
            this.py = 0;
        }

        this.enemies[0].x = 40;
        this.enemies[0].y = 14;
        this.enemies[1].x = 46;
        this.enemies[1].y = 27;

        this.redrawArena();
    }

    captureEnclosed ()
    {
        //  Convert trail (2) -> claimed (1)
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                if (this.grid[r][c] === 2) this.grid[r][c] = 1;
            }
        }

        //  Flood-fill from every enemy hazard; unclaimed cells NOT reachable by enemies are CAPTURED!
        const reach = Array.from({ length: this.rows }, () => new Uint8Array(this.cols));
        const q = [];
        for (const e of this.enemies)
        {
            const er = Phaser.Math.Clamp(Math.round(e.y), 1, this.rows - 2);
            const ec = Phaser.Math.Clamp(Math.round(e.x), 1, this.cols - 2);
            if (this.grid[er][ec] === 0 && !reach[er][ec])
            {
                reach[er][ec] = 1;
                q.push([ er, ec ]);
            }
        }

        const dirs = [ [ 1, 0 ], [ -1, 0 ], [ 0, 1 ], [ 0, -1 ] ];
        while (q.length > 0)
        {
            const [ cr, cc ] = q.shift();
            for (const [ dr, dc ] of dirs)
            {
                const nr = cr + dr;
                const nc = cc + dc;
                if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && this.grid[nr][nc] === 0 && !reach[nr][nc])
                {
                    reach[nr][nc] = 1;
                    q.push([ nr, nc ]);
                }
            }
        }

        let gained = 0;
        for (let r = 1; r < this.rows - 1; r++)
        {
            for (let c = 1; c < this.cols - 1; c++)
            {
                if (this.grid[r][c] === 0 && !reach[r][c])
                {
                    this.grid[r][c] = 1;
                    gained++;
                }
            }
        }

        if (gained > 0)
        {
            this.sparkles.explode(20, this.ox + this.px * this.cell, this.oy + this.py * this.cell);
        }
    }

    redrawArena ()
    {
        const g = this.arenaGfx;
        g.clear();

        g.fillStyle(0x0b1120, 0.94);
        g.fillRect(this.ox, this.oy, this.cols * this.cell, this.rows * this.cell);

        let claimed = 0;
        const innerTotal = (this.cols - 2) * (this.rows - 2);

        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const v = this.grid[r][c];
                if (v === 1)
                {
                    const isEdge = r === 0 || r === this.rows - 1 || c === 0 || c === this.cols - 1;
                    g.fillStyle(isEdge ? 0x38bdf8 : 0x0e7490, isEdge ? 1 : 0.85);
                    g.fillRect(this.ox + c * this.cell, this.oy + r * this.cell, this.cell, this.cell);
                    if (!isEdge) claimed++;
                }
                else if (v === 2)
                {
                    g.fillStyle(0xfbbf24, 1);
                    g.fillRect(this.ox + c * this.cell + 1, this.oy + r * this.cell + 1, this.cell - 2, this.cell - 2);
                }
            }
        }

        g.lineStyle(2, 0x7dd3fc, 0.9);
        g.strokeRect(this.ox, this.oy, this.cols * this.cell, this.rows * this.cell);

        const pct = Math.round((claimed / innerTotal) * 100);
        this.pctText.setText(`TERRITORY CLAIMED: ${pct}%  |  TARGET: 75%`);
        this.barFill.width = Math.min(560, (pct / 100) * 560);
        this.barFill.setFillStyle(pct >= 75 ? 0x4ade80 : 0x22d3ee);
    }

    stepPlayer (dx, dy)
    {
        const nx = Phaser.Math.Clamp(this.px + dx, 0, this.cols - 1);
        const ny = Phaser.Math.Clamp(this.py + dy, 0, this.rows - 1);
        if (nx === this.px && ny === this.py) return;

        const targetVal = this.grid[ny][nx];
        if (targetVal === 2) return;

        this.px = nx;
        this.py = ny;

        if (targetVal === 0)
        {
            this.grid[ny][nx] = 2;
            this.carving = true;
        }
        else if (targetVal === 1 && this.carving)
        {
            this.carving = false;
            this.captureEnclosed();
        }
        this.redrawArena();
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Move bouncing hazards inside unclaimed space
        for (const e of this.enemies)
        {
            const nx = e.x + e.vx * dt;
            const ny = e.y + e.vy * dt;
            const gx = Phaser.Math.Clamp(Math.round(nx), 1, this.cols - 2);
            const gy = Phaser.Math.Clamp(Math.round(ny), 1, this.rows - 2);

            if (this.grid[Math.round(e.y)][gx] === 1) e.vx *= -1;
            else e.x = nx;

            if (this.grid[gy][Math.round(e.x)] === 1) e.vy *= -1;
            else e.y = ny;

            e.sprite.setPosition(this.ox + e.x * this.cell + 5, this.oy + e.y * this.cell + 5);
        }

        let dx = 0;
        let dy = 0;
        if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;
        else if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;

        if (dx !== 0 || dy !== 0) this.manual = true;

        this.moveTimer += delta;
        if (this.moveTimer >= 42)
        {
            this.moveTimer = 0;
            if (this.manual)
            {
                if (dx !== 0 || dy !== 0) this.stepPlayer(dx, dy);
            }
            else
            {
                const st = this.demoSteps[this.demoIdx];
                this.stepPlayer(st.dx, st.dy);
                this.demoRem--;
                if (this.demoRem <= 0)
                {
                    this.demoIdx++;
                    if (this.demoIdx >= this.demoSteps.length)
                    {
                        this.resetArena(true);
                    }
                    else
                    {
                        this.demoRem = this.demoSteps[this.demoIdx].n;
                    }
                }
            }
        }

        this.player.setPosition(this.ox + this.px * this.cell + 5, this.oy + this.py * this.cell + 5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1324',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
