class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x1f283d);

        //  9x9 dungeon grid (0 = floor, 1 = wall, 2 = treasure)
        this.maze = [
            [ 1, 1, 1, 1, 1, 1, 1, 1, 1 ],
            [ 1, 0, 0, 0, 1, 2, 0, 0, 1 ],
            [ 1, 0, 1, 0, 1, 0, 1, 0, 1 ],
            [ 1, 0, 1, 0, 0, 0, 1, 0, 1 ],
            [ 1, 0, 1, 1, 1, 0, 1, 0, 1 ],
            [ 1, 0, 0, 2, 1, 0, 0, 0, 1 ],
            [ 1, 1, 1, 0, 1, 0, 1, 1, 1 ],
            [ 1, 2, 0, 0, 0, 0, 0, 2, 1 ],
            [ 1, 1, 1, 1, 1, 1, 1, 1, 1 ]
        ];

        this.rows = 9;
        this.cols = 9;
        this.totalFloor = 0;
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                if (this.maze[r][c] !== 1) this.totalFloor++;
            }
        }

        //  Left: Live Dungeon View (x: 34..430, y: 100..496, 44px tiles)
        this.tile = 44;
        this.viewX = 36;
        this.viewY = 104;

        this.add.rectangle(this.viewX + 198, this.viewY + 198, 404, 404, 0x0b101b, 0.9)
            .setStrokeStyle(2.5, 0x475569);
        this.add.text(this.viewX + 198, 86, 'DUNGEON EXPLORATION', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#94a3b8'
        }).setOrigin(0.5);

        this.dungeonGfx = this.add.graphics().setDepth(2);
        this.treasures = [];
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const cx = this.viewX + c * this.tile + this.tile / 2;
                const cy = this.viewY + r * this.tile + this.tile / 2;
                if (this.maze[r][c] === 1)
                {
                    this.add.image(cx, cy, 'crate').setDisplaySize(42, 42).setTint(0x475569).setDepth(3);
                }
                else if (this.maze[r][c] === 2)
                {
                    const spr = this.add.image(cx, cy, r === 1 ? 'star' : 'diamond')
                        .setScale(r === 1 ? 0.3 : 0.95).setDepth(4);
                    this.treasures.push({ r, c, spr });
                }
            }
        }

        //  Right: Live Vector Automap CRT Panel (Doom / Metroid style)
        this.mapX = 480;
        this.mapY = 136;
        this.mapTile = 32;

        this.add.rectangle(this.mapX + 144, this.mapY + 144, 304, 304, 0x05131c, 0.96)
            .setStrokeStyle(3, 0x22d3ee);
        this.add.text(this.mapX + 144, 86, 'LIVE AUTOMAP', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#22d3ee'
        }).setOrigin(0.5);

        this.autoGfx = this.add.graphics().setDepth(8);
        this.mapPctText = this.add.text(this.mapX + 144, 466, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#22d3ee',
            backgroundColor: '#05131cdd',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5).setDepth(10);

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

        this.player = this.add.sprite(0, 0, 'player', 4).setScale(0.8).setDepth(10);

        //  Header, Reset button & Footer
        this.add.text(400, 26, 'Automap', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a0f1c',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        const resetBtn = this.add.text(768, 26, 'Clear Map', {
            fontFamily: 'Arial',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#0e7490',
            padding: { x: 10, y: 5 }
        }).setOrigin(1, 0.5).setDepth(20).setInteractive({ useHandCursor: true });

        resetBtn.on('pointerdown', () =>
        {
            this.manual = true;
            this.visited.clear();
            this.trail = [ { r: this.pr, c: this.pc } ];
            this.player.anims.play('dude-turn', true);
            this.visitCell(this.pr, this.pc);
        });

        this.add.text(400, 572, 'Arrows / WASD to explore corridors  |  Watch the Automap draw walls & rooms as you go', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        //  Auto-demo path weaving through dungeon corridors
        this.demoPath = [
            [ 7, 1 ], [ 7, 2 ], [ 7, 3 ], [ 6, 3 ], [ 5, 3 ], [ 5, 2 ], [ 5, 1 ], [ 4, 1 ],
            [ 3, 1 ], [ 2, 1 ], [ 1, 1 ], [ 1, 2 ], [ 1, 3 ], [ 2, 3 ], [ 3, 3 ], [ 3, 4 ],
            [ 3, 5 ], [ 2, 5 ], [ 1, 5 ], [ 1, 6 ], [ 1, 7 ], [ 2, 7 ], [ 3, 7 ], [ 4, 7 ],
            [ 5, 7 ], [ 5, 6 ], [ 5, 5 ], [ 6, 5 ], [ 7, 5 ], [ 7, 6 ], [ 7, 7 ]
        ];

        this.visited = new Set();
        this.trail = [];
        this.manual = false;
        this.stepTimer = 0;

        //  Seed first 11 steps so Automap is clearly half-drawn right on frame 1!
        for (let i = 0; i <= 11; i++)
        {
            const [ r, c ] = this.demoPath[i];
            this.visited.add(`${r},${c}`);
            this.trail.push({ r, c });
        }
        this.demoIdx = 11;
        this.pr = this.demoPath[11][0];
        this.pc = this.demoPath[11][1];
        this.player.anims.play('dude-right', true);
        this.syncView();
    }

    visitCell (r, c)
    {
        this.visited.add(`${r},${c}`);
        this.trail.push({ r, c });
        if (this.trail.length > 60) this.trail.shift();
        this.syncView();
    }

    syncView ()
    {
        this.player.setPosition(
            this.viewX + this.pc * this.tile + this.tile / 2,
            this.viewY + this.pr * this.tile + this.tile / 2
        );

        //  Shroud unvisited floor tiles in the dungeon view
        const dg = this.dungeonGfx;
        dg.clear();
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                if (this.maze[r][c] !== 1)
                {
                    const seen = this.visited.has(`${r},${c}`);
                    dg.fillStyle(seen ? 0x1e293b : 0x090d16, 1);
                    dg.fillRect(this.viewX + c * this.tile, this.viewY + r * this.tile, this.tile, this.tile);
                }
            }
        }
        for (const t of this.treasures)
        {
            t.spr.setVisible(this.visited.has(`${t.r},${t.c}`));
        }

        //  Draw glowing vector Automap for all visited rooms & edges
        const ag = this.autoGfx;
        ag.clear();

        //  Faint radar grid on automap
        ag.lineStyle(1, 0x0e7490, 0.25);
        for (let i = 0; i <= this.cols; i++)
        {
            ag.lineBetween(this.mapX + i * this.mapTile, this.mapY, this.mapX + i * this.mapTile, this.mapY + this.rows * this.mapTile);
            ag.lineBetween(this.mapX, this.mapY + i * this.mapTile, this.mapX + this.cols * this.mapTile, this.mapY + i * this.mapTile);
        }

        for (const key of this.visited)
        {
            const [ r, c ] = key.split(',').map(Number);
            const x = this.mapX + c * this.mapTile;
            const y = this.mapY + r * this.mapTile;

            ag.fillStyle(0x0ea5e9, 0.26);
            ag.fillRect(x + 1, y + 1, this.mapTile - 2, this.mapTile - 2);

            //  Draw crisp vector walls wherever adjacent cell is solid
            ag.lineStyle(2.5, 0x22d3ee, 1);
            if (r > 0 && this.maze[r - 1][c] === 1) ag.lineBetween(x, y, x + this.mapTile, y);
            if (r < this.rows - 1 && this.maze[r + 1][c] === 1) ag.lineBetween(x, y + this.mapTile, x + this.mapTile, y + this.mapTile);
            if (c > 0 && this.maze[r][c - 1] === 1) ag.lineBetween(x, y, x, y + this.mapTile);
            if (c < this.cols - 1 && this.maze[r][c + 1] === 1) ag.lineBetween(x + this.mapTile, y, x + this.mapTile, y + this.mapTile);

            if (this.maze[r][c] === 2)
            {
                ag.fillStyle(0xfbbf24, 1);
                ag.fillCircle(x + this.mapTile / 2, y + this.mapTile / 2, 4);
            }
        }

        //  Explored breadcrumb line on automap
        ag.lineStyle(2.5, 0x38bdf8, 0.9);
        ag.beginPath();
        for (let i = 0; i < this.trail.length; i++)
        {
            const tx = this.mapX + this.trail[i].c * this.mapTile + this.mapTile / 2;
            const ty = this.mapY + this.trail[i].r * this.mapTile + this.mapTile / 2;
            if (i === 0) ag.moveTo(tx, ty);
            else ag.lineTo(tx, ty);
        }
        ag.strokePath();

        //  Red player marker on automap
        ag.fillStyle(0xf43f5e, 1);
        ag.fillCircle(this.mapX + this.pc * this.mapTile + this.mapTile / 2, this.mapY + this.pr * this.mapTile + this.mapTile / 2, 6);

        const pct = Math.round((this.visited.size / this.totalFloor) * 100);
        this.mapPctText.setText(`MAPPED: ${pct}%  (${this.visited.size}/${this.totalFloor} CELLS)`);
    }

    update (time, delta)
    {
        this.stepTimer += delta;
        let dr = 0;
        let dc = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) dc = -1;
        else if (this.cursors.right.isDown || this.wasd.D.isDown) dc = 1;
        else if (this.cursors.up.isDown || this.wasd.W.isDown) dr = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) dr = 1;

        if (dr !== 0 || dc !== 0)
        {
            this.manual = true;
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
                this.player.anims.play('dude-turn', true);
            }

            if (this.stepTimer >= 160)
            {
                this.stepTimer = 0;
                const nr = this.pr + dr;
                const nc = this.pc + dc;
                if (this.maze[nr] && this.maze[nr][nc] !== 1)
                {
                    this.pr = nr;
                    this.pc = nc;
                    this.visitCell(nr, nc);
                }
            }
        }
        else if (this.manual)
        {
            this.player.anims.play('dude-turn', true);
        }
        else if (!this.manual && this.stepTimer >= 260)
        {
            this.stepTimer = 0;
            this.demoIdx++;
            const looped = this.demoIdx >= this.demoPath.length;
            if (looped)
            {
                this.demoIdx = 0;
                this.visited.clear();
                this.trail = [];
            }
            const [ nr, nc ] = this.demoPath[this.demoIdx];
            const stepDc = looped ? 0 : nc - this.pc;
            if (stepDc < 0)
            {
                this.player.anims.play('dude-left', true);
            }
            else if (stepDc > 0)
            {
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.anims.play('dude-turn', true);
            }
            this.pr = nr;
            this.pc = nc;
            this.visitCell(nr, nc);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c111d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
