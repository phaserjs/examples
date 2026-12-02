class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.createTileTextures();

        this.add.text(400, 26, 'Tile Placement', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Board frame (left) & Next Tile control panel (right)
        this.cols = 6;
        this.rows = 5;
        this.tileSize = 84;
        this.ox = 44;
        this.oy = 76;

        const frame = this.add.graphics();
        frame.fillStyle(0x1b2418, 0.92);
        frame.fillRoundedRect(this.ox - 10, this.oy - 10, this.cols * this.tileSize + 20, this.rows * this.tileSize + 20, 12);
        frame.lineStyle(3, 0xd4af37, 0.85);
        frame.strokeRoundedRect(this.ox - 10, this.oy - 10, this.cols * this.tileSize + 20, this.rows * this.tileSize + 20, 12);

        frame.fillStyle(0x0f172a, 0.9);
        frame.fillRoundedRect(574, 66, 194, 440, 14);
        frame.lineStyle(2, 0x38bdf8, 0.8);
        frame.strokeRoundedRect(574, 66, 194, 440, 14);

        this.add.text(671, 86, 'NEXT TILE', { font: 'bold 16px Arial', fill: '#fde68a' }).setOrigin(0.5);
        this.scoreText = this.add.text(671, 292, '', { font: 'bold 16px Arial', fill: '#4ade80' }).setOrigin(0.5);
        this.statusText = this.add.text(671, 336, 'Green cells match\nadjacent roads & grass!', {
            font: '13px Arial',
            fill: '#cbd5e1',
            align: 'center'
        }).setOrigin(0.5);

        //  Tile definitions: edges = [N, E, S, W] ('R' road, 'G' grass)
        this.tileDefs = [
            { key: 'tileStraight', edges: [ 'R', 'G', 'R', 'G' ] },
            { key: 'tileCurve', edges: [ 'R', 'R', 'G', 'G' ] },
            { key: 'tileTee', edges: [ 'R', 'R', 'G', 'R' ] },
            { key: 'tileCross', edges: [ 'R', 'R', 'R', 'R' ] }
        ];

        this.grid = Array.from({ length: this.rows }, () => new Array(this.cols).fill(null));
        this.tileSprites = [];
        this.hintGfx = this.add.graphics().setDepth(5);
        this.placedCount = 0;
        this.autoDemo = true;

        this.preview = this.add.image(671, 168, 'tileCurve')
            .setScale(1.15)
            .setInteractive({ useHandCursor: true });

        this.preview.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.rotateCurrent();
        });

        this.makeButton(671, 246, 150, 34, 'ROTATE 90° (R)', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.rotateCurrent();
        });

        this.makeButton(671, 404, 150, 34, 'SKIP TILE', 0x475569, () =>
        {
            this.autoDemo = false;
            this.drawNextTile();
        });

        this.makeButton(671, 456, 150, 34, 'RESET BOARD', 0xb45309, () =>
        {
            this.autoDemo = false;
            this.resetBoard();
        });

        this.input.keyboard.on('keydown-R', () =>
        {
            this.autoDemo = false;
            this.rotateCurrent();
        });

        //  Interactive grid hit zones
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const cx = this.ox + c * this.tileSize + this.tileSize / 2;
                const cy = this.oy + r * this.tileSize + this.tileSize / 2;
                const z = this.add.zone(cx, cy, this.tileSize, this.tileSize).setInteractive({ useHandCursor: true });
                z.on('pointerdown', () =>
                {
                    this.autoDemo = false;
                    this.tryPlace(c, r);
                });
            }
        }

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green' ],
            lifespan: 400,
            speed: { min: 45, max: 130 },
            scale: { start: 0.32, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

        this.add.text(400, 570, 'Press R or click ROTATE to align roads — click any glowing green cell to extend the shared map', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.resetBoard();

        //  Auto-place a fitting tile shortly after load so tile flight & matching show live
        this.time.delayedCall(500, () =>
        {
            if (this.autoDemo)
            {
                this.autoPlaceStep();
            }
        });

        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.autoPlaceStep();
                }
            }
        });
    }

    createTileTextures ()
    {
        const s = 80;
        const make = (key, dirs) =>
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            g.fillStyle(0x3f8f45, 1);
            g.fillRect(0, 0, s, s);

            //  Subtle meadow patches
            g.fillStyle(0x4ca952, 0.7);
            g.fillCircle(16, 18, 9);
            g.fillCircle(64, 62, 10);
            g.fillStyle(0x2f6f35, 0.65);
            g.fillCircle(62, 18, 7);
            g.fillCircle(18, 64, 7);

            //  Golden cobbled road arms
            g.fillStyle(0x92692c, 1);
            g.fillCircle(s / 2, s / 2, 12);
            if (dirs.includes('N')) g.fillRect(s / 2 - 11, 0, 22, s / 2);
            if (dirs.includes('S')) g.fillRect(s / 2 - 11, s / 2, 22, s / 2);
            if (dirs.includes('W')) g.fillRect(0, s / 2 - 11, s / 2, 22);
            if (dirs.includes('E')) g.fillRect(s / 2, s / 2 - 11, s / 2, 22);

            g.fillStyle(0xeab308, 1);
            g.fillCircle(s / 2, s / 2, 8);
            if (dirs.includes('N')) g.fillRect(s / 2 - 7, 0, 14, s / 2);
            if (dirs.includes('S')) g.fillRect(s / 2 - 7, s / 2, 14, s / 2);
            if (dirs.includes('W')) g.fillRect(0, s / 2 - 7, s / 2, 14);
            if (dirs.includes('E')) g.fillRect(s / 2, s / 2 - 7, s / 2, 14);

            g.lineStyle(2, 0x1e3a20, 1);
            g.strokeRect(1, 1, s - 2, s - 2);
            g.generateTexture(key, s, s);
            g.destroy();
        };

        make('tileStraight', [ 'N', 'S' ]);
        make('tileCurve', [ 'N', 'E' ]);
        make('tileTee', [ 'N', 'E', 'W' ]);
        make('tileCross', [ 'N', 'E', 'S', 'W' ]);
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.7)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerdown', onClick);
        return btn;
    }

    rotatedEdges (def, rotSteps)
    {
        const e = def.edges;
        const r = ((rotSteps % 4) + 4) % 4;
        return [ e[(4 - r) % 4], e[(5 - r) % 4], e[(6 - r) % 4], e[(7 - r) % 4] ];
    }

    resetBoard ()
    {
        this.tileSprites.forEach((s) => s.destroy());
        this.tileSprites.length = 0;
        for (let r = 0; r < this.rows; r++)
        {
            this.grid[r].fill(null);
        }
        this.placedCount = 0;

        //  Pre-seed a seamlessly connected 5-tile Carcassonne road loop
        const seeds = [
            [ 2, 2, 3, 0 ],
            [ 3, 2, 2, 0 ],
            [ 2, 1, 1, 1 ],
            [ 3, 1, 1, 2 ],
            [ 1, 2, 0, 1 ]
        ];
        seeds.forEach(([ c, r, defIdx, rot ]) => this.commitTile(c, r, this.tileDefs[defIdx], rot, true));
        this.drawNextTile(1);
    }

    drawNextTile (forcedIdx)
    {
        this.currentDef = forcedIdx !== undefined ? this.tileDefs[forcedIdx] : Phaser.Utils.Array.GetRandom(this.tileDefs);
        this.currentRot = 0;
        this.preview.setTexture(this.currentDef.key).setAngle(0);
        this.redrawHints();
    }

    rotateCurrent ()
    {
        this.currentRot = (this.currentRot + 1) % 4;
        this.tweens.add({ targets: this.preview, angle: this.currentRot * 90, duration: 140, ease: 'Quad.easeOut' });
        this.redrawHints();
    }

    canPlace (c, r, def, rot)
    {
        if (this.grid[r][c])
        {
            return false;
        }
        const edges = this.rotatedEdges(def, rot);
        const dirs = [ [ 0, -1, 0, 2 ], [ 1, 0, 1, 3 ], [ 0, 1, 2, 0 ], [ -1, 0, 3, 1 ] ];
        let touchesNeighbor = false;

        for (const [ dc, dr, myEdge, oppEdge ] of dirs)
        {
            const nc = c + dc;
            const nr = r + dr;
            if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows)
            {
                continue;
            }
            const nb = this.grid[nr][nc];
            if (nb)
            {
                touchesNeighbor = true;
                if (nb.edges[oppEdge] !== edges[myEdge])
                {
                    return false;
                }
            }
        }
        return touchesNeighbor;
    }

    tryPlace (c, r)
    {
        if (!this.canPlace(c, r, this.currentDef, this.currentRot))
        {
            this.statusText.setText('Edges do not match!\nRotate (R) or pick green cell.').setFill('#f87171');
            return;
        }
        this.commitTile(c, r, this.currentDef, this.currentRot, false);
        this.statusText.setText('Road & meadow matched!\n+10 Map Points').setFill('#4ade80');
        this.drawNextTile();
    }

    commitTile (c, r, def, rot, instant)
    {
        const cx = this.ox + c * this.tileSize + this.tileSize / 2;
        const cy = this.oy + r * this.tileSize + this.tileSize / 2;
        this.grid[r][c] = { edges: this.rotatedEdges(def, rot) };
        this.placedCount++;

        const img = this.add.image(instant ? cx : 671, instant ? cy : 168, def.key).setAngle(rot * 90).setDepth(3);
        this.tileSprites.push(img);

        if (!instant)
        {
            this.tweens.add({
                targets: img,
                x: cx,
                y: cy,
                duration: 360,
                ease: 'Back.easeOut',
                onComplete: () => this.sparks.explode(10, cx, cy)
            });
        }
        this.scoreText.setText(`TILES: ${this.placedCount}  (${this.placedCount * 10} PTS)`);
    }

    autoPlaceStep ()
    {
        if (this.placedCount >= 18)
        {
            this.resetBoard();
            return;
        }
        for (let rot = 0; rot < 4; rot++)
        {
            for (let r = 0; r < this.rows; r++)
            {
                for (let c = 0; c < this.cols; c++)
                {
                    if (this.canPlace(c, r, this.currentDef, rot))
                    {
                        this.currentRot = rot;
                        this.preview.setAngle(rot * 90);
                        this.tryPlace(c, r);
                        return;
                    }
                }
            }
        }
        this.drawNextTile();
    }

    redrawHints ()
    {
        this.hintGfx.clear();
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const x = this.ox + c * this.tileSize + 2;
                const y = this.oy + r * this.tileSize + 2;
                if (this.grid[r][c])
                {
                    continue;
                }
                const valid = this.canPlace(c, r, this.currentDef, this.currentRot);
                this.hintGfx.lineStyle(valid ? 3 : 1, valid ? 0x4ade80 : 0x334155, valid ? 0.95 : 0.45);
                this.hintGfx.strokeRect(x, y, this.tileSize - 4, this.tileSize - 4);
                if (valid)
                {
                    this.hintGfx.fillStyle(0x22c55e, 0.22);
                    this.hintGfx.fillRect(x, y, this.tileSize - 4, this.tileSize - 4);
                }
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
