class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x1f2b3d);

        this.cols = 7;
        this.rows = 5;
        this.cell = 74;
        this.ox = 141;
        this.oy = 116;

        this.add.rectangle(400, 301, 534, 386, 0x0b1220, 0.94).setStrokeStyle(3, 0x475569);
        this.add.grid(400, 301, 7 * 74, 5 * 74, 74, 74, 0x131d31, 0.85, 0x263552, 0.9);

        //  IN & OUT valve labels
        this.add.rectangle(94, 301, 72, 34, 0x0284c7).setStrokeStyle(2, 0x7dd3fc);
        this.add.text(94, 301, 'IN  >', { fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);

        this.outBox = this.add.rectangle(706, 301, 72, 34, 0x334155).setStrokeStyle(2, 0x94a3b8);
        this.add.text(706, 301, '> OUT', { fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);

        this.add.text(400, 28, 'Route Planning', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 74, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        const shuffleBtn = this.add.text(740, 28, 'Scramble', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#0284c7', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        shuffleBtn.on('pointerdown', () => { this.manual = true; this.scramblePipes(); });

        this.add.text(400, 568, 'Click any pipe tile to rotate it 90° and connect the water flow from IN to OUT', {
            fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.pipeGfx = this.add.graphics().setDepth(6);
        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 40, max: 130 },
            scale: { start: 0.35, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(14);

        //  Bitmask openings: N=1, E=2, S=4, W=8
        this.baseMask = { I: 10, L: 3, T: 11, X: 15 };
        this.manual = false;
        this.flowProgress = 3.2;

        this.setupBoard();

        //  Click handler on grid cells
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const zone = this.add.zone(this.ox + c * this.cell + 37, this.oy + r * this.cell + 37, 70, 70)
                    .setInteractive({ useHandCursor: true });
                zone.on('pointerdown', () =>
                {
                    this.manual = true;
                    this.rotateTile(r, c);
                });
            }
        }

        //  Auto-demo rotates the single disconnected elbow into place right as water approaches it!
        this.time.addEvent({
            delay: 900,
            loop: true,
            callback: () =>
            {
                if (this.manual) return;
                if (!this.solved)
                {
                    this.rotateTile(3, 4);
                }
                else if (this.flowProgress >= this.flowPath.length + 1.4)
                {
                    this.setupBoard();
                }
            }
        });
    }

    rotateMask (mask, steps)
    {
        let m = mask;
        for (let i = 0; i < (steps & 3); i++)
        {
            m = ((m & 1) ? 2 : 0) | ((m & 2) ? 4 : 0) | ((m & 4) ? 8 : 0) | ((m & 8) ? 1 : 0);
        }
        return m;
    }

    setupBoard ()
    {
        //  Clean S-bend route from (2,0) -> (2,1) -> (1,1) -> (1,2) -> (1,3) -> (2,3) -> (3,3) -> (3,4) -> (2,4) -> (2,5) -> (2,6)
        const layout = [
            [ 'L0', 'I0', 'L1', 'T2', 'L2', 'I0', 'L3' ],
            [ 'L1', 'L1', 'I0', 'L2', 'T0', 'L1', 'I1' ],
            [ 'I0', 'L3', 'T1', 'I1', 'L1', 'I0', 'I0' ],
            [ 'L0', 'I0', 'L2', 'L0', 'L2', 'T3', 'L3' ],
            [ 'I0', 'T0', 'I0', 'L3', 'I0', 'L0', 'L2' ]
        ];

        this.tiles = layout.map((row) => row.map((code) => ({
            type: code[0],
            rot: Number(code[1]),
            drawRot: Number(code[1])
        })));

        //  Tile (3,4) is intentionally 90° off (rot=2 instead of rot=3) for the live demo fix!
        this.flowProgress = 3.0;
        this.retraceFlow();
    }

    scramblePipes ()
    {
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                if ((r === 2 && c === 0) || (r === 2 && c === 6)) continue;
                this.tiles[r][c].rot = Phaser.Math.Between(0, 3);
                this.tiles[r][c].drawRot = this.tiles[r][c].rot;
            }
        }
        this.flowProgress = 0.5;
        this.retraceFlow();
    }

    rotateTile (r, c)
    {
        const t = this.tiles[r][c];
        t.rot = (t.rot + 1) % 4;
        this.tweens.add({ targets: t, drawRot: t.drawRot + 1, duration: 150, ease: 'Back.easeOut' });
        this.retraceFlow();
    }

    retraceFlow ()
    {
        //  Trace connected path from West entry of (2,0)
        const dirs = [
            { bit: 1, opp: 4, dr: -1, dc: 0 },
            { bit: 2, opp: 8, dr: 0, dc: 1 },
            { bit: 4, opp: 1, dr: 1, dc: 0 },
            { bit: 8, opp: 2, dr: 0, dc: -1 }
        ];
        const visited = new Set();
        this.flowPath = [];
        let r = 2;
        let c = 0;
        let enterBit = 8;
        this.solved = false;

        while (r >= 0 && r < this.rows && c >= 0 && c < this.cols)
        {
            const key = `${r},${c}`;
            if (visited.has(key)) break;
            const mask = this.rotateMask(this.baseMask[this.tiles[r][c].type], this.tiles[r][c].rot);
            if (!(mask & enterBit)) break;
            visited.add(key);

            let nextDir = null;
            for (const d of dirs)
            {
                if (d.bit === enterBit || !(mask & d.bit)) continue;
                if (r === 2 && c === this.cols - 1 && d.bit === 2)
                {
                    this.flowPath.push({ r, c, enter: enterBit, exit: 2 });
                    this.solved = true;
                    break;
                }
                const nr = r + d.dr;
                const nc = c + d.dc;
                if (nr >= 0 && nr < this.rows && nc >= 0 && nc < this.cols && !visited.has(`${nr},${nc}`))
                {
                    const nMask = this.rotateMask(this.baseMask[this.tiles[nr][nc].type], this.tiles[nr][nc].rot);
                    if (nMask & d.opp) { nextDir = d; break; }
                }
            }

            if (this.solved) break;
            this.flowPath.push({ r, c, enter: enterBit, exit: nextDir ? nextDir.bit : 0 });
            if (!nextDir) break;
            r += nextDir.dr;
            c += nextDir.dc;
            enterBit = nextDir.opp;
        }

        this.outBox.setFillStyle(this.solved ? 0x16a34a : 0x334155);
        this.statusText.setText(this.solved
            ? `ROUTE COMPLETE! (${this.flowPath.length} PIPES LINKED)`
            : `CONNECTED PIPES: ${this.flowPath.length}   |   ROTATE BLOCKED SEGMENTS TO COMPLETE FLOW`)
            .setColor(this.solved ? '#4ade80' : '#38bdf8');
    }

    update (time, delta)
    {
        const maxFlow = this.solved ? this.flowPath.length + 1.8 : this.flowPath.length;
        this.flowProgress = Math.min(maxFlow, this.flowProgress + delta * 0.0022);

        const g = this.pipeGfx;
        g.clear();
        const half = this.cell / 2;

        //  Draw all pipe casings
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const t = this.tiles[r][c];
                const cx = this.ox + c * this.cell + half;
                const cy = this.oy + r * this.cell + half;
                const mask = this.rotateMask(this.baseMask[t.type], t.rot);

                //  Highlight the key puzzle elbow in auto-demo when misaligned
                if (!this.manual && !this.solved && r === 3 && c === 4)
                {
                    g.lineStyle(3, 0xfacc15, 0.5 + Math.sin(time * 0.01) * 0.45);
                    g.strokeRect(cx - 34, cy - 34, 68, 68);
                }

                this.drawPipeArms(g, cx, cy, mask, 18, 0x475569, half - 2);
                this.drawPipeArms(g, cx, cy, mask, 10, 0x1e293b, half - 2);
            }
        }

        //  Draw glowing cyan liquid surging along connected path
        const offsets = { 1: [ 0, -half ], 2: [ half, 0 ], 4: [ 0, half ], 8: [ -half, 0 ] };
        for (let i = 0; i < this.flowPath.length; i++)
        {
            const seg = this.flowPath[i];
            const frac = Phaser.Math.Clamp(this.flowProgress - i, 0, 1);
            if (frac <= 0) break;

            const cx = this.ox + seg.c * this.cell + half;
            const cy = this.oy + seg.r * this.cell + half;
            const [ ex, ey ] = offsets[seg.enter];

            g.lineStyle(9, 0x0ea5e9, 1);
            const f1 = Math.min(1, frac * 2);
            g.lineBetween(cx + ex, cy + ey, cx + ex * (1 - f1), cy + ey * (1 - f1));

            if (frac > 0.5 && seg.exit)
            {
                const [ ox2, oy2 ] = offsets[seg.exit];
                const f2 = (frac - 0.5) * 2;
                g.lineBetween(cx, cy, cx + ox2 * f2, cy + oy2 * f2);
                if (frac < 0.99)
                {
                    g.fillStyle(0xe0f2fe, 1);
                    g.fillCircle(cx + ox2 * f2, cy + oy2 * f2, 6);
                }
            }
            g.fillStyle(0x38bdf8, 1);
            g.fillCircle(cx, cy, 4.5);
        }
    }

    drawPipeArms (g, cx, cy, mask, width, color, len)
    {
        g.lineStyle(width, color, 1);
        if (mask & 1) g.lineBetween(cx, cy, cx, cy - len);
        if (mask & 2) g.lineBetween(cx, cy, cx + len, cy);
        if (mask & 4) g.lineBetween(cx, cy, cx, cy + len);
        if (mask & 8) g.lineBetween(cx, cy, cx - len, cy);
        g.fillStyle(color, 1);
        g.fillCircle(cx, cy, width * 0.52);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1220',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
