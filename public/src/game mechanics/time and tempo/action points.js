class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        //  Title
        this.add.text(400, 26, 'Action Points', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Action Point Budget Bar (top-left)
        this.maxAp = 6;
        this.ap = 6;
        this.turn = 1;
        this.add.rectangle(195, 84, 330, 52, 0x0f172a, 0.94).setStrokeStyle(2, 0x38bdf8);
        this.apLabel = this.add.text(48, 66, 'TURN 1  —  ACTION POINTS: 6 / 6', { font: 'bold 13px Arial', fill: '#7dd3fc' });

        this.apPips = [];
        for (let i = 0; i < this.maxAp; i++)
        {
            const pip = this.add.rectangle(66 + i * 44, 94, 34, 14, 0x38bdf8).setStrokeStyle(2, 0xe0f2fe);
            this.apPips.push(pip);
        }

        //  Action Cost Buttons (top-right)
        this.mode = 'MOVE';
        this.modeButtons = {};
        const btns = [
            { id: 'MOVE', label: 'MOVE (1 AP)', x: 432, w: 108 },
            { id: 'SHOOT', label: 'SHOOT (2 AP)', x: 552, w: 112 },
            { id: 'END', label: 'END TURN (E)', x: 682, w: 122 }
        ];
        for (const b of btns)
        {
            const rect = this.add.rectangle(b.x, 84, b.w, 38, 0x1e293b, 0.96)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });
            const txt = this.add.text(b.x, 84, b.label, { font: 'bold 12px Arial', fill: '#f1f5f9' }).setOrigin(0.5);
            this.modeButtons[b.id] = { rect, txt };
            rect.on('pointerdown', () =>
            {
                if (b.id === 'END')
                {
                    this.endTurn();
                }
                else
                {
                    this.setMode(b.id);
                }
            });
        }

        //  10 x 5 Tactical Grid
        this.cols = 10;
        this.rows = 5;
        this.cell = 64;
        this.gridX = 80;
        this.gridY = 148;
        this.gridGfx = this.add.graphics();
        this.fxGfx = this.add.graphics().setDepth(8);

        //  Cover crates
        this.crates = [
            { c: 4, r: 1 },
            { c: 4, r: 3 },
            { c: 6, r: 2 }
        ];
        for (const cr of this.crates)
        {
            const p = this.cellXY(cr.c, cr.r);
            this.add.image(p.x, p.y, 'crate').setScale(1.4);
        }

        //  Units
        this.playerCell = { c: 1, r: 2 };
        const pp = this.cellXY(1, 2);
        this.player = this.add.image(pp.x, pp.y, 'monsters', 'scout').setScale(0.48).setDepth(5);
        this.pathHistory = [ { c: 1, r: 2 } ];

        this.enemies = [
            this.createEnemy(7, 1, 'hobgoblin', 60),
            this.createEnemy(8, 3, 'troll', 80)
        ];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'red', 'white' ],
            speed: { min: 70, max: 200 },
            lifespan: 420,
            scale: { start: 0.38, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(10);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.92).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click Highlighted Tile to Move (1 AP/tile)  |  Click Enemy to Shoot (2 AP)  |  Press E to End Turn & Refill AP', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Grid click handler
        this.input.on('pointerdown', (p) =>
        {
            const c = Math.floor((p.x - this.gridX) / this.cell);
            const r = Math.floor((p.y - this.gridY) / this.cell);
            if (c < 0 || c >= this.cols || r < 0 || r >= this.rows)
            {
                return;
            }
            const targetEnemy = this.enemies.find((e) => e.alive && e.c === c && e.r === r);
            if (targetEnemy)
            {
                this.shootEnemy(targetEnemy);
            }
            else if (this.mode === 'MOVE')
            {
                this.tryMove(c, r);
            }
        });

        this.input.keyboard.on('keydown-E', () => this.endTurn());

        this.setMode('MOVE');
        this.refreshHud();
        this.drawGrid();

        //  Execute opening 2-tile move (-2 AP) + laser shot (-2 AP) right away so AP spending is immediately visible
        this.tryMove(3, 2);
        this.shootEnemy(this.enemies[0]);
    }

    createEnemy (c, r, frame, maxHp)
    {
        const p = this.cellXY(c, r);
        const spr = this.add.image(p.x, p.y, 'monsters', frame).setScale(0.48).setFlipX(true).setDepth(5);
        const hpBg = this.add.rectangle(p.x, p.y - 30, 44, 6, 0x0f172a).setDepth(6);
        const hpBar = this.add.rectangle(p.x - 21, p.y - 30, 42, 4, 0xef4444).setOrigin(0, 0.5).setDepth(7);
        return { c, r, spr, hpBg, hpBar, hp: maxHp, maxHp, alive: true };
    }

    cellXY (c, r)
    {
        return {
            x: this.gridX + c * this.cell + this.cell * 0.5,
            y: this.gridY + r * this.cell + this.cell * 0.5
        };
    }

    isBlocked (c, r)
    {
        return this.crates.some((cr) => cr.c === c && cr.r === r) ||
            this.enemies.some((e) => e.alive && e.c === c && e.r === r);
    }

    setMode (mode)
    {
        this.mode = mode;
        for (const id of [ 'MOVE', 'SHOOT', 'END' ])
        {
            const active = id === mode;
            this.modeButtons[id].rect
                .setFillStyle(active ? 0x0369a1 : (id === 'END' ? 0x713f12 : 0x1e293b), 0.96)
                .setStrokeStyle(2, active ? 0x38bdf8 : (id === 'END' ? 0xfbbf24 : 0x475569));
        }
        this.drawGrid();
    }

    refreshHud ()
    {
        this.apLabel.setText(`TURN ${this.turn}  —  ACTION POINTS: ${this.ap} / ${this.maxAp}`);
        for (let i = 0; i < this.maxAp; i++)
        {
            const has = i < this.ap;
            this.apPips[i].setFillStyle(has ? 0x38bdf8 : 0x1e293b).setStrokeStyle(2, has ? 0xe0f2fe : 0x475569);
        }
    }

    drawGrid ()
    {
        const g = this.gridGfx;
        g.clear();

        for (let c = 0; c < this.cols; c++)
        {
            for (let r = 0; r < this.rows; r++)
            {
                const x = this.gridX + c * this.cell;
                const y = this.gridY + r * this.cell;
                const dist = Math.abs(c - this.playerCell.c) + Math.abs(r - this.playerCell.r);
                const blocked = this.isBlocked(c, r);
                const canMove = this.mode === 'MOVE' && !blocked && dist >= 1 && dist <= this.ap;

                g.fillStyle(canMove ? 0x0c4a6e : 0x1e293b, canMove ? 0.55 : 0.72);
                g.fillRect(x + 2, y + 2, this.cell - 4, this.cell - 4);
                g.lineStyle(1, canMove ? 0x38bdf8 : 0x334155, 0.9);
                g.strokeRect(x + 2, y + 2, this.cell - 4, this.cell - 4);
            }
        }

        //  Draw dotted movement breadcrumb trail from this turn
        if (this.pathHistory.length > 1)
        {
            g.lineStyle(3, 0x38bdf8, 0.75);
            for (let i = 1; i < this.pathHistory.length; i++)
            {
                const a = this.cellXY(this.pathHistory[i - 1].c, this.pathHistory[i - 1].r);
                const b = this.cellXY(this.pathHistory[i].c, this.pathHistory[i].r);
                g.lineBetween(a.x, a.y, b.x, b.y);
            }
        }
    }

    tryMove (c, r)
    {
        if (this.isBlocked(c, r))
        {
            return;
        }
        const cost = Math.abs(c - this.playerCell.c) + Math.abs(r - this.playerCell.r);
        if (cost < 1 || cost > this.ap)
        {
            this.floatText(this.player.x, this.player.y - 34, 'NOT ENOUGH AP!', '#f87171');
            return;
        }

        this.ap -= cost;
        this.playerCell = { c, r };
        this.pathHistory.push({ c, r });
        const dest = this.cellXY(c, r);
        this.tweens.add({ targets: this.player, x: dest.x, y: dest.y, duration: 220, ease: 'Quad.easeOut' });
        this.floatText(dest.x, dest.y - 36, `-${cost} AP`, '#38bdf8');
        this.refreshHud();
        this.drawGrid();
    }

    shootEnemy (enemy)
    {
        if (this.ap < 2)
        {
            this.floatText(this.player.x, this.player.y - 34, 'NEED 2 AP TO SHOOT!', '#f87171');
            return;
        }

        this.ap -= 2;
        this.refreshHud();
        this.drawGrid();

        //  Draw laser beam & impact burst
        const start = this.cellXY(this.playerCell.c, this.playerCell.r);
        const end = this.cellXY(enemy.c, enemy.r);
        this.fxGfx.clear();
        this.fxGfx.lineStyle(5, 0x38bdf8, 0.55);
        this.fxGfx.lineBetween(start.x, start.y, end.x, end.y);
        this.fxGfx.lineStyle(2, 0xfef08a, 1);
        this.fxGfx.lineBetween(start.x, start.y, end.x, end.y);
        this.time.delayedCall(950, () => this.fxGfx.clear());

        this.sparks.explode(18, end.x, end.y);
        enemy.hp = Math.max(0, enemy.hp - 25);
        enemy.hpBar.setDisplaySize(Math.max(1, 42 * (enemy.hp / enemy.maxHp)), 4);
        this.floatText(end.x, end.y - 42, '-25 HP  (-2 AP)', '#fde047');

        if (enemy.hp <= 0)
        {
            enemy.alive = false;
            enemy.spr.setAlpha(0.25);
            enemy.hpBg.setVisible(false);
            enemy.hpBar.setVisible(false);
        }
    }

    endTurn ()
    {
        this.turn++;
        this.ap = this.maxAp;
        this.pathHistory = [ { ...this.playerCell } ];

        //  Respawn enemies if all defeated
        if (this.enemies.every((e) => !e.alive))
        {
            for (const e of this.enemies)
            {
                e.alive = true;
                e.hp = e.maxHp;
                e.spr.setAlpha(1);
                e.hpBg.setVisible(true);
                e.hpBar.setVisible(true).setDisplaySize(42, 4);
            }
        }

        this.refreshHud();
        this.drawGrid();
        this.floatText(400, 132, `TURN ${this.turn}  —  ${this.maxAp} AP REFILLED!`, '#4ade80');
    }

    floatText (x, y, msg, color)
    {
        const t = this.add.text(x, y, msg, {
            font: 'bold 16px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: t, y: y - 34, alpha: 0, duration: 950, onComplete: () => t.destroy() });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#111827',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
