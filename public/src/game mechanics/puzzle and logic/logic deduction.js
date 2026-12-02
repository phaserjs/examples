class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('mine', 'assets/sprites/mine.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x2d3b55);

        this.cols = 8;
        this.rows = 6;
        this.cell = 60;
        this.ox = 160;
        this.oy = 122;
        this.numColors = [ '', '#38bdf8', '#4ade80', '#fb7185', '#c084fc', '#fbbf24' ];

        this.add.rectangle(400, 302, 498, 378, 0x0b1120, 0.94).setStrokeStyle(3, 0x475569);

        this.add.text(400, 28, 'Logic Deduction', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d16', strokeThickness: 5
        }).setOrigin(0.5);

        this.hudText = this.add.text(400, 74, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        this.flagMode = false;
        this.modeBtn = this.makeBtn(82, 28, 'Mode: Reveal', 0x0284c7, () =>
        {
            this.manual = true;
            this.flagMode = !this.flagMode;
            this.modeBtn.setText(this.flagMode ? 'Mode: Flag' : 'Mode: Reveal')
                .setBackgroundColor(this.flagMode ? '#dc2626' : '#0284c7');
        });

        this.makeBtn(732, 28, 'New Board', 0x334155, () =>
        {
            this.manual = true;
            this.initBoard(true);
        });

        this.add.text(400, 568, 'Left-Click: Reveal tile  |  Right-Click (or Flag Mode): Flag deduced mines using number clues', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.input.mouse.disableContextMenu();
        this.boardGfx = this.add.graphics().setDepth(4);
        this.hlGfx = this.add.graphics().setDepth(12);
        this.labels = this.add.group();

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'green' ],
            speed: { min: 40, max: 140 },
            scale: { start: 0.35, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(16);

        this.manual = false;
        this.initBoard(false);

        //  Interactive click zones per cell
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const zone = this.add.zone(this.ox + c * this.cell + 30, this.oy + r * this.cell + 30, 56, 56)
                    .setInteractive({ useHandCursor: true }).setDepth(10);
                zone.on('pointerdown', (pointer) =>
                {
                    this.manual = true;
                    if (this.gameOver) return;
                    if (pointer.rightButtonDown() || this.flagMode) this.toggleFlag(r, c);
                    else this.reveal(r, c);
                });
            }
        }

        //  Auto-demo steadily deduces flags & safe tiles using real Minesweeper logic
        this.time.addEvent({
            delay: 520,
            loop: true,
            callback: () =>
            {
                if (this.manual) return;
                if (this.gameOver || this.demoSteps.length === 0)
                {
                    this.initBoard(false);
                    return;
                }
                const step = this.demoSteps.shift();
                this.highlightCell(step.r, step.c, step.flag ? 0xf43f5e : 0x4ade80);
                if (step.flag) this.toggleFlag(step.r, step.c);
                else this.reveal(step.r, step.c);
            }
        });
    }

    makeBtn (x, y, label, color, cb)
    {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#' + color.toString(16).padStart(6, '0'),
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(20);
        btn.on('pointerdown', cb);
        return btn;
    }

    initBoard (random)
    {
        this.gameOver = false;
        this.hlGfx.clear();
        this.board = Array.from({ length: this.rows }, () =>
            Array.from({ length: this.cols }, () => ({ mine: false, open: false, flag: false, count: 0 }))
        );

        const presetMines = [ [ 0, 2 ], [ 1, 5 ], [ 2, 2 ], [ 3, 4 ], [ 4, 1 ], [ 4, 6 ], [ 5, 4 ] ];
        if (!random)
        {
            presetMines.forEach(([ r, c ]) => { this.board[r][c].mine = true; });
        }
        else
        {
            let placed = 0;
            while (placed < 8)
            {
                const r = Phaser.Math.Between(0, this.rows - 1);
                const c = Phaser.Math.Between(0, this.cols - 1);
                if (!this.board[r][c].mine) { this.board[r][c].mine = true; placed++; }
            }
        }

        //  Compute adjacent mine counts
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                let n = 0;
                for (let dr = -1; dr <= 1; dr++)
                {
                    for (let dc = -1; dc <= 1; dc++)
                    {
                        if (this.board[r + dr]?.[c + dc]?.mine) n++;
                    }
                }
                this.board[r][c].count = n;
            }
        }

        if (!random)
        {
            //  Pre-open a rich clue pocket so numbers & deductions are visible immediately on load
            this.reveal(0, 0, true);
            this.reveal(2, 7, true);
            this.reveal(1, 3, true);
            this.toggleFlag(0, 2, true);
            this.toggleFlag(2, 2, true);
            this.demoSteps = [
                { r: 1, c: 5, flag: true },
                { r: 3, c: 4, flag: true },
                { r: 3, c: 2, flag: false },
                { r: 4, c: 1, flag: true },
                { r: 4, c: 6, flag: true },
                { r: 5, c: 4, flag: true }
            ];
        }
        this.renderBoard();
    }

    highlightCell (r, c, color)
    {
        this.hlGfx.clear();
        this.hlGfx.lineStyle(4, color, 1);
        this.hlGfx.strokeRoundedRect(this.ox + c * this.cell + 3, this.oy + r * this.cell + 3, 54, 54, 6);
    }

    toggleFlag (r, c, silent = false)
    {
        const cell = this.board[r][c];
        if (cell.open) return;
        cell.flag = !cell.flag;
        if (!silent) this.renderBoard();
    }

    reveal (r, c, silent = false)
    {
        const cell = this.board[r]?.[c];
        if (!cell || cell.open || cell.flag) return;
        cell.open = true;

        if (cell.mine)
        {
            this.gameOver = true;
            this.burst.explode(24, this.ox + c * this.cell + 30, this.oy + r * this.cell + 30);
            for (let rr = 0; rr < this.rows; rr++)
            {
                for (let cc = 0; cc < this.cols; cc++)
                {
                    if (this.board[rr][cc].mine) this.board[rr][cc].open = true;
                }
            }
        }
        else if (cell.count === 0)
        {
            for (let dr = -1; dr <= 1; dr++)
            {
                for (let dc = -1; dc <= 1; dc++) this.reveal(r + dr, c + dc, true);
            }
        }
        if (!silent) this.renderBoard();
    }

    renderBoard ()
    {
        this.boardGfx.clear();
        this.labels.clear(true, true);

        let mines = 0;
        let flags = 0;
        let closedSafe = 0;

        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const cell = this.board[r][c];
                const x = this.ox + c * this.cell;
                const y = this.oy + r * this.cell;
                if (cell.mine) mines++;
                if (cell.flag) flags++;
                if (!cell.mine && !cell.open) closedSafe++;

                if (cell.open)
                {
                    this.boardGfx.fillStyle(cell.mine ? 0x7f1d1d : 0x162033, 1);
                    this.boardGfx.fillRoundedRect(x + 3, y + 3, 54, 54, 6);
                    this.boardGfx.lineStyle(1.5, 0x334155, 1);
                    this.boardGfx.strokeRoundedRect(x + 3, y + 3, 54, 54, 6);

                    if (cell.mine)
                    {
                        this.labels.add(this.add.image(x + 30, y + 30, 'mine').setDisplaySize(34, 34).setDepth(6));
                    }
                    else if (cell.count > 0)
                    {
                        this.labels.add(this.add.text(x + 30, y + 30, String(cell.count), {
                            fontFamily: 'Arial', fontSize: '26px', fontStyle: 'bold',
                            color: this.numColors[cell.count] || '#ffffff'
                        }).setOrigin(0.5).setDepth(6));
                    }
                }
                else
                {
                    this.boardGfx.fillStyle(0x334155, 1);
                    this.boardGfx.fillRoundedRect(x + 3, y + 3, 54, 54, 6);
                    this.boardGfx.lineStyle(2, 0x64748b, 1);
                    this.boardGfx.strokeRoundedRect(x + 3, y + 3, 54, 54, 6);

                    if (cell.flag)
                    {
                        //  Crisp vector red flag icon
                        this.boardGfx.fillStyle(0xf8fafc, 1);
                        this.boardGfx.fillRect(x + 25, y + 14, 3, 30);
                        this.boardGfx.fillStyle(0xf43f5e, 1);
                        this.boardGfx.fillTriangle(x + 28, y + 14, x + 46, y + 22, x + 28, y + 30);
                        this.boardGfx.fillStyle(0x94a3b8, 1);
                        this.boardGfx.fillRect(x + 18, y + 43, 18, 4);
                    }
                }
            }
        }

        if (closedSafe === 0 && !this.gameOver)
        {
            this.gameOver = true;
            this.hudText.setText('BOARD SOLVED — ALL MINES DEDUCED!').setColor('#4ade80');
        }
        else if (this.gameOver)
        {
            this.hudText.setText('BOOM! CLICK "NEW BOARD" TO TRY AGAIN').setColor('#fb7185');
        }
        else
        {
            this.hudText.setText(`MINES: ${mines}   |   FLAGGED: ${flags}   |   SAFE LEFT: ${closedSafe}`).setColor('#fde047');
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
