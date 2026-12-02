class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky2.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        this.gridSize = 7;
        this.tileW = 40;
        this.tileH = 20;
        this.originX = 400;
        this.originY = 165;

        //  Solid 3D isometric obstacles (col, row, height)
        this.blocks = [
            { i: 2, j: 1, h: 42 },
            { i: 3, j: 1, h: 64 },
            { i: 4, j: 3, h: 52 },
            { i: 1, j: 4, h: 38 },
            { i: 4, j: 4, h: 30 }
        ];
        this.blockSet = new Set(this.blocks.map((b) => `${b.i},${b.j}`));

        this.boardGfx = this.add.graphics().setDepth(0);
        this.hoverGfx = this.add.graphics().setDepth(1);
        this.drawBoard();

        //  Draw each 3D extruded isometric block with depth = i + j for true occlusion sorting
        for (const b of this.blocks)
        {
            const g = this.add.graphics().setDepth(b.i + b.j + 2);
            this.drawIsoBlock(g, b.i, b.j, b.h);
        }

        //  Collectibles placed on isometric tiles
        const dPos = this.iso(5, 2);
        this.add.image(dPos.x, dPos.y - 14, 'diamond').setScale(1.15).setDepth(5 + 2 + 2.3);
        const sPos = this.iso(2, 5);
        this.add.image(sPos.x, sPos.y - 16, 'star').setScale(0.36).setDepth(2 + 5 + 2.3);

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

        //  Player & ground shadow with continuous isometric depth sorting
        this.pi = 1;
        this.pj = 2;
        this.targetCell = { i: 1, j: 2 };
        this.shadow = this.add.ellipse(0, 0, 28, 12, 0x000000, 0.42).setDepth(1);
        this.player = this.add.sprite(0, 0, 'player', 4).setOrigin(0.5, 0.92).setScale(1.05);
        this.syncPlayer();

        //  Header, coordinate HUD & Footer
        this.add.text(400, 26, 'Isometric View', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0d0c24',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(50);

        this.coordText = this.add.text(400, 62, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#7dd3fc',
            backgroundColor: '#0e1326dd',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(50);

        this.add.text(400, 572, 'Click any isometric tile or use Arrows / WASD to navigate around 3D blocks', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(50);

        this.hoverTile = null;
        this.manual = false;
        this.moveQueue = [];
        this.moving = false;

        this.input.on('pointermove', (ptr) =>
        {
            const cell = this.screenToIso(ptr.x, ptr.y);
            this.hoverTile = cell;
            this.drawHover();
        });

        this.input.on('pointerdown', (ptr) =>
        {
            const cell = this.screenToIso(ptr.x, ptr.y);
            if (cell && !this.blockSet.has(`${cell.i},${cell.j}`))
            {
                this.manual = true;
                const startI = this.moving ? this.targetCell.i : Math.round(this.pi);
                const startJ = this.moving ? this.targetCell.j : Math.round(this.pj);
                this.moveQueue = this.findPath(startI, startJ, cell.i, cell.j);
                this.stepNext();
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        //  Auto-demo loop walks behind and in front of the 3D blocks to show depth sorting
        this.demoPoints = [ { i: 5, j: 2 }, { i: 5, j: 5 }, { i: 2, j: 5 }, { i: 0, j: 2 } ];
        this.demoIdx = 0;
        this.moveQueue = this.findPath(1, 2, 5, 2);
        this.stepNext();
    }

    iso (i, j)
    {
        return {
            x: this.originX + (i - j) * this.tileW,
            y: this.originY + (i + j) * this.tileH
        };
    }

    screenToIso (sx, sy)
    {
        const dx = sx - this.originX;
        const dy = sy - this.originY;
        const i = Math.floor((dx / this.tileW + dy / this.tileH) / 2);
        const j = Math.floor((dy / this.tileH - dx / this.tileW) / 2);
        if (i >= 0 && i < this.gridSize && j >= 0 && j < this.gridSize) return { i, j };
        return null;
    }

    drawBoard ()
    {
        const g = this.boardGfx;
        const tw = this.tileW;
        const th = this.tileH;

        for (let i = 0; i < this.gridSize; i++)
        {
            for (let j = 0; j < this.gridSize; j++)
            {
                const p = this.iso(i, j);
                const col = (i + j) % 2 === 0 ? 0x2a3556 : 0x202944;
                g.fillStyle(col, 1);
                g.beginPath();
                g.moveTo(p.x, p.y);
                g.lineTo(p.x + tw, p.y + th);
                g.lineTo(p.x, p.y + th * 2);
                g.lineTo(p.x - tw, p.y + th);
                g.closePath();
                g.fillPath();
                g.lineStyle(1.5, 0x475569, 0.75);
                g.strokePath();

                //  Outer slab thickness on front edges
                if (i === this.gridSize - 1)
                {
                    g.fillStyle(0x161d33, 1);
                    g.fillPoints([
                        { x: p.x + tw, y: p.y + th },
                        { x: p.x, y: p.y + th * 2 },
                        { x: p.x, y: p.y + th * 2 + 16 },
                        { x: p.x + tw, y: p.y + th + 16 }
                    ], true);
                }
                if (j === this.gridSize - 1)
                {
                    g.fillStyle(0x0f1526, 1);
                    g.fillPoints([
                        { x: p.x - tw, y: p.y + th },
                        { x: p.x, y: p.y + th * 2 },
                        { x: p.x, y: p.y + th * 2 + 16 },
                        { x: p.x - tw, y: p.y + th + 16 }
                    ], true);
                }
            }
        }
    }

    drawIsoBlock (g, i, j, h)
    {
        const p = this.iso(i, j);
        const tw = this.tileW;
        const th = this.tileH;

        //  Top face
        g.fillStyle(0x64748b, 1);
        g.fillPoints([
            { x: p.x, y: p.y - h },
            { x: p.x + tw, y: p.y + th - h },
            { x: p.x, y: p.y + th * 2 - h },
            { x: p.x - tw, y: p.y + th - h }
        ], true);

        //  Left shaded face
        g.fillStyle(0x334155, 1);
        g.fillPoints([
            { x: p.x - tw, y: p.y + th - h },
            { x: p.x, y: p.y + th * 2 - h },
            { x: p.x, y: p.y + th * 2 },
            { x: p.x - tw, y: p.y + th }
        ], true);

        //  Right sunlit face
        g.fillStyle(0x475569, 1);
        g.fillPoints([
            { x: p.x + tw, y: p.y + th - h },
            { x: p.x, y: p.y + th * 2 - h },
            { x: p.x, y: p.y + th * 2 },
            { x: p.x + tw, y: p.y + th }
        ], true);

        g.lineStyle(1.5, 0x94a3b8, 0.7);
        g.strokePoints([
            { x: p.x, y: p.y - h },
            { x: p.x + tw, y: p.y + th - h },
            { x: p.x, y: p.y + th * 2 - h },
            { x: p.x - tw, y: p.y + th - h }
        ], true, true);
    }

    drawHover ()
    {
        const g = this.hoverGfx;
        g.clear();
        const t = this.hoverTile || { i: Math.round(this.pi), j: Math.round(this.pj) };
        const p = this.iso(t.i, t.j);
        const blocked = this.blockSet.has(`${t.i},${t.j}`);

        g.fillStyle(blocked ? 0xef4444 : 0x38bdf8, 0.28);
        g.lineStyle(2.5, blocked ? 0xf87171 : 0x7dd3fc, 0.95);
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x + this.tileW, p.y + this.tileH);
        g.lineTo(p.x, p.y + this.tileH * 2);
        g.lineTo(p.x - this.tileW, p.y + this.tileH);
        g.closePath();
        g.fillPath();
        g.strokePath();
    }

    syncPlayer ()
    {
        const p = this.iso(this.pi, this.pj);
        const depth = this.pi + this.pj + 2.4;
        this.shadow.setPosition(p.x, p.y + this.tileH).setDepth(depth - 0.05);
        this.player.setPosition(p.x, p.y + this.tileH).setDepth(depth);
        this.drawHover();
        if (this.coordText)
        {
            this.coordText.setText(`ISO GRID: (${this.pi.toFixed(1)}, ${this.pj.toFixed(1)})  |  DEPTH SORT: ${(this.pi + this.pj).toFixed(1)}`);
        }
    }

    findPath (si, sj, ti, tj)
    {
        const q = [ [ si, sj ] ];
        const prev = { [`${si},${sj}`]: null };
        const dirs = [ [ 1, 0 ], [ -1, 0 ], [ 0, 1 ], [ 0, -1 ] ];

        while (q.length > 0)
        {
            const [ ci, cj ] = q.shift();
            if (ci === ti && cj === tj) break;
            for (const [ di, dj ] of dirs)
            {
                const ni = ci + di;
                const nj = cj + dj;
                const k = `${ni},${nj}`;
                if (ni >= 0 && ni < this.gridSize && nj >= 0 && nj < this.gridSize && !this.blockSet.has(k) && !(k in prev))
                {
                    prev[k] = [ ci, cj ];
                    q.push([ ni, nj ]);
                }
            }
        }

        const out = [];
        let cur = `${ti},${tj}`;
        if (!(cur in prev)) return out;
        while (prev[cur])
        {
            const [ ci, cj ] = cur.split(',').map(Number);
            out.unshift({ i: ci, j: cj });
            cur = `${prev[cur][0]},${prev[cur][1]}`;
        }
        return out;
    }

    stepNext ()
    {
        if (this.moving) return;
        if (this.moveQueue.length === 0)
        {
            if (!this.manual)
            {
                this.demoIdx = (this.demoIdx + 1) % this.demoPoints.length;
                const next = this.demoPoints[this.demoIdx];
                this.moveQueue = this.findPath(Math.round(this.pi), Math.round(this.pj), next.i, next.j);
                if (this.moveQueue.length > 0)
                {
                    this.stepNext();
                    return;
                }
            }
            this.player.anims.play('dude-turn', true);
            return;
        }

        this.moving = true;
        const step = this.moveQueue.shift();
        this.targetCell = step;

        const screenDx = (step.i - this.pi) - (step.j - this.pj);
        if (screenDx < -0.01)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (screenDx > 0.01)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn', true);
        }

        this.tweens.add({
            targets: this,
            pi: step.i,
            pj: step.j,
            duration: 270,
            ease: 'Linear',
            onUpdate: () => this.syncPlayer(),
            onComplete: () =>
            {
                this.moving = false;
                this.stepNext();
            }
        });
    }

    update ()
    {
        if (this.moving) return;
        let di = 0;
        let dj = 0;
        if (this.cursors.right.isDown || this.wasd.D.isDown) di = 1;
        else if (this.cursors.left.isDown || this.wasd.A.isDown) di = -1;
        else if (this.cursors.down.isDown || this.wasd.S.isDown) dj = 1;
        else if (this.cursors.up.isDown || this.wasd.W.isDown) dj = -1;

        if (di !== 0 || dj !== 0)
        {
            this.manual = true;
            const ni = Math.round(this.pi) + di;
            const nj = Math.round(this.pj) + dj;
            if (ni >= 0 && ni < this.gridSize && nj >= 0 && nj < this.gridSize && !this.blockSet.has(`${ni},${nj}`))
            {
                this.moveQueue = [ { i: ni, j: nj } ];
                this.stepNext();
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#12122b',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
