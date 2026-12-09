//  ============================================================================
//  COLOR PUZZLE
//  Reimagined in Phaser 4.3 SDF Graphics from the 1983 Atari 400/800 BASIC
//  listing "Color Puzzle", published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 73-76.
//
//  Fill all 25 spaces on the diamond board using 5 tiles each of 5 colors!
//  Rules:
//    1) Your first 4 moves MUST fill the four outer corners (01, 10, 16, 25).
//    2) Every move after that must touch an placed tile horizontally or vertically.
//    3) No tile may touch the SAME color in any of its 8 surrounding squares!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        this.gfx = this.add.graphics().setDepth(2);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('gemSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(5, 5, 5);
            tex.generateTexture('gemSpark', 10, 10);
            tex.destroy();
        }

        this.sparkEmitter = this.add.particles(0, 0, 'gemSpark', {
            speed: { min: 60, max: 210 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.1, end: 0 },
            lifespan: 550,
            tint: [ 0xffffff, 0xffe066, 0x38e8ff, 0xf43f5e, 0x22c55e ],
            emitting: false
        }).setDepth(14);

        //  5 vibrant gemstone colors (5 tiles each = 25 tiles total)
        this.palette = [
            { name: 'RUBY', main: 0xef4444, hi: 0xfca5a5, lo: 0x991b1b },
            { name: 'EMERALD', main: 0x22c55e, hi: 0x86efac, lo: 0x166534 },
            { name: 'SAPPHIRE', main: 0x3b82f6, hi: 0x93c5fd, lo: 0x1e40af },
            { name: 'AMBER', main: 0xf59e0b, hi: 0xfde047, lo: 0x92400e },
            { name: 'AMETHYST', main: 0xa855f7, hi: 0xd8b4fe, lo: 0x6b21a8 }
        ];

        //  Build the exact 25-cell diamond numbering from page 73 (01..25)
        //  Col 0: 01 | Col 1: 02-04 | Col 2: 05-09 | Col 3: 10-16 | Col 4: 17-21 | Col 5: 22-24 | Col 6: 25
        this.cells = [];
        this.cellMap = new Map();
        this.corners = [ 1, 10, 16, 25 ];
        this.cellStep = 64;
        this.boardCx = 420;
        this.boardCy = 304;

        let num = 1;

        for (let gx = -3; gx <= 3; gx++)
        {
            const maxY = 3 - Math.abs(gx);

            for (let gy = -maxY; gy <= maxY; gy++)
            {
                const sx = this.boardCx + gx * this.cellStep;
                const sy = this.boardCy + gy * this.cellStep;

                const numText = this.add.text(sx, sy, String(num).padStart(2, '0'), {
                    fontFamily: 'monospace',
                    fontSize: '15px',
                    fontStyle: 'bold',
                    color: '#94a3b8'
                }).setOrigin(0.5).setDepth(6);

                const cell = {
                    num,
                    gx,
                    gy,
                    x: sx,
                    y: sy,
                    colorIndex: -1,
                    isCorner: this.corners.includes(num),
                    shake: 0,
                    text: numText
                };

                this.cells.push(cell);
                this.cellMap.set(`${gx},${gy}`, cell);
                num++;
            }
        }

        //  Top HUD
        this.add.text(20, 14, 'COLOR PUZZLE', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.progressText = this.add.text(400, 16, 'PLACED: 0 / 25', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0).setDepth(12);

        this.phaseText = this.add.text(780, 16, 'FILL 4 CORNERS FIRST', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setOrigin(1, 0).setDepth(12);

        //  Left panel: Next Tile pedestal + rule feedback + buttons
        this.add.text(106, 94, 'NEXT TILE', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        this.nextColorName = this.add.text(106, 200, 'RUBY', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(0.5).setDepth(12);

        this.messageText = this.add.text(106, 232, '', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1',
            align: 'center',
            wordWrap: { width: 162 },
            lineSpacing: 4
        }).setOrigin(0.5, 0).setDepth(12);

        this.hintsOn = true;
        this.hintBtn = this.createButton(106, 396, 152, 32, 'HINTS: ON', () =>
        {
            this.hintsOn = !this.hintsOn;
            this.hintBtn.text.setText(this.hintsOn ? 'HINTS: ON' : 'HINTS: OFF');
        });

        this.undoBtn = this.createButton(106, 438, 152, 32, 'UNDO MOVE (Z)', () => this.undoMove());
        this.resetBtn = this.createButton(106, 480, 152, 32, 'NEW PUZZLE (R)', () => this.startPuzzle());
        this.giveUpBtn = this.createButton(106, 522, 152, 30, 'STUCK / 99', () => this.giveUp(), 0x3f1d2b, '#fda4af');

        //  Right panel: Remaining tile bag counters (5 of each color)
        this.add.text(722, 94, 'TILE BAG', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        this.bagCountTexts = this.palette.map((p, idx) =>
        {
            return this.add.text(742, 146 + idx * 54, 'x5', {
                fontFamily: 'monospace',
                fontSize: '17px',
                fontStyle: 'bold',
                color: '#f8fafc'
            }).setOrigin(0, 0.5).setDepth(12);
        });

        this.add.text(400, 574, 'CLICK DIAMOND CELL TO PLACE   |   Corners (01, 10, 16, 25) First   |   No Matching 8-Way Neighbors   |   Z: Undo', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Pointer & keyboard input
        this.hoveredCell = null;

        this.input.on('pointermove', (pointer) =>
        {
            this.hoveredCell = this.findCellAt(pointer.x, pointer.y);
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.state !== 'playing')
            {
                if (pointer.x > 200 && pointer.x < 650)
                {
                    this.startPuzzle();
                }

                return;
            }

            const cell = this.findCellAt(pointer.x, pointer.y);

            if (cell)
            {
                this.tryPlaceAt(cell);
            }
        });

        this.input.keyboard.on('keydown-R', () => this.startPuzzle());
        this.input.keyboard.on('keydown-Z', () => this.undoMove());

        this.startPuzzle();
    }

    createButton (x, y, w, h, label, callback, fill = 0x1e293b, textColor = '#e2e8f0')
    {
        const bg = this.add.rectangle(x, y, w, h, fill, 0.94)
            .setStrokeStyle(1.5, 0x475569)
            .setDepth(12)
            .setInteractive({ useHandCursor: true });

        const text = this.add.text(x, y, label, {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: textColor
        }).setOrigin(0.5).setDepth(13);

        bg.on('pointerdown', () => callback());

        return { bg, text };
    }

    startPuzzle ()
    {
        this.state = 'playing';
        this.placedCount = 0;
        this.cornersPlaced = 0;
        this.history = [];

        //  Shuffle exact deck of 25 tiles (5 each of 5 colors, matching lines 311-317)
        this.deck = [];

        for (let c = 0; c < 5; c++)
        {
            for (let k = 0; k < 5; k++)
            {
                this.deck.push(c);
            }
        }

        Phaser.Utils.Array.Shuffle(this.deck);

        for (const cell of this.cells)
        {
            cell.colorIndex = -1;
            cell.shake = 0;
            cell.text.setColor(cell.isCorner ? '#ffe066' : '#64748b');
        }

        this.currentColor = this.deck.pop();
        this.messageText.setText('Place your first 4 tiles\nin the highlighted outer\ncorners: 01, 10, 16, 25!').setColor('#cbd5e1');
        this.refreshHud();
    }

    findCellAt (px, py)
    {
        for (const cell of this.cells)
        {
            if (Math.abs(px - cell.x) <= 27 && Math.abs(py - cell.y) <= 27)
            {
                return cell;
            }
        }

        return null;
    }

    validateMove (cell, colorIndex)
    {
        if (cell.colorIndex !== -1)
        {
            return { ok: false, reason: 'That space is already filled!' };
        }

        //  Rule 1: First 4 moves MUST go into corners 01, 10, 16, 25
        if (this.cornersPlaced < 4 && !cell.isCorner)
        {
            return { ok: false, reason: 'First 4 moves must fill\ncorners 01, 10, 16, 25!' };
        }

        //  Rule 2: After corners, must be orthogonally adjacent to an existing tile
        if (this.cornersPlaced >= 4)
        {
            const orthoOffsets = [ [ -1, 0 ], [ 1, 0 ], [ 0, -1 ], [ 0, 1 ] ];
            let hasOrthoNeighbor = false;

            for (const [ dx, dy ] of orthoOffsets)
            {
                const nb = this.cellMap.get(`${cell.gx + dx},${cell.gy + dy}`);

                if (nb && nb.colorIndex !== -1)
                {
                    hasOrthoNeighbor = true;
                    break;
                }
            }

            if (!hasOrthoNeighbor)
            {
                return { ok: false, reason: 'Must touch an existing\ntile left, right, up, or down!' };
            }
        }

        //  Rule 3: Must NOT touch the same color in any of the 8 surrounding cells
        for (let dx = -1; dx <= 1; dx++)
        {
            for (let dy = -1; dy <= 1; dy++)
            {
                if (dx === 0 && dy === 0)
                {
                    continue;
                }

                const nb = this.cellMap.get(`${cell.gx + dx},${cell.gy + dy}`);

                if (nb && nb.colorIndex === colorIndex)
                {
                    return { ok: false, reason: 'Cannot touch the same\ncolor (even diagonally)!' };
                }
            }
        }

        return { ok: true, reason: '' };
    }

    hasAnyLegalMove (colorIndex)
    {
        return this.cells.some((cell) => this.validateMove(cell, colorIndex).ok);
    }

    tryPlaceAt (cell)
    {
        const check = this.validateMove(cell, this.currentColor);

        if (!check.ok)
        {
            cell.shake = 0.35;
            this.messageText.setText(check.reason).setColor('#fda4af');

            return;
        }

        cell.colorIndex = this.currentColor;
        cell.text.setColor('#ffffff');
        this.placedCount++;

        if (cell.isCorner)
        {
            this.cornersPlaced++;
        }

        this.history.push({ cell, colorIndex: this.currentColor });
        this.sparkEmitter.explode(14, cell.x, cell.y);

        if (this.placedCount >= 25)
        {
            this.state = 'won';
            this.currentColor = -1;
            this.sparkEmitter.explode(48, this.boardCx, this.boardCy);
            this.messageText.setText('WELL DONE!\nYOU SOLVED THE\n25-TILE PUZZLE!\nClick board to replay.').setColor('#4ade80');
            this.refreshHud();

            return;
        }

        this.currentColor = this.deck.pop();

        if (!this.hasAnyLegalMove(this.currentColor))
        {
            this.messageText.setText(
                `No legal spaces left for\n${this.palette[this.currentColor].name}!\nPress Z to Undo or\nclick STUCK / 99.`
            ).setColor('#ffe066');
        }
        else
        {
            this.messageText.setText(
                this.cornersPlaced < 4
                    ? `Nice! ${4 - this.cornersPlaced} corner(s) left\nto fill first.`
                    : 'Place next to any tile\nhorizontally or vertically\n(avoid same color!).'
            ).setColor('#cbd5e1');
        }

        this.refreshHud();
    }

    undoMove ()
    {
        if (this.history.length === 0)
        {
            return;
        }

        if (this.currentColor !== -1)
        {
            this.deck.push(this.currentColor);
        }

        const last = this.history.pop();
        last.cell.colorIndex = -1;
        last.cell.text.setColor(last.cell.isCorner ? '#ffe066' : '#64748b');

        if (last.cell.isCorner)
        {
            this.cornersPlaced--;
        }

        this.placedCount--;
        this.currentColor = last.colorIndex;
        this.state = 'playing';
        this.messageText.setText('Move undone — try\nanother placement!').setColor('#cbd5e1');
        this.refreshHud();
    }

    giveUp ()
    {
        if (this.state !== 'playing')
        {
            return;
        }

        this.state = 'lost';
        const left = 25 - this.placedCount;
        this.messageText.setText(`BAD LUCK — TRY AGAIN!\nYou had ${left} space${left === 1 ? '' : 's'}\nleft to fill.\nClick board to retry.`).setColor('#ff4d6d');
        this.refreshHud();
    }

    refreshHud ()
    {
        this.progressText.setText(`PLACED: ${this.placedCount} / 25`);

        if (this.state === 'won')
        {
            this.phaseText.setText('PUZZLE SOLVED!').setColor('#4ade80');
            this.nextColorName.setText('COMPLETE!');
        }
        else if (this.state === 'lost')
        {
            this.phaseText.setText(`${25 - this.placedCount} LEFT TO FILL`).setColor('#ff4d6d');
            this.nextColorName.setText('STUCK (99)');
        }
        else
        {
            this.phaseText
                .setText(this.cornersPlaced < 4 ? `CORNERS: ${this.cornersPlaced} / 4` : 'BUILD OUTWARD')
                .setColor(this.cornersPlaced < 4 ? '#ffe066' : '#38e8ff');
            this.nextColorName.setText(this.palette[this.currentColor].name);
        }

        //  Count remaining tiles of each color (including currentColor in hand)
        const counts = [ 0, 0, 0, 0, 0 ];

        for (const c of this.deck)
        {
            counts[c]++;
        }

        if (this.currentColor >= 0)
        {
            counts[this.currentColor]++;
        }

        for (let i = 0; i < 5; i++)
        {
            this.bagCountTexts[i].setText(`x${counts[i]}`).setColor(counts[i] === 0 ? '#475569' : '#f8fafc');
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        for (const cell of this.cells)
        {
            if (cell.shake > 0)
            {
                cell.shake = Math.max(0, cell.shake - dt);
            }
        }

        this.drawBoard(time);
    }

    drawBoard (time)
    {
        const g = this.gfx;
        const hud = this.hudGfx;

        g.clear();
        hud.clear();

        //  Velvet slate backdrop
        g.fillLinearGradient(0, 48, 0, 558, [ 0x0f172a, 0x161f36, 0x0b1120 ]);
        g.fillRect(0, 48, 800, 510);

        //  Left Next-Tile & Control panel
        g.fillStyle(0x111a2e, 0.9);
        g.fillRoundedRect(20, 72, 172, 470, 14);
        g.lineStyle(2, 0x334155, 0.9);
        g.strokeRoundedRect(20, 72, 172, 470, 14);

        //  Current tile jewel pedestal
        if (this.currentColor >= 0)
        {
            this.drawGemTile(g, 106, 150, 56, this.palette[this.currentColor]);
        }

        //  Right Tile Bag panel
        g.fillStyle(0x111a2e, 0.9);
        g.fillRoundedRect(666, 72, 114, 340, 14);
        g.lineStyle(2, 0x334155, 0.9);
        g.strokeRoundedRect(666, 72, 114, 340, 14);

        for (let i = 0; i < 5; i++)
        {
            this.drawGemTile(g, 708, 146 + i * 54, 32, this.palette[i]);
        }

        //  Draw all 25 diamond cells
        const pulse = 0.5 + 0.5 * Math.sin(time * 0.006);

        for (const cell of this.cells)
        {
            const ox = cell.shake > 0 ? Math.sin(time * 0.08) * 5 * (cell.shake / 0.35) : 0;
            const cx = cell.x + ox;
            const cy = cell.y;

            if (cell.colorIndex !== -1)
            {
                this.drawGemTile(g, cx, cy, 54, this.palette[cell.colorIndex]);
            }
            else
            {
                const isHover = (this.hoveredCell === cell);
                const valid = (this.state === 'playing' && this.currentColor >= 0) ? this.validateMove(cell, this.currentColor).ok : false;

                g.fillStyle(isHover ? 0x26344f : 0x162138, 0.95);
                g.fillRoundedRect(cx - 27, cy - 27, 54, 54, 10);

                if (this.hintsOn && valid)
                {
                    const hintCol = cell.isCorner && this.cornersPlaced < 4 ? 0xffe066 : 0x38e8ff;
                    g.lineStyle(2.5, hintCol, 0.55 + pulse * 0.45);
                    g.strokeRoundedRect(cx - 27, cy - 27, 54, 54, 10);
                }
                else
                {
                    g.lineStyle(1.5, isHover ? 0x94a3b8 : 0x334155, 0.85);
                    g.strokeRoundedRect(cx - 27, cy - 27, 54, 54, 10);
                }
            }
        }

        //  Top & bottom HUD bars
        hud.fillStyle(0x070b16, 0.88);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);
    }

    drawGemTile (g, cx, cy, size, col)
    {
        const half = size * 0.5;
        const inset = size * 0.16;

        g.fillLinearGradient(cx - half, cy - half, cx + half, cy + half, [ col.hi, col.main, col.lo ]);
        g.fillRoundedRect(cx - half, cy - half, size, size, 10);

        //  Inner faceted bevel highlight
        g.fillStyle(0xffffff, 0.18);
        g.fillRoundedRect(cx - half + inset, cy - half + inset, size - inset * 2, (size - inset * 2) * 0.45, 5);

        g.lineStyle(2, col.hi, 0.85);
        g.strokeRoundedRect(cx - half, cy - half, size, size, 10);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
