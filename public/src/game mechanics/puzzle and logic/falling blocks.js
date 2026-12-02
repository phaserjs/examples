class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('block', 'assets/sprites/crate32.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x2d3561);

        this.cols = 10;
        this.rows = 16;
        this.cell = 28;
        this.wx = 200;
        this.wy = 76;

        //  Well backdrop and subtle inner grid
        this.add.rectangle(this.wx + 140, this.wy + 224, 288, 456, 0x0b1020, 0.94)
            .setStrokeStyle(3, 0x475569);
        this.add.grid(this.wx + 140, this.wy + 224, 280, 448, 28, 28, 0x0f172a, 0.5, 0x1e293b, 0.7);

        //  Right HUD panel: Next piece & score
        this.add.rectangle(615, 220, 190, 260, 0x0f172a, 0.9).setStrokeStyle(2, 0x38bdf8);
        this.add.text(615, 110, 'NEXT PIECE', {
            fontFamily: 'monospace', fontSize: '14px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        this.scoreText = this.add.text(615, 240, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#f8fafc', align: 'center'
        }).setOrigin(0.5);

        this.banner = this.add.text(this.wx + 140, 260, 'LINE CLEAR!', {
            fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold',
            color: '#4ade80', stroke: '#052e16', strokeThickness: 6
        }).setOrigin(0.5).setDepth(20).setAlpha(0);

        this.add.text(400, 28, 'Falling Blocks', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#090d1a', strokeThickness: 5
        }).setOrigin(0.5);

        this.add.text(400, 568, 'Left / Right: Move  |  Up: Rotate  |  Down: Soft Drop  |  Space: Hard Drop', {
            fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 60, max: 200 },
            scale: { start: 0.4, end: 0 },
            lifespan: 500,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        this.shapes = [
            { m: [ [ 1, 1 ], [ 1, 1 ] ], color: 0xfacc15 },
            { m: [ [ 1, 1, 1, 1 ] ], color: 0x38bdf8 },
            { m: [ [ 0, 1, 0 ], [ 1, 1, 1 ] ], color: 0xc084fc },
            { m: [ [ 1, 1, 0 ], [ 0, 1, 1 ] ], color: 0xf43f5e },
            { m: [ [ 0, 1, 1 ], [ 1, 1, 0 ] ], color: 0x4ade80 },
            { m: [ [ 1, 0, 0 ], [ 1, 1, 1 ] ], color: 0xf97316 }
        ];

        this.boardGfx = this.add.graphics().setDepth(5);
        this.blockPool = this.add.group();
        this.manual = false;
        this.lines = 0;
        this.score = 0;
        this.dropTimer = 0;

        this.initWell();

        this.input.keyboard.on('keydown', (e) =>
        {
            if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.manual = true; this.shift(-1, 0); }
            else if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.manual = true; this.shift(1, 0); }
            else if (e.code === 'ArrowDown' || e.code === 'KeyS') { this.manual = true; this.stepDown(); }
            else if (e.code === 'ArrowUp' || e.code === 'KeyW') { this.manual = true; this.rotate(); }
            else if (e.code === 'Space') { this.manual = true; while (this.shift(0, 1)) {} this.lockPiece(); }
        });
    }

    initWell ()
    {
        this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(0));

        //  Pre-fill bottom 3 rows with a clean 2-wide O-block slot ready for a dramatic line clear!
        const palette = [ 0x38bdf8, 0xc084fc, 0x4ade80, 0xf97316, 0xf43f5e ];
        for (let c = 0; c < this.cols; c++)
        {
            if (c !== 4 && c !== 5)
            {
                this.grid[15][c] = palette[c % palette.length];
                this.grid[14][c] = palette[(c + 2) % palette.length];
            }
            if (c < 3 || c > 6) this.grid[13][c] = palette[(c + 1) % palette.length];
        }

        //  Active O-piece starts partway down above the exact gap
        this.piece = { m: [ [ 1, 1 ], [ 1, 1 ] ], color: 0xfacc15, x: 4, y: 5 };
        this.nextShape = this.shapes[1];
        this.renderWell();
    }

    collides (m, px, py)
    {
        for (let r = 0; r < m.length; r++)
        {
            for (let c = 0; c < m[r].length; c++)
            {
                if (!m[r][c]) continue;
                const nx = px + c;
                const ny = py + r;
                if (nx < 0 || nx >= this.cols || ny >= this.rows) return true;
                if (ny >= 0 && this.grid[ny][nx]) return true;
            }
        }
        return false;
    }

    shift (dx, dy)
    {
        if (!this.collides(this.piece.m, this.piece.x + dx, this.piece.y + dy))
        {
            this.piece.x += dx;
            this.piece.y += dy;
            this.renderWell();
            return true;
        }
        return false;
    }

    rotate ()
    {
        const m = this.piece.m;
        const rot = m[0].map((_, i) => m.map((row) => row[i]).reverse());
        if (!this.collides(rot, this.piece.x, this.piece.y))
        {
            this.piece.m = rot;
            this.renderWell();
        }
    }

    stepDown ()
    {
        if (!this.shift(0, 1))
        {
            this.lockPiece();
        }
    }

    lockPiece ()
    {
        const { m, x, y, color } = this.piece;
        for (let r = 0; r < m.length; r++)
        {
            for (let c = 0; c < m[r].length; c++)
            {
                if (m[r][c] && y + r >= 0) this.grid[y + r][x + c] = color;
            }
        }

        let cleared = 0;
        for (let r = this.rows - 1; r >= 0; r--)
        {
            if (this.grid[r].every((v) => v !== 0))
            {
                this.burst.explode(22, this.wx + 140, this.wy + r * this.cell + 14);
                this.grid.splice(r, 1);
                this.grid.unshift(Array(this.cols).fill(0));
                cleared++;
                r++;
            }
        }

        if (cleared > 0)
        {
            this.lines += cleared;
            this.score += cleared * 100 * cleared;
            this.banner.setText(cleared > 1 ? `${cleared}x LINE CLEAR!` : 'LINE CLEAR!').setAlpha(1).setY(280);
            this.tweens.add({ targets: this.banner, y: 220, alpha: 0, duration: 900, ease: 'Quad.easeOut' });
        }

        const shape = this.nextShape;
        this.nextShape = Phaser.Utils.Array.GetRandom(this.shapes);
        this.piece = { m: shape.m.map((r) => [ ...r ]), color: shape.color, x: 3, y: 0 };

        if (this.collides(this.piece.m, this.piece.x, this.piece.y))
        {
            this.initWell();
            return;
        }
        this.renderWell();
    }

    renderWell ()
    {
        this.blockPool.clear(true, true);
        this.boardGfx.clear();

        const drawTile = (px, py, color, alpha = 1) =>
        {
            const img = this.add.image(px, py, 'block').setDisplaySize(26, 26).setTint(color).setAlpha(alpha).setDepth(6);
            this.blockPool.add(img);
        };

        //  Settled blocks
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                if (this.grid[r][c])
                {
                    drawTile(this.wx + c * this.cell + 14, this.wy + r * this.cell + 14, this.grid[r][c]);
                }
            }
        }

        //  Ghost drop preview
        let gy = this.piece.y;
        while (!this.collides(this.piece.m, this.piece.x, gy + 1)) gy++;
        this.boardGfx.lineStyle(2.5, this.piece.color, 0.85);
        for (let r = 0; r < this.piece.m.length; r++)
        {
            for (let c = 0; c < this.piece.m[r].length; c++)
            {
                if (this.piece.m[r][c])
                {
                    this.boardGfx.strokeRect(this.wx + (this.piece.x + c) * this.cell + 2, this.wy + (gy + r) * this.cell + 2, 24, 24);
                    drawTile(this.wx + (this.piece.x + c) * this.cell + 14, this.wy + (this.piece.y + r) * this.cell + 14, this.piece.color);
                }
            }
        }

        //  Next piece preview
        const nm = this.nextShape.m;
        const ox = 615 - (nm[0].length * 28) / 2 + 14;
        const oy = 158 - (nm.length * 28) / 2 + 14;
        for (let r = 0; r < nm.length; r++)
        {
            for (let c = 0; c < nm[r].length; c++)
            {
                if (nm[r][c]) drawTile(ox + c * 28, oy + r * 28, this.nextShape.color);
            }
        }

        this.scoreText.setText(`SCORE\n${this.score}\n\nLINES\n${this.lines}`);
    }

    update (time, delta)
    {
        this.dropTimer += delta;
        const rate = this.manual ? 460 : 250;
        if (this.dropTimer >= rate)
        {
            this.dropTimer = 0;
            this.stepDown();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1020',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
