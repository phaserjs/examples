class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x2d3b54);

        this.add.text(400, 26, 'Perfect Information', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#070b14', strokeThickness: 5
        }).setOrigin(0.5);

        //  6x6 open tactical board — every piece, HP, and enemy intent is 100% visible
        this.cols = 6;
        this.rows = 6;
        this.tile = 66;
        this.ox = 62;
        this.oy = 96;

        this.add.rectangle(this.ox + 198, this.oy + 198, 408, 408, 0x0b1220, 0.9)
            .setStrokeStyle(3, 0x38bdf8, 0.8);

        //  Chess-style coordinate labels around the board
        [ 'A', 'B', 'C', 'D', 'E', 'F' ].forEach((lbl, i) =>
        {
            this.add.text(this.ox + i * this.tile + 33, this.oy - 14, lbl, {
                fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#7dd3fc'
            }).setOrigin(0.5);
            this.add.text(this.ox - 16, this.oy + i * this.tile + 33, `${i + 1}`, {
                fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#7dd3fc'
            }).setOrigin(0.5);
        });

        this.boardGfx = this.add.graphics();
        this.overlayGfx = this.add.graphics().setDepth(4);
        this.intentGfx = this.add.graphics().setDepth(5);

        //  Right-side transparent state ledger
        this.add.rectangle(626, 292, 286, 408, 0x0f172a, 0.9)
            .setStrokeStyle(2, 0x475569);

        this.add.text(626, 112, 'OPEN GAME STATE', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        this.add.rectangle(626, 144, 248, 26, 0x134e4a, 0.85).setStrokeStyle(1, 0x2dd4bf);
        this.add.text(626, 144, '0% HIDDEN   |   0% RNG', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#5eead4'
        }).setOrigin(0.5);

        this.statusText = this.add.text(500, 174, '', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', lineSpacing: 7, wordWrap: { width: 256 }
        });

        this.previewBox = this.add.rectangle(626, 366, 250, 74, 0x1e293b, 0.95)
            .setStrokeStyle(1.5, 0xfacc15, 0.8);
        this.previewText = this.add.text(626, 366, '', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#fde047', align: 'center'
        }).setOrigin(0.5);

        //  Interactive buttons
        const stepBtn = this.add.rectangle(564, 452, 120, 36, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd).setInteractive({ useHandCursor: true });
        this.add.text(564, 452, 'END TURN', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
        stepBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resolveEnemyIntents();
        });

        const resetBtn = this.add.rectangle(692, 452, 114, 36, 0x334155)
            .setStrokeStyle(2, 0x94a3b8).setInteractive({ useHandCursor: true });
        this.add.text(692, 452, 'RESET', { fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetBoard();
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow' ], lifespan: 380, speed: { min: 45, max: 130 },
            scale: { start: 0.35, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(15);

        this.add.text(400, 566, 'Click a blue unit, then click any highlighted cyan tile to move/attack  |  Red arrows show exact next enemy moves', {
            fontFamily: 'Arial', fontSize: '13px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.input.on('pointerdown', (pointer) => this.handleBoardClick(pointer.x, pointer.y));

        this.units = [];
        this.autoDemo = true;
        this.demoStep = 0;
        this.resetBoard();

        //  Auto-demo executes calculated moves so the thumbnail captures deterministic action
        this.time.delayedCall(550, () =>
        {
            if (this.autoDemo)
            {
                this.moveSelectedTo(2, 3);
            }
        });

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                this.demoStep = (this.demoStep + 1) % 3;
                if (this.demoStep === 1)
                {
                    this.resolveEnemyIntents();
                }
                else if (this.demoStep === 2)
                {
                    this.selected = this.units.find((u) => u.id === 'mage' && u.hp > 0);
                    if (this.selected)
                    {
                        this.moveSelectedTo(4, 3);
                    }
                }
                else
                {
                    this.resetBoard();
                }
            }
        });
    }

    cellCenter (c, r)
    {
        return { x: this.ox + c * this.tile + this.tile / 2, y: this.oy + r * this.tile + this.tile / 2 };
    }

    resetBoard ()
    {
        this.units.forEach((u) =>
        {
            u.sprite.destroy();
            u.badge.destroy();
        });
        this.units = [];
        this.turn = 1;

        const defs = [
            { id: 'warrior', team: 'blue', frame: 'hero-warrior', c: 1, r: 4, hp: 5, atk: 3, range: 2, sc: 0.44 },
            { id: 'mage', team: 'blue', frame: 'hero-mage', c: 4, r: 4, hp: 4, atk: 3, range: 2, sc: 0.44 },
            { id: 'ogre', team: 'red', frame: 'ogre', c: 2, r: 1, hp: 5, atk: 2, dc: 0, dr: 1, sc: 0.38 },
            { id: 'skeleton', team: 'red', frame: 'skeletalwarrior', c: 4, r: 1, hp: 3, atk: 2, dc: -1, dr: 1, sc: 0.42 }
        ];

        defs.forEach((d) =>
        {
            const pos = this.cellCenter(d.c, d.r);
            const sprite = this.add.image(pos.x, pos.y - 6, 'monsters', d.frame)
                .setScale(d.sc).setDepth(6);
            if (d.team === 'red')
            {
                sprite.setFlipX(true);
            }
            const badge = this.add.text(pos.x, pos.y + 22, `HP:${d.hp} ATK:${d.atk}`, {
                fontFamily: 'monospace', fontSize: '10px', fontStyle: 'bold',
                color: d.team === 'blue' ? '#7dd3fc' : '#fca5a5',
                backgroundColor: '#090d16', padding: { x: 3, y: 1 }
            }).setOrigin(0.5).setDepth(8);

            this.units.push({ ...d, sprite, badge });
        });

        this.selected = this.units[0];
        this.redraw();
    }

    getValidMoves (unit)
    {
        const moves = [];
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const dist = Math.abs(c - unit.c) + Math.abs(r - unit.r);
                if (dist > 0 && dist <= unit.range)
                {
                    const occ = this.units.find((u) => u.hp > 0 && u.c === c && u.r === r);
                    if (!occ || occ.team !== unit.team)
                    {
                        moves.push({ c, r, target: occ || null });
                    }
                }
            }
        }
        return moves;
    }

    handleBoardClick (x, y)
    {
        const c = Math.floor((x - this.ox) / this.tile);
        const r = Math.floor((y - this.oy) / this.tile);
        if (c < 0 || c >= this.cols || r < 0 || r >= this.rows)
        {
            return;
        }
        this.autoDemo = false;

        const clicked = this.units.find((u) => u.hp > 0 && u.c === c && u.r === r && u.team === 'blue');
        if (clicked)
        {
            this.selected = clicked;
            this.redraw();
            return;
        }

        if (this.selected)
        {
            const valid = this.getValidMoves(this.selected).find((m) => m.c === c && m.r === r);
            if (valid)
            {
                this.moveSelectedTo(c, r);
            }
        }
    }

    moveSelectedTo (c, r)
    {
        const u = this.selected;
        if (!u || u.hp <= 0)
        {
            return;
        }

        const foe = this.units.find((f) => f.hp > 0 && f.team === 'red' && f.c === c && f.r === r);
        const dest = this.cellCenter(c, r);

        if (foe)
        {
            foe.hp = Math.max(0, foe.hp - u.atk);
            this.sparks.explode(14, dest.x, dest.y);
            if (foe.hp <= 0)
            {
                foe.sprite.setVisible(false);
                foe.badge.setVisible(false);
            }
            else
            {
                foe.badge.setText(`HP:${foe.hp} ATK:${foe.atk}`);
            }
        }
        else
        {
            u.c = c;
            u.r = r;
            this.tweens.add({ targets: u.sprite, x: dest.x, y: dest.y - 4, duration: 280, ease: 'Cubic.easeOut' });
            this.tweens.add({ targets: u.badge, x: dest.x, y: dest.y + 22, duration: 280, ease: 'Cubic.easeOut' });
        }

        this.redraw();
    }

    resolveEnemyIntents ()
    {
        this.turn++;
        this.units.filter((u) => u.team === 'red' && u.hp > 0).forEach((e) =>
        {
            const nc = Phaser.Math.Clamp(e.c + e.dc, 0, this.cols - 1);
            const nr = Phaser.Math.Clamp(e.r + e.dr, 0, this.rows - 1);
            const hit = this.units.find((u) => u.hp > 0 && u.c === nc && u.r === nr);
            const pos = this.cellCenter(nc, nr);

            if (hit && hit.team === 'blue')
            {
                hit.hp = Math.max(0, hit.hp - e.atk);
                hit.badge.setText(`HP:${hit.hp} ATK:${hit.atk}`);
                this.sparks.explode(12, pos.x, pos.y);
            }
            else if (!hit)
            {
                e.c = nc;
                e.r = nr;
                this.tweens.add({ targets: e.sprite, x: pos.x, y: pos.y - 4, duration: 300, ease: 'Cubic.easeOut' });
                this.tweens.add({ targets: e.badge, x: pos.x, y: pos.y + 22, duration: 300, ease: 'Cubic.easeOut' });
            }
            if (e.r >= this.rows - 1)
            {
                e.dr = -1;
            }
            else if (e.r <= 0)
            {
                e.dr = 1;
            }
        });
        this.redraw();
    }

    redraw ()
    {
        //  Draw checkerboard tiles + coordinate labels
        this.boardGfx.clear();
        for (let r = 0; r < this.rows; r++)
        {
            for (let c = 0; c < this.cols; c++)
            {
                const light = (r + c) % 2 === 0;
                this.boardGfx.fillStyle(light ? 0x243047 : 0x172033, 1);
                this.boardGfx.fillRect(this.ox + c * this.tile, this.oy + r * this.tile, this.tile, this.tile);
                this.boardGfx.lineStyle(1, 0x334155, 0.5);
                this.boardGfx.strokeRect(this.ox + c * this.tile, this.oy + r * this.tile, this.tile, this.tile);
            }
        }

        //  Highlight all legal moves for selected unit
        this.overlayGfx.clear();
        if (this.selected && this.selected.hp > 0)
        {
            const sp = this.cellCenter(this.selected.c, this.selected.r);
            this.overlayGfx.lineStyle(3, 0x38bdf8, 1);
            this.overlayGfx.strokeRect(sp.x - 31, sp.y - 31, 62, 62);

            this.getValidMoves(this.selected).forEach((m) =>
            {
                const p = this.cellCenter(m.c, m.r);
                this.overlayGfx.fillStyle(m.target ? 0xf59e0b : 0x38bdf8, m.target ? 0.34 : 0.22);
                this.overlayGfx.fillRect(p.x - 30, p.y - 30, 60, 60);
                this.overlayGfx.lineStyle(2, m.target ? 0xfbbf24 : 0x7dd3fc, 0.9);
                this.overlayGfx.strokeRect(p.x - 30, p.y - 30, 60, 60);
            });
        }

        //  Draw 100% visible enemy telegraphed intent vectors
        this.intentGfx.clear();
        const colNames = [ 'A', 'B', 'C', 'D', 'E', 'F' ];
        const lines = [ `TURN ${this.turn} — FULL VISIBILITY:` ];

        this.units.filter((u) => u.team === 'red' && u.hp > 0).forEach((e) =>
        {
            const tc = Phaser.Math.Clamp(e.c + e.dc, 0, this.cols - 1);
            const tr = Phaser.Math.Clamp(e.r + e.dr, 0, this.rows - 1);
            const a = this.cellCenter(e.c, e.r);
            const b = this.cellCenter(tc, tr);

            this.intentGfx.fillStyle(0xef4444, 0.22);
            this.intentGfx.fillRect(b.x - 28, b.y - 28, 56, 56);
            this.intentGfx.lineStyle(3, 0xf87171, 0.95);
            this.intentGfx.lineBetween(a.x, a.y, b.x, b.y);
            this.intentGfx.fillStyle(0xf87171, 1);
            this.intentGfx.fillCircle(b.x, b.y, 6);

            lines.push(`• ${e.id.toUpperCase()} → ${colNames[tc]}${tr + 1} (ATK ${e.atk})`);
        });

        this.units.filter((u) => u.team === 'blue' && u.hp > 0).forEach((h) =>
        {
            lines.push(`• ${h.id.toUpperCase()} at ${colNames[h.c]}${h.r + 1} (HP ${h.hp})`);
        });

        this.statusText.setText(lines.join('\n'));
        this.previewText.setText('EVERY STAT & NEXT MOVE\nIS PUBLIC KNOWLEDGE.\nSOLVE BY CALCULATION!');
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
