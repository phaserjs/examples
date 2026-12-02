class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('wall', 'assets/sprites/block.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x283044);

        this.tile = 64;
        this.ox = 112;
        this.oy = 96;

        //  Warehouse map: # = wall, . = target, $ = crate, @ = player
        this.template = [
            '#########',
            '#    .  #',
            '# @$  . #',
            '#  # $  #',
            '#  $  . #',
            '#########'
        ];

        this.add.grid(400, 288, 9 * 64, 6 * 64, 64, 64, 0x161d2e, 0.9, 0x2a3652, 0.8)
            .setAltFillStyle(0x1b2438, 0.9);

        this.walls = new Set();
        this.targets = [];
        this.crates = [];
        this.history = [];
        this.moving = false;
        this.manual = false;

        this.gfx = this.add.graphics().setDepth(2);

        for (let r = 0; r < this.template.length; r++)
        {
            for (let c = 0; c < this.template[r].length; c++)
            {
                const ch = this.template[r][c];
                const { x, y } = this.cellPos(r, c);
                if (ch === '#')
                {
                    this.walls.add(`${r},${c}`);
                    this.add.image(x, y, 'wall').setDisplaySize(60, 60).setTint(0x52617d).setDepth(3);
                }
                else if (ch === '.')
                {
                    this.targets.push({ r, c });
                }
            }
        }

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow' ],
            speed: { min: 40, max: 130 },
            scale: { start: 0.35, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(15);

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

        this.player = this.add.sprite(0, 0, 'player', 4).setScale(1.0).setDepth(8);

        this.add.text(400, 28, 'Block Pushing', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0b0f19', strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 64, '', {
            fontFamily: 'monospace', fontSize: '15px', fontStyle: 'bold', color: '#4ade80'
        }).setOrigin(0.5);

        this.makeBtn(675, 28, 'Undo (Z)', 0x334155, () => { this.manual = true; this.undo(); });
        this.makeBtn(758, 28, 'Reset (R)', 0x0f766e, () => { this.manual = true; this.resetLevel(); });

        this.add.text(400, 568, 'Arrows / WASD to push crates onto green targets  |  Z: Undo  |  R: Reset', {
            fontFamily: 'Arial', fontSize: '14px', color: '#cbd5e1', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.demoMoves = [
            [ 0, 1 ], [ 0, 1 ], [ 0, 1 ],
            [ 0, -1 ], [ 1, 0 ], [ 1, 0 ], [ 0, 1 ], [ -1, 0 ], [ -1, 0 ],
            [ 0, -1 ], [ 0, -1 ], [ 0, -1 ], [ 1, 0 ], [ 1, 0 ],
            [ 0, 1 ], [ 0, 1 ], [ 0, 1 ]
        ];
        this.demoStep = 0;
        this.resetLevel();

        //  Pre-apply first 3 moves so crate 1 is already locked green on target 1 as player heads for crate 2!
        this.tryMove(0, 1, true);
        this.tryMove(0, 1, true);
        this.tryMove(0, 1, true);
        this.demoStep = 3;

        this.input.keyboard.on('keydown', (e) =>
        {
            const map = { ArrowUp: [ -1, 0 ], KeyW: [ -1, 0 ], ArrowDown: [ 1, 0 ], KeyS: [ 1, 0 ], ArrowLeft: [ 0, -1 ], KeyA: [ 0, -1 ], ArrowRight: [ 0, 1 ], KeyD: [ 0, 1 ] };
            if (map[e.code])
            {
                this.manual = true;
                this.tryMove(map[e.code][0], map[e.code][1]);
            }
            else if (e.code === 'KeyZ') { this.manual = true; this.undo(); }
            else if (e.code === 'KeyR') { this.manual = true; this.resetLevel(); }
        });

        this.time.addEvent({
            delay: 420,
            loop: true,
            callback: () =>
            {
                if (this.manual || this.moving) return;
                if (this.demoStep >= this.demoMoves.length)
                {
                    this.resetLevel();
                    this.demoStep = 0;
                    return;
                }
                const [ dr, dc ] = this.demoMoves[this.demoStep++];
                this.tryMove(dr, dc);
            }
        });
    }

    makeBtn (x, y, label, color, onClick)
    {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#' + color.toString(16).padStart(6, '0'),
            padding: { x: 9, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', onClick);
        return btn;
    }

    cellPos (r, c)
    {
        return { x: this.ox + c * this.tile + this.tile / 2, y: this.oy + r * this.tile + this.tile / 2 };
    }

    resetLevel ()
    {
        this.crates.forEach((cr) => cr.spr.destroy());
        this.crates = [];
        this.history = [];
        this.moving = false;

        for (let r = 0; r < this.template.length; r++)
        {
            for (let c = 0; c < this.template[r].length; c++)
            {
                const ch = this.template[r][c];
                const { x, y } = this.cellPos(r, c);
                if (ch === '@') { this.pr = r; this.pc = c; this.player.setPosition(x, y).anims.play('dude-turn'); }
                if (ch === '$')
                {
                    const spr = this.add.image(x, y, 'crate').setDisplaySize(54, 54).setDepth(6);
                    this.crates.push({ r, c, spr });
                }
            }
        }
        this.refreshTargets();
    }

    tryMove (dr, dc, instant = false)
    {
        if (this.moving) return;
        const nr = this.pr + dr;
        const nc = this.pc + dc;
        if (this.walls.has(`${nr},${nc}`)) return;

        const crate = this.crates.find((b) => b.r === nr && b.c === nc);
        if (crate)
        {
            const br = nr + dr;
            const bc = nc + dc;
            if (this.walls.has(`${br},${bc}`) || this.crates.some((b) => b.r === br && b.c === bc)) return;
            this.history.push({ pr: this.pr, pc: this.pc, crate, cr: crate.r, cc: crate.c });
            crate.r = br;
            crate.c = bc;
        }
        else
        {
            this.history.push({ pr: this.pr, pc: this.pc, crate: null });
        }

        this.pr = nr;
        this.pc = nc;

        const pPos = this.cellPos(this.pr, this.pc);
        if (instant)
        {
            this.player.setPosition(pPos.x, pPos.y).anims.play('dude-turn');
            if (crate)
            {
                const cPos = this.cellPos(crate.r, crate.c);
                crate.spr.setPosition(cPos.x, cPos.y);
            }
            this.refreshTargets();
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

        this.moving = true;
        this.tweens.add({
            targets: this.player, x: pPos.x, y: pPos.y, duration: 140, ease: 'Quad.easeOut',
            onComplete: () =>
            {
                this.moving = false;
                this.player.anims.play('dude-turn');
                this.refreshTargets();
            }
        });

        if (crate)
        {
            const cPos = this.cellPos(crate.r, crate.c);
            this.tweens.add({
                targets: crate.spr, x: cPos.x, y: cPos.y, duration: 140, ease: 'Quad.easeOut',
                onComplete: () =>
                {
                    if (this.targets.some((t) => t.r === crate.r && t.c === crate.c))
                    {
                        this.burst.explode(14, cPos.x, cPos.y);
                    }
                }
            });
        }
    }

    undo ()
    {
        if (this.moving || this.history.length === 0) return;
        const h = this.history.pop();
        this.pr = h.pr;
        this.pc = h.pc;
        const pPos = this.cellPos(this.pr, this.pc);
        this.player.setPosition(pPos.x, pPos.y).anims.play('dude-turn');
        if (h.crate)
        {
            h.crate.r = h.cr;
            h.crate.c = h.cc;
            const cPos = this.cellPos(h.cr, h.cc);
            h.crate.spr.setPosition(cPos.x, cPos.y);
        }
        this.refreshTargets();
    }

    refreshTargets ()
    {
        this.gfx.clear();
        let placed = 0;

        for (const t of this.targets)
        {
            const { x, y } = this.cellPos(t.r, t.c);
            const occupied = this.crates.some((b) => b.r === t.r && b.c === t.c);
            this.gfx.lineStyle(3, occupied ? 0x4ade80 : 0x22c55e, occupied ? 1 : 0.75);
            this.gfx.fillStyle(0x22c55e, occupied ? 0.28 : 0.14);
            this.gfx.fillRoundedRect(x - 24, y - 24, 48, 48, 8);
            this.gfx.strokeRoundedRect(x - 24, y - 24, 48, 48, 8);
            this.gfx.fillStyle(0x4ade80, 0.9);
            this.gfx.fillCircle(x, y, 5);
        }

        for (const cr of this.crates)
        {
            const onTarget = this.targets.some((t) => t.r === cr.r && t.c === cr.c);
            if (onTarget) { placed++; cr.spr.setTint(0x86efac); }
            else { cr.spr.setTint(0xfbbf24); }
        }

        this.statusText.setText(placed === this.targets.length
            ? `ALL ${placed}/${this.targets.length} CRATES LOCKED — PUZZLE SOLVED!`
            : `CRATES ON TARGET: ${placed} / ${this.targets.length}   |   MOVES: ${this.history.length}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#111625',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
