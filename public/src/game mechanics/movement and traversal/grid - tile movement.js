class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  12 x 8 tile grid centered inside 800x600
        this.cols = 12;
        this.rows = 8;
        this.tile = 48;
        this.originX = 112;
        this.originY = 112;

        this.add.grid(
            this.originX + (this.cols * this.tile) / 2,
            this.originY + (this.rows * this.tile) / 2,
            this.cols * this.tile,
            this.rows * this.tile,
            this.tile,
            this.tile,
            0x1c2538,
            1,
            0x334460,
            1
        ).setAltFillStyle(0x161f30, 1);

        //  Solid wall cells
        const wallCoords = [
            [ 3, 1 ], [ 3, 2 ], [ 3, 5 ], [ 3, 6 ],
            [ 6, 2 ], [ 6, 3 ], [ 6, 4 ],
            [ 8, 1 ], [ 8, 5 ], [ 8, 6 ]
        ];
        this.walls = new Set();
        for (const [ c, r ] of wallCoords)
        {
            this.walls.add(`${c},${r}`);
            const p = this.cellCenter(c, r);
            this.add.image(p.x, p.y, 'crate').setDisplaySize(44, 44);
        }

        //  Tile highlight & visited breadcrumb graphics
        this.hlGfx = this.add.graphics();
        this.visited = [];

        //  Collectible diamonds locked to grid cells
        this.gems = [];
        const gemCoords = [ [ 4, 1 ], [ 5, 4 ], [ 9, 2 ], [ 10, 5 ], [ 2, 6 ] ];
        for (const [ c, r ] of gemCoords)
        {
            const p = this.cellCenter(c, r);
            const spr = this.add.image(p.x, p.y, 'diamond').setScale(1.0);
            this.gems.push({ col: c, row: r, spr });
        }

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue' ],
            speed: { min: 40, max: 120 },
            scale: { start: 0.25, end: 0 },
            lifespan: 350,
            blendMode: 'ADD',
            emitting: false
        });

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Grid-locked player sprite
        this.col = 1;
        this.row = 3;
        const start = this.cellCenter(this.col, this.row);
        this.player = this.add.sprite(start.x, start.y, 'dude', 4).setScale(0.88);
        this.isMoving = false;
        this.steps = 0;
        this.collected = 0;
        this.visited.push({ col: this.col, row: this.row });

        //  Header & Coordinates HUD
        this.add.text(400, 28, 'Grid / Tile Movement', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.hudText = this.add.text(400, 74, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffd166',
            backgroundColor: '#0c1322cc',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 558, 'ARROW KEYS / WASD to snap tile-by-tile  •  Click any adjacent cell to step there', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#cbd5e1'
        }).setOrigin(0.5);

        //  Auto-demo winding path across the grid (collects all 5 gems and loops back to start)
        this.demoPath = [
            [ 1, 0 ], [ 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 1, 0 ],
            [ 0, -1 ], [ 0, -1 ], [ 0, -1 ], [ -1, 0 ], [ 1, 0 ],
            [ 1, 0 ], [ 1, 0 ], [ 0, 1 ], [ 1, 0 ], [ 1, 0 ],
            [ 0, 1 ], [ 0, 1 ], [ 1, 0 ], [ 0, 1 ], [ 0, -1 ],
            [ -1, 0 ], [ -1, 0 ], [ -1, 0 ], [ 0, 1 ], [ -1, 0 ],
            [ -1, 0 ], [ -1, 0 ], [ 0, 1 ], [ 0, 1 ], [ -1, 0 ],
            [ -1, 0 ], [ 0, -1 ], [ -1, 0 ], [ 0, -1 ], [ 0, -1 ],
            [ 0, -1 ]
        ];
        this.demoStepIdx = 0;
        this.demoTimer = 110;
        this.manual = false;

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            const tc = Math.floor((p.x - this.originX) / this.tile);
            const tr = Math.floor((p.y - this.originY) / this.tile);
            const dc = tc - this.col;
            const dr = tr - this.row;
            if (Math.abs(dc) + Math.abs(dr) === 1)
            {
                this.tryStep(dc, dr);
            }
            else if (tc >= 0 && tc < this.cols && tr >= 0 && tr < this.rows)
            {
                //  Step one tile toward clicked cell along dominant axis
                if (Math.abs(dc) >= Math.abs(dr))
                {
                    this.tryStep(Math.sign(dc), 0);
                }
                else
                {
                    this.tryStep(0, Math.sign(dr));
                }
            }
        });

        this.redrawHighlights();
    }

    cellCenter (col, row)
    {
        return {
            x: this.originX + col * this.tile + this.tile / 2,
            y: this.originY + row * this.tile + this.tile / 2
        };
    }

    tryStep (dc, dr)
    {
        if (this.isMoving || (dc === 0 && dr === 0))
        {
            return;
        }

        const nc = this.col + dc;
        const nr = this.row + dr;
        if (nc < 0 || nc >= this.cols || nr < 0 || nr >= this.rows)
        {
            return;
        }
        if (this.walls.has(`${nc},${nr}`))
        {
            return;
        }

        if (dc < 0)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (dc > 0)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        this.col = nc;
        this.row = nr;
        this.steps++;
        this.isMoving = true;
        this.visited.push({ col: nc, row: nr });
        if (this.visited.length > 10)
        {
            this.visited.shift();
        }

        const target = this.cellCenter(nc, nr);
        this.redrawHighlights();

        this.tweens.add({
            targets: this.player,
            x: target.x,
            y: target.y,
            duration: 130,
            ease: 'Power2',
            onComplete: () =>
            {
                this.isMoving = false;
                for (const g of this.gems)
                {
                    if (g.spr.visible && g.col === this.col && g.row === this.row)
                    {
                        g.spr.setVisible(false);
                        this.collected++;
                        this.sparks.explode(12, target.x, target.y);
                    }
                }
            }
        });
    }

    redrawHighlights ()
    {
        const g = this.hlGfx;
        g.clear();

        //  Breadcrumb trail of stepped cells
        for (let i = 0; i < this.visited.length; i++)
        {
            const cell = this.visited[i];
            const alpha = ((i + 1) / this.visited.length) * 0.32;
            g.fillStyle(0x4cc9f0, alpha);
            g.fillRect(
                this.originX + cell.col * this.tile + 3,
                this.originY + cell.row * this.tile + 3,
                this.tile - 6,
                this.tile - 6
            );
        }

        //  Active target cell outline
        g.lineStyle(3, 0xffd166, 0.95);
        g.strokeRect(
            this.originX + this.col * this.tile + 2,
            this.originY + this.row * this.tile + 2,
            this.tile - 4,
            this.tile - 4
        );

        this.hudText.setText(`TILE: (${this.col}, ${this.row})  |  CELL SIZE: ${this.tile}px  |  STEPS: ${this.steps}  |  GEMS: ${this.collected}`);
    }

    update (time, delta)
    {
        if (!this.manual)
        {
            this.demoTimer += delta;
            if (!this.isMoving && this.demoTimer >= 165)
            {
                this.demoTimer = 0;
                const [ dc, dr ] = this.demoPath[this.demoStepIdx];
                this.demoStepIdx = (this.demoStepIdx + 1) % this.demoPath.length;
                if (this.demoStepIdx === 0)
                {
                    this.gems.forEach((g) => g.spr.setVisible(true));
                }
                this.tryStep(dc, dr);
            }
        }
        else if (!this.isMoving)
        {
            if (this.cursors.left.isDown || this.wasd.A.isDown) this.tryStep(-1, 0);
            else if (this.cursors.right.isDown || this.wasd.D.isDown) this.tryStep(1, 0);
            else if (this.cursors.up.isDown || this.wasd.W.isDown) this.tryStep(0, -1);
            else if (this.cursors.down.isDown || this.wasd.S.isDown) this.tryStep(0, 1);
            else this.player.anims.play('dude-turn');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121826',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
