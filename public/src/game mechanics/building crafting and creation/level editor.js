class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('spike', 'assets/sprites/spikedball.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.spritesheet('hero', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.sky = this.add.image(400, 300, 'sky').setDisplaySize(800, 600).setTint(0x334155);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Level Editor', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cols = 13;
        this.rows = 8;
        this.cell = 48;
        this.gx = 152;
        this.gy = 96;
        this.mode = 'edit';
        this.selectedBrush = 1;
        this.autoDemo = true;

        //  Tile definitions: 1 Block, 2 Coin, 3 Spike, 4 Spawn, 5 Goal, 0 Erase
        this.palette = [
            { id: 1, name: 'Block', tex: 'crate', frame: null, col: 0x94a3b8 },
            { id: 2, name: 'Coin', tex: 'match3', frame: 'Match3_Icon_28', col: 0xfacc15 },
            { id: 3, name: 'Spike', tex: 'spike', frame: null, col: 0xef4444 },
            { id: 4, name: 'Spawn', tex: 'hero', frame: 4, col: 0x38bdf8 },
            { id: 5, name: 'Goal', tex: 'star', frame: null, col: 0x4ade80 },
            { id: 0, name: 'Erase', tex: null, frame: null, col: 0xf43f5e }
        ];

        //  Editor grid backdrop
        this.add.rectangle(464, 288, 628, 388, 0x0f172a, 0.65).setStrokeStyle(2, 0x475569);
        this.gridShape = this.add.grid(464, 288, 624, 384, 48, 48, 0x0f172a, 0.2, 0x475569, 0.65);

        //  Top mode controls
        this.add.rectangle(256, 66, 208, 32, 0x0f172a, 0.9).setStrokeStyle(2, 0x64748b);
        this.statusText = this.add.text(256, 66, 'EDIT MODE  |  DRAW TILES', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

        this.playBtn = this.add.rectangle(464, 66, 174, 34, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.playBtnText = this.add.text(464, 66, '▶ PLAY TEST', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.playBtn.on('pointerdown', (p, lx, ly, ev) =>
        {
            ev.stopPropagation();
            this.autoDemo = false;
            this.toggleMode();
        });

        const clearBtn = this.add.rectangle(606, 66, 92, 34, 0x334155)
            .setStrokeStyle(2, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(606, 66, 'CLEAR', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        clearBtn.on('pointerdown', (p, lx, ly, ev) =>
        {
            ev.stopPropagation();
            this.autoDemo = false;
            if (this.mode === 'play')
            {
                this.toggleMode();
            }
            this.clearLevel();
        });

        const shareBtn = this.add.rectangle(718, 66, 114, 34, 0x1d4ed8)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(718, 66, 'SHARE CODE', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        shareBtn.on('pointerdown', (p, lx, ly, ev) =>
        {
            ev.stopPropagation();
            this.autoDemo = false;
            const tiles = this.level.flat().filter((v) => v > 0).length;
            this.statusText.setText(`EXPORTED JSON (${tiles} TILES)!`);
            this.sparks.explode(14, 718, 66);
        });

        //  Left Tile Palette
        this.add.rectangle(76, 288, 124, 388, 0x0f172a, 0.92).setStrokeStyle(2, 0x475569);
        this.paletteBtns = [];
        this.palette.forEach((item, idx) =>
        {
            const py = 132 + idx * 62;
            const bg = this.add.rectangle(76, py, 108, 52, 0x1e293b)
                .setStrokeStyle(2, item.col)
                .setInteractive({ useHandCursor: true });
            if (item.tex)
            {
                const ico = item.frame !== null ? this.add.image(44, py, item.tex, item.frame) : this.add.image(44, py, item.tex);
                if (item.id === 4)
                {
                    ico.setDisplaySize(24, 36);
                }
                else
                {
                    ico.setDisplaySize(32, 32);
                }
            }
            else
            {
                this.add.text(44, py, '✕', { font: 'bold 22px Arial', fill: '#f43f5e' }).setOrigin(0.5);
            }
            this.add.text(68, py, item.name, { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0, 0.5);

            bg.on('pointerdown', (p, lx, ly, ev) =>
            {
                ev.stopPropagation();
                this.autoDemo = false;
                this.selectedBrush = item.id;
                this.refreshPalette();
            });
            this.paletteBtns.push({ id: item.id, bg, col: item.col });
        });

        this.tileSprites = Array.from({ length: this.rows }, () => new Array(this.cols).fill(null));
        this.level = Array.from({ length: this.rows }, () => new Array(this.cols).fill(0));
        this.cursorGfx = this.add.graphics();
        this.hoverCell = { c: 8, r: 5 };

        //  Starter platformer level ready to edit or play-test immediately
        const starter = [
            '.............',
            '.............',
            '.............',
            '.........CC.G',
            '.....CC..BBBB',
            '....BBB......',
            '.P...........',
            'BBBBBSSBBBBBB'
        ];
        const mapChar = { '.': 0, B: 1, C: 2, S: 3, P: 4, G: 5 };
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                this.setTile(c, r, mapChar[starter[r][c]]);
            }
        }

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'hero', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('hero', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Play-test hero & input
        this.player = this.add.sprite(0, 0, 'hero', 4).setScale(0.875).setVisible(false);
        this.pVel = { x: 0, y: 0, onGround: false };
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,S,D,SPACE');

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'green' ],
            lifespan: 420,
            speed: { min: 45, max: 165 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.isDrawing = false;
        this.input.mouse.disableContextMenu();
        this.input.on('pointerdown', (p) =>
        {
            if (this.mode !== 'edit')
            {
                return;
            }
            this.autoDemo = false;
            this.isDrawing = true;
            this.paintPointer(p);
        });
        this.input.on('pointerup', () =>
        {
            this.isDrawing = false;
        });
        this.input.on('pointermove', (p) =>
        {
            if (this.mode !== 'edit')
            {
                return;
            }
            const cell = this.cellAt(p.x, p.y);
            if (cell)
            {
                this.hoverCell = cell;
            }
            if (this.isDrawing)
            {
                this.paintPointer(p);
            }
        });

        //  Subtle edit cursor showcase on a couple open cells until user interacts
        const demoSteps = [ [ 7, 5, 1 ], [ 8, 5, 1 ], [ 7, 4, 2 ], [ 8, 4, 2 ] ];
        let stepIdx = 0;
        this.time.addEvent({
            delay: 650,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo || this.mode !== 'edit')
                {
                    return;
                }
                const [ c, r, id ] = demoSteps[stepIdx];
                this.hoverCell = { c, r };
                this.setTile(c, r, this.level[r][c] === id ? 0 : id);
                stepIdx = (stepIdx + 1) % demoSteps.length;
            }
        });

        this.refreshPalette();

        this.add.text(400, 568, 'Pick a Tile on the left & click/drag on the Grid (Right-click erases) — Click PLAY TEST to run your level!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    refreshPalette ()
    {
        this.paletteBtns.forEach((b) =>
        {
            const active = b.id === this.selectedBrush;
            b.bg.setFillStyle(active ? 0x334155 : 0x1e293b);
            b.bg.setStrokeStyle(active ? 3 : 2, active ? 0xfacc15 : b.col);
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

    paintPointer (p)
    {
        const cell = this.cellAt(p.x, p.y);
        if (!cell)
        {
            return;
        }
        const brush = p.rightButtonDown() ? 0 : this.selectedBrush;
        this.setTile(cell.c, cell.r, brush);
    }

    setTile (c, r, id)
    {
        //  Ensure only one Spawn or Goal exists at a time
        if (id === 4 || id === 5)
        {
            for (let rr = 0; rr < this.rows; rr++)
            {
                for (let cc = 0; cc < this.cols; cc++)
                {
                    if (this.level[rr][cc] === id)
                    {
                        this.setTile(cc, rr, 0);
                    }
                }
            }
        }

        this.level[r][c] = id;
        if (this.tileSprites[r][c])
        {
            this.tileSprites[r][c].destroy();
            this.tileSprites[r][c] = null;
        }

        if (id > 0)
        {
            const spec = this.palette.find((p) => p.id === id);
            const cx = this.gx + c * this.cell + this.cell / 2;
            const cy = this.gy + r * this.cell + this.cell / 2;
            const spr = spec.frame !== null ? this.add.image(cx, cy, spec.tex, spec.frame) : this.add.image(cx, cy, spec.tex);
            const size = id === 1 ? 46 : (id === 4 ? 28 : 38);
            spr.setDisplaySize(size, id === 4 ? 42 : size);
            this.tileSprites[r][c] = spr;
        }
    }

    clearLevel ()
    {
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                this.setTile(c, r, r === this.rows - 1 ? 1 : 0);
            }
        }
        this.setTile(1, this.rows - 2, 4);
        this.setTile(this.cols - 2, this.rows - 2, 5);
    }

    toggleMode ()
    {
        this.mode = this.mode === 'edit' ? 'play' : 'edit';
        const playing = this.mode === 'play';

        this.sky.setTint(playing ? 0xffffff : 0x334155);
        this.gridShape.setVisible(!playing);
        this.playBtn.setFillStyle(playing ? 0xd97706 : 0x16a34a);
        this.playBtnText.setText(playing ? '✎ BACK TO EDIT' : '▶ PLAY TEST');
        this.statusText.setText(playing ? 'PLAY MODE  |  ARROWS / WASD' : 'EDIT MODE  |  DRAW TILES');

        //  Restore any collected coins & hide/show spawn marker
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const spr = this.tileSprites[r][c];
                if (spr)
                {
                    spr.setVisible(playing ? this.level[r][c] !== 4 : true);
                }
            }
        }

        if (playing)
        {
            this.spawnPlayer();
        }
        else
        {
            this.player.setVisible(false);
        }
    }

    spawnPlayer ()
    {
        let sc = 1;
        let sr = 6;
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                if (this.level[r][c] === 4)
                {
                    sc = c;
                    sr = r;
                }
            }
        }
        this.player.setPosition(this.gx + sc * this.cell + 24, this.gy + sr * this.cell + 24).setVisible(true);
        this.player.anims.play('dude-turn');
        this.pVel = { x: 0, y: 0, onGround: false };
    }

    isSolid (px, py)
    {
        const cell = this.cellAt(px, py);
        return cell ? this.level[cell.r][cell.c] === 1 : false;
    }

    update (time, delta)
    {
        this.cursorGfx.clear();

        if (this.mode === 'edit')
        {
            const hx = this.gx + this.hoverCell.c * this.cell;
            const hy = this.gy + this.hoverCell.r * this.cell;
            this.cursorGfx.lineStyle(3, 0xfacc15, 0.95);
            this.cursorGfx.strokeRect(hx + 2, hy + 2, this.cell - 4, this.cell - 4);
            return;
        }

        //  Simple grid-based platformer physics for Play-Test mode
        const dt = Math.min(delta / 1000, 0.04);
        const left = this.cursors.left.isDown || this.keys.A.isDown;
        const right = this.cursors.right.isDown || this.keys.D.isDown;
        const jump = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown;

        this.pVel.x = (right ? 220 : 0) - (left ? 220 : 0);
        if (this.pVel.x < 0)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (this.pVel.x > 0)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }
        if (jump && this.pVel.onGround)
        {
            this.pVel.y = -460;
            this.pVel.onGround = false;
        }
        this.pVel.y = Math.min(620, this.pVel.y + 1150 * dt);

        //  Horizontal move & block check
        const nextX = Phaser.Math.Clamp(this.player.x + this.pVel.x * dt, this.gx + 16, this.gx + this.cols * this.cell - 16);
        if (!this.isSolid(nextX + (this.pVel.x > 0 ? 12 : -12), this.player.y - 10) &&
            !this.isSolid(nextX + (this.pVel.x > 0 ? 12 : -12), this.player.y + 14))
        {
            this.player.x = nextX;
        }

        //  Vertical move & floor/ceiling check
        const nextY = this.player.y + this.pVel.y * dt;
        this.pVel.onGround = false;
        if (this.pVel.y >= 0 && (this.isSolid(this.player.x - 10, nextY + 20) || this.isSolid(this.player.x + 10, nextY + 20)))
        {
            const row = Math.floor((nextY + 20 - this.gy) / this.cell);
            this.player.y = this.gy + row * this.cell - 20;
            this.pVel.y = 0;
            this.pVel.onGround = true;
        }
        else if (this.pVel.y < 0 && (this.isSolid(this.player.x - 10, nextY - 18) || this.isSolid(this.player.x + 10, nextY - 18)))
        {
            this.pVel.y = 0;
        }
        else
        {
            this.player.y = nextY;
        }

        if (this.player.y > this.gy + this.rows * this.cell + 20)
        {
            this.spawnPlayer();
            return;
        }

        //  Check Coin, Spike, or Goal overlap
        const cur = this.cellAt(this.player.x, this.player.y);
        if (cur)
        {
            const tile = this.level[cur.r][cur.c];
            const spr = this.tileSprites[cur.r][cur.c];
            if (tile === 2 && spr && spr.visible)
            {
                spr.setVisible(false);
                this.sparks.explode(10, spr.x, spr.y);
            }
            else if (tile === 3)
            {
                this.sparks.explode(14, this.player.x, this.player.y);
                this.spawnPlayer();
            }
            else if (tile === 5)
            {
                this.sparks.explode(26, spr.x, spr.y);
                this.statusText.setText('LEVEL COMPLETE! ★');
                this.spawnPlayer();
            }
        }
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
