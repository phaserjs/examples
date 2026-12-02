class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('gems', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x3a2f6b);

        this.size = 6;
        this.cell = 66;
        this.ox = 202;
        this.oy = 104;
        this.gemFrames = [ 'Match3_Icon_17', 'Match3_Icon_18', 'Match3_Icon_21', 'Match3_Icon_22', 'Match3_Icon_23' ];

        this.add.rectangle(400, 302, 412, 412, 0x11152b, 0.92).setStrokeStyle(3, 0x818cf8);
        this.add.grid(400, 302, 396, 396, 66, 66, 0x1b2140, 0.9, 0x313c6b, 0.7)
            .setAltFillStyle(0x232b52, 0.9);

        this.add.text(400, 28, 'Match-3', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0c0a20', strokeThickness: 5
        }).setOrigin(0.5);

        this.hudText = this.add.text(400, 68, 'SCORE: 0   |   COMBO: x1', {
            fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#fde047'
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Click two adjacent gems to swap & match 3+ of a kind  |  Cascades refill automatically', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.selectBox = this.add.rectangle(0, 0, 60, 60).setStrokeStyle(4, 0xfef08a).setVisible(false).setDepth(10);
        this.matchGfx = this.add.graphics().setDepth(9);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white', 'red' ],
            speed: { min: 50, max: 160 },
            scale: { start: 0.45, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.score = 0;
        this.combo = 1;
        this.busy = false;
        this.selected = null;
        this.manual = false;

        //  Craft an initial board with a clean central swap ready for immediate demonstration
        const seed = [
            [ 0, 1, 2, 3, 4, 1 ],
            [ 2, 3, 4, 0, 1, 2 ],
            [ 1, 0, 2, 0, 0, 3 ],
            [ 3, 2, 0, 4, 3, 1 ],
            [ 4, 1, 3, 2, 1, 4 ],
            [ 2, 4, 1, 3, 0, 2 ]
        ];

        this.board = Array.from({ length: this.size }, () => Array(this.size).fill(null));
        for (let r = 0; r < this.size; r++)
        {
            for (let c = 0; c < this.size; c++)
            {
                this.spawnGem(r, c, seed[r][c], false);
            }
        }

        //  Auto-demo swaps (2,1) & (2,2) shortly after load, then continues finding valid swaps
        this.time.delayedCall(350, () =>
        {
            if (!this.manual && !this.busy) this.swapCells(2, 1, 2, 2);
        });

        this.time.addEvent({
            delay: 1900,
            loop: true,
            callback: () =>
            {
                if (this.manual || this.busy) return;
                const move = this.findValidMove();
                if (move) this.swapCells(move.r1, move.c1, move.r2, move.c2);
            }
        });
    }

    cellPos (r, c)
    {
        return { x: this.ox + c * this.cell + this.cell / 2, y: this.oy + r * this.cell + this.cell / 2 };
    }

    spawnGem (r, c, type, dropIn = true)
    {
        const { x, y } = this.cellPos(r, c);
        const spr = this.add.image(x, dropIn ? this.oy - 40 : y, 'gems', this.gemFrames[type])
            .setDisplaySize(50, 50)
            .setInteractive({ useHandCursor: true })
            .setDepth(5);

        const tile = { r, c, type, spr };
        spr.on('pointerdown', () =>
        {
            this.manual = true;
            this.onGemClick(tile);
        });
        this.board[r][c] = tile;

        if (dropIn)
        {
            this.tweens.add({ targets: spr, y, duration: 280, ease: 'Bounce.easeOut' });
        }
        return tile;
    }

    onGemClick (tile)
    {
        if (this.busy) return;
        if (!this.selected)
        {
            this.selected = tile;
            const { x, y } = this.cellPos(tile.r, tile.c);
            this.selectBox.setPosition(x, y).setVisible(true);
            return;
        }

        const a = this.selected;
        this.selected = null;
        this.selectBox.setVisible(false);

        if (Math.abs(a.r - tile.r) + Math.abs(a.c - tile.c) === 1)
        {
            this.swapCells(a.r, a.c, tile.r, tile.c);
        }
    }

    swapCells (r1, c1, r2, c2)
    {
        this.busy = true;
        this.combo = 1;
        const a = this.board[r1][c1];
        const b = this.board[r2][c2];
        this.board[r1][c1] = b; b.r = r1; b.c = c1;
        this.board[r2][c2] = a; a.r = r2; a.c = c2;

        const pA = this.cellPos(a.r, a.c);
        const pB = this.cellPos(b.r, b.c);
        this.tweens.add({ targets: a.spr, x: pA.x, y: pA.y, duration: 190, ease: 'Quad.easeInOut' });
        this.tweens.add({
            targets: b.spr, x: pB.x, y: pB.y, duration: 190, ease: 'Quad.easeInOut',
            onComplete: () =>
            {
                const matches = this.findMatches();
                if (matches.length === 0)
                {
                    //  Bounce invalid swap back
                    this.board[r1][c1] = a; a.r = r1; a.c = c1;
                    this.board[r2][c2] = b; b.r = r2; b.c = c2;
                    const oA = this.cellPos(r1, c1);
                    const oB = this.cellPos(r2, c2);
                    this.tweens.add({ targets: a.spr, x: oA.x, y: oA.y, duration: 170 });
                    this.tweens.add({ targets: b.spr, x: oB.x, y: oB.y, duration: 170, onComplete: () => { this.busy = false; } });
                }
                else
                {
                    this.resolveMatches(matches);
                }
            }
        });
    }

    findMatches ()
    {
        const matched = new Set();
        for (let r = 0; r < this.size; r++)
        {
            for (let c = 0; c < this.size - 2; c++)
            {
                const t = this.board[r][c].type;
                if (t === this.board[r][c + 1].type && t === this.board[r][c + 2].type)
                {
                    matched.add(this.board[r][c]);
                    matched.add(this.board[r][c + 1]);
                    matched.add(this.board[r][c + 2]);
                }
            }
        }
        for (let c = 0; c < this.size; c++)
        {
            for (let r = 0; r < this.size - 2; r++)
            {
                const t = this.board[r][c].type;
                if (t === this.board[r + 1][c].type && t === this.board[r + 2][c].type)
                {
                    matched.add(this.board[r][c]);
                    matched.add(this.board[r + 1][c]);
                    matched.add(this.board[r + 2][c]);
                }
            }
        }
        return [ ...matched ];
    }

    resolveMatches (matches)
    {
        this.score += matches.length * 50 * this.combo;
        this.hudText.setText(`SCORE: ${this.score}   |   COMBO: x${this.combo}`);

        this.matchGfx.clear();
        this.matchGfx.lineStyle(4, 0xfef08a, 1);
        for (const tile of matches)
        {
            const { x, y } = this.cellPos(tile.r, tile.c);
            this.matchGfx.strokeRoundedRect(x - 30, y - 30, 60, 60, 10);
            this.burst.explode(10, x, y);
            this.tweens.add({ targets: tile.spr, scale: 0, duration: 220, ease: 'Back.easeIn' });
        }

        this.time.delayedCall(260, () =>
        {
            this.matchGfx.clear();
            for (const tile of matches)
            {
                tile.spr.destroy();
                this.board[tile.r][tile.c] = null;
            }
            this.collapseAndRefill();
        });
    }

    collapseAndRefill ()
    {
        for (let c = 0; c < this.size; c++)
        {
            let writeRow = this.size - 1;
            for (let r = this.size - 1; r >= 0; r--)
            {
                if (this.board[r][c])
                {
                    if (r !== writeRow)
                    {
                        const tile = this.board[r][c];
                        this.board[writeRow][c] = tile;
                        this.board[r][c] = null;
                        tile.r = writeRow;
                        this.tweens.add({ targets: tile.spr, y: this.cellPos(writeRow, c).y, duration: 260, ease: 'Bounce.easeOut' });
                    }
                    writeRow--;
                }
            }
            for (let r = writeRow; r >= 0; r--)
            {
                this.spawnGem(r, c, Phaser.Math.Between(0, this.gemFrames.length - 1), true);
            }
        }

        this.time.delayedCall(340, () =>
        {
            const next = this.findMatches();
            if (next.length > 0)
            {
                this.combo++;
                this.resolveMatches(next);
            }
            else
            {
                this.busy = false;
            }
        });
    }

    findValidMove ()
    {
        for (let r = 0; r < this.size; r++)
        {
            for (let c = 0; c < this.size; c++)
            {
                for (const [ dr, dc ] of [ [ 0, 1 ], [ 1, 0 ] ])
                {
                    const nr = r + dr;
                    const nc = c + dc;
                    if (nr >= this.size || nc >= this.size) continue;
                    const a = this.board[r][c];
                    const b = this.board[nr][nc];
                    this.board[r][c] = b; this.board[nr][nc] = a;
                    const ok = this.findMatches().length > 0;
                    this.board[r][c] = a; this.board[nr][nc] = b;
                    if (ok) return { r1: r, c1: c, r2: nr, c2: nc };
                }
            }
        }
        return null;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121028',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
