class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('rock', 'assets/skies/darkstone.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('enemy', 'assets/sprites/ghost.png');
        this.load.image('gem', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Top sky strip & dark stone cavern revealed wherever soil is dug away
        this.add.image(400, 58, 'sky').setDisplaySize(800, 120).setDepth(0);
        this.add.image(400, 355, 'rock').setDisplaySize(800, 490).setTint(0x3f2e24).setDepth(1);

        //  Grid backing the carved tunnel network so enemies strictly follow player-dug tunnels
        this.cols = 20;
        this.rows = 11;
        this.cellSize = 38;
        this.gridLeft = 20;
        this.gridTop = 122;

        //  Phaser 4 RenderTexture for rich multi-strata destructible soil
        this.soil = this.add.renderTexture(0, 118, 800, 482).setOrigin(0).setDepth(2);
        this.brush = this.make.graphics({ add: false });
        this.brush.fillStyle(0xffffff, 1);
        this.brush.fillCircle(0, 0, 23);

        //  Green grass surface strip
        this.grassGfx = this.add.graphics().setDepth(3);
        this.grassGfx.fillStyle(0x22c55e, 1);
        this.grassGfx.fillRect(0, 108, 800, 14);
        this.grassGfx.fillStyle(0x16a34a, 1);
        this.grassGfx.fillRect(0, 116, 800, 6);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 45, max: 130 },
            scale: { start: 0.35, end: 0 },
            lifespan: 260,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        this.player = this.add.sprite(0, 0, 'player', 4).setScale(0.78).setDepth(6);
        this.enemies = [];
        this.gems = [];
        this.score = 0;
        this.dugCells = 0;
        this.manualControl = false;

        //  HUD
        this.add.text(400, 26, 'Digging', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.statText = this.add.text(24, 22, 'TUNNELS: 0%  •  SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.resetBtn = this.add.text(776, 22, 'RESET EARTH [R]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#4ade80', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.resetBtn.on('pointerdown', () => this.resetEarth());

        this.add.text(400, 568, 'Arrows / WASD or Drag underground to carve tunnels  •  Red enemies follow only through tunnels you dig!', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#f8fafc', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.input.keyboard.on('keydown-R', () => this.resetEarth());
        this.input.on('pointermove', (p) =>
        {
            if (p.isDown && p.y > 115)
            {
                this.manualControl = true;
                this.dragTarget = { x: p.x, y: p.y };
            }
        });
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 115)
            {
                this.manualControl = true;
                this.dragTarget = { x: p.x, y: p.y };
            }
        });

        this.resetEarth();
    }

    cellToWorld (c, r)
    {
        return {
            x: this.gridLeft + c * this.cellSize + this.cellSize / 2,
            y: this.gridTop + r * this.cellSize + this.cellSize / 2
        };
    }

    worldToCell (x, y)
    {
        return {
            c: Phaser.Math.Clamp(Math.floor((x - this.gridLeft) / this.cellSize), 0, this.cols - 1),
            r: Phaser.Math.Clamp(Math.floor((y - this.gridTop) / this.cellSize), 0, this.rows - 1)
        };
    }

    resetEarth ()
    {
        //  Paint 4 warm Dig Dug earth strata onto the Phaser 4 RenderTexture
        this.soil.clear();
        this.soil.fill(0xc26a26, 1, 0, 0, 800, 108);
        this.soil.fill(0xa14b1c, 1, 0, 108, 800, 114);
        this.soil.fill(0x7f3216, 1, 0, 222, 800, 118);
        this.soil.fill(0x591f10, 1, 0, 340, 800, 142);

        this.grid = Array.from({ length: this.rows }, () => Array(this.cols).fill(false));
        this.dugCells = 0;

        //  Pre-carve a smooth continuous starting tunnel so the mechanic is unmistakable immediately!
        const starterPath = [
            [ 2, 0 ], [ 2, 1 ], [ 2, 2 ], [ 3, 2 ], [ 4, 2 ], [ 5, 2 ], [ 6, 2 ],
            [ 6, 3 ], [ 6, 4 ], [ 6, 5 ], [ 7, 5 ], [ 8, 5 ], [ 9, 5 ], [ 10, 5 ], [ 11, 5 ],
            [ 11, 4 ], [ 11, 3 ], [ 12, 3 ], [ 13, 3 ]
        ];
        for (let i = 0; i < starterPath.length; i++)
        {
            const [ c, r ] = starterPath[i];
            this.carveCell(c, r, false);
            if (i > 0)
            {
                const p0 = this.cellToWorld(starterPath[i - 1][0], starterPath[i - 1][1]);
                const p1 = this.cellToWorld(c, r);
                for (let s = 1; s <= 3; s++)
                {
                    const t = s / 4;
                    this.soil.erase(this.brush, Phaser.Math.Linear(p0.x, p1.x, t), Phaser.Math.Linear(p0.y, p1.y, t) - 118);
                }
            }
        }
        this.soil.render();

        //  Place player at the tunnel frontier
        const start = this.cellToWorld(13, 3);
        this.player.setPosition(start.x, start.y).anims.play('dude-turn');
        this.autoWaypoints = [
            [ 16, 3 ], [ 16, 7 ], [ 12, 7 ], [ 12, 9 ], [ 4, 9 ], [ 4, 6 ], [ 8, 6 ]
        ];
        this.autoIdx = 0;

        //  Place 2 bright subterranean monsters following behind inside the carved tunnel
        for (const e of this.enemies) e.sprite.destroy();
        const e1Pos = this.cellToWorld(5, 2);
        const e2Pos = this.cellToWorld(8, 5);
        this.enemies = [
            { sprite: this.add.sprite(e1Pos.x, e1Pos.y, 'enemy').setScale(0.38).setTint(0xff4d6d).setDepth(5), speed: 92, path: [] },
            { sprite: this.add.sprite(e2Pos.x, e2Pos.y, 'enemy').setScale(0.38).setTint(0xfb923c).setDepth(5), speed: 82, path: [] }
        ];

        //  Bury gleaming gems throughout the untouched earth
        for (const g of this.gems) g.destroy();
        this.gems = [];
        const gemCells = [ [ 16, 3 ], [ 16, 7 ], [ 12, 9 ], [ 4, 9 ], [ 15, 1 ], [ 3, 6 ] ];
        for (const [ c, r ] of gemCells)
        {
            const pt = this.cellToWorld(c, r);
            this.gems.push(this.add.image(pt.x, pt.y, 'gem').setScale(0.85).setDepth(4));
        }

        this.updateHud();
    }

    carveAt (wx, wy)
    {
        this.soil.erase(this.brush, wx, wy - 118).render();
        const { c, r } = this.worldToCell(wx, wy);
        if (!this.grid[r][c])
        {
            this.grid[r][c] = true;
            this.dugCells++;
            this.sparks.explode(4, wx, wy);
            this.updateHud();
        }
    }

    carveCell (c, r, commit = true)
    {
        const pt = this.cellToWorld(c, r);
        this.soil.erase(this.brush, pt.x, pt.y - 118);
        if (!this.grid[r][c])
        {
            this.grid[r][c] = true;
            this.dugCells++;
        }
        if (commit) this.soil.render();
    }

    //  BFS shortest path restricted strictly to dug tunnel cells!
    findTunnelStep (fromX, fromY, toX, toY)
    {
        const start = this.worldToCell(fromX, fromY);
        const goal = this.worldToCell(toX, toY);
        if (start.c === goal.c && start.r === goal.r) return this.cellToWorld(goal.c, goal.r);

        const queue = [ [ start.c, start.r ] ];
        const visited = new Set([ `${start.c},${start.r}` ]);
        const parent = {};
        const dirs = [ [ 1, 0 ], [ -1, 0 ], [ 0, 1 ], [ 0, -1 ] ];
        let found = false;

        while (queue.length > 0)
        {
            const [ c, r ] = queue.shift();
            if (c === goal.c && r === goal.r) { found = true; break; }

            for (const [ dc, dr ] of dirs)
            {
                const nc = c + dc;
                const nr = r + dr;
                const key = `${nc},${nr}`;
                if (nc >= 0 && nc < this.cols && nr >= 0 && nr < this.rows && this.grid[nr][nc] && !visited.has(key))
                {
                    visited.add(key);
                    parent[key] = [ c, r ];
                    queue.push([ nc, nr ]);
                }
            }
        }

        if (!found) return null;

        let cur = [ goal.c, goal.r ];
        while (parent[`${cur[0]},${cur[1]}`])
        {
            const prev = parent[`${cur[0]},${cur[1]}`];
            if (prev[0] === start.c && prev[1] === start.r) break;
            cur = prev;
        }
        return this.cellToWorld(cur[0], cur[1]);
    }

    updateHud ()
    {
        const pct = Math.round((this.dugCells / (this.cols * this.rows)) * 100);
        this.statText.setText(`TUNNELS: ${pct}%  •  SCORE: ${this.score}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;
        let vy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) { vx = -165; this.manualControl = true; this.dragTarget = null; }
        else if (this.cursors.right.isDown || this.wasd.D.isDown) { vx = 165; this.manualControl = true; this.dragTarget = null; }
        else if (this.cursors.up.isDown || this.wasd.W.isDown) { vy = -165; this.manualControl = true; this.dragTarget = null; }
        else if (this.cursors.down.isDown || this.wasd.S.isDown) { vy = 165; this.manualControl = true; this.dragTarget = null; }

        if (this.manualControl && this.dragTarget)
        {
            const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.dragTarget.x, this.dragTarget.y);
            if (d > 8)
            {
                const dx = this.dragTarget.x - this.player.x;
                const dy = this.dragTarget.y - this.player.y;
                if (Math.abs(dx) > Math.abs(dy)) vx = Math.sign(dx) * 165;
                else vy = Math.sign(dy) * 165;
            }
        }
        else if (!this.manualControl)
        {
            const wp = this.autoWaypoints[this.autoIdx];
            const tgt = this.cellToWorld(wp[0], wp[1]);
            const dx = tgt.x - this.player.x;
            const dy = tgt.y - this.player.y;
            if (Math.abs(dx) > 6) vx = Math.sign(dx) * 135;
            else if (Math.abs(dy) > 6) vy = Math.sign(dy) * 135;
            else this.autoIdx = (this.autoIdx + 1) % this.autoWaypoints.length;
        }

        if (vx !== 0 || vy !== 0)
        {
            this.player.x = Phaser.Math.Clamp(this.player.x + vx * dt, 38, 762);
            this.player.y = Phaser.Math.Clamp(this.player.y + vy * dt, 140, 522);
            if (vx < 0)
            {
                this.player.anims.play('dude-left', true);
            }
            else if (vx > 0)
            {
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.anims.play('dude-turn');
            }
            this.carveAt(this.player.x, this.player.y);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        //  Collect unearthed diamonds
        for (const g of this.gems)
        {
            if (g.visible && Phaser.Math.Distance.Between(this.player.x, this.player.y, g.x, g.y) < 28)
            {
                g.setVisible(false);
                this.score += 250;
                this.sparks.explode(14, g.x, g.y);
                this.updateHud();
            }
        }

        //  Enemies navigate strictly along the player's carved tunnels!
        for (const e of this.enemies)
        {
            const nextPt = this.findTunnelStep(e.sprite.x, e.sprite.y, this.player.x, this.player.y);
            if (nextPt)
            {
                const a = Math.atan2(nextPt.y - e.sprite.y, nextPt.x - e.sprite.x);
                e.sprite.x += Math.cos(a) * e.speed * dt;
                e.sprite.y += Math.sin(a) * e.speed * dt;
                e.sprite.setFlipX(Math.cos(a) < 0);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1b1410',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
