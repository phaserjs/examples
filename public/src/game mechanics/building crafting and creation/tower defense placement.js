class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('grass', 'assets/skies/grass.jpg');
        this.load.image('orb-blue', 'assets/sprites/orb-blue.png');
        this.load.image('orb-red', 'assets/sprites/orb-red.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'grass').setDisplaySize(800, 600).setTint(0x528046);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 24, 'Tower Defense Placement', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.gold = 175;
        this.lives = 10;
        this.wave = 1;
        this.defeated = 4;
        this.selectedType = 0;

        this.towerTypes = [
            { name: 'Laser Turret', cost: 50, range: 128, rate: 520, dmg: 1, color: 0x38bdf8, tex: 'orb-blue' },
            { name: 'Cannon Tower', cost: 75, range: 158, rate: 980, dmg: 2, color: 0xf97316, tex: 'orb-red' }
        ];

        //  Smooth winding path across the map
        this.path = new Phaser.Curves.Spline([
            0, 290,
            135, 190,
            290, 365,
            455, 185,
            615, 360,
            760, 265
        ]);
        this.pathSamples = this.path.getPoints(80);

        const roadGfx = this.add.graphics();
        roadGfx.lineStyle(54, 0x3f2e1e, 1);
        this.path.draw(roadGfx, 80);
        roadGfx.lineStyle(42, 0xb89668, 1);
        this.path.draw(roadGfx, 80);
        roadGfx.lineStyle(3, 0xd6ba8f, 0.7);
        this.path.draw(roadGfx, 80);

        //  Goal Portal at end of path
        this.add.circle(760, 265, 24, 0x1d4ed8, 0.85).setStrokeStyle(4, 0x93c5fd);
        this.add.text(760, 265, 'BASE', { font: 'bold 11px Arial', fill: '#ffffff' }).setOrigin(0.5);

        //  Suggested build pads along curves
        this.pads = [
            [ 145, 285 ], [ 300, 268 ], [ 455, 282 ],
            [ 605, 258 ], [ 210, 422 ], [ 520, 422 ]
        ];
        const padGfx = this.add.graphics();
        this.pads.forEach(([ px, py ]) =>
        {
            padGfx.fillStyle(0x1e293b, 0.5);
            padGfx.fillCircle(px, py, 22);
            padGfx.lineStyle(2, 0xcbd5e1, 0.75);
            padGfx.strokeCircle(px, py, 22);
        });

        this.rangeGfx = this.add.graphics();
        this.beamGfx = this.add.graphics();
        this.previewGfx = this.add.graphics();
        this.hpGfx = this.add.graphics();

        //  Top HUD strip
        this.add.rectangle(116, 66, 170, 32, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.goldText = this.add.text(116, 66, '', { font: 'bold 14px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.add.rectangle(306, 66, 160, 32, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.waveText = this.add.text(306, 66, '', { font: 'bold 14px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.add.rectangle(486, 66, 150, 32, 0x0f172a, 0.88).setStrokeStyle(2, 0xf87171);
        this.livesText = this.add.text(486, 66, '', { font: 'bold 14px Arial', fill: '#fca5a5' }).setOrigin(0.5);

        this.add.rectangle(676, 66, 180, 32, 0x0f172a, 0.88).setStrokeStyle(2, 0x4ade80);
        this.killsText = this.add.text(676, 66, '', { font: 'bold 14px Arial', fill: '#86efac' }).setOrigin(0.5);

        //  Bottom tower toolbar
        this.toolBtns = [];
        this.towerTypes.forEach((tt, idx) =>
        {
            const bx = 178 + idx * 224;
            const btn = this.add.rectangle(bx, 502, 204, 40, 0x1e293b)
                .setStrokeStyle(2, tt.color)
                .setInteractive({ useHandCursor: true });
            this.add.image(bx - 76, 502, tt.tex).setScale(1.1);
            this.add.text(bx + 12, 502, `${tt.name} (${tt.cost}G)`, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', (p, lx, ly, ev) =>
            {
                ev.stopPropagation();
                this.selectedType = idx;
                this.refreshHUD();
            });
            this.toolBtns.push(btn);
        });

        const waveBtn = this.add.rectangle(646, 502, 184, 40, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(646, 502, 'SEND EXTRA WAVE', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        waveBtn.on('pointerdown', (p, lx, ly, ev) =>
        {
            ev.stopPropagation();
            this.wave++;
            for (let i = 0; i < 3; i++)
            {
                this.time.delayedCall(i * 420, () => this.spawnEnemy(0));
            }
            this.refreshHUD();
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red' ],
            lifespan: 360,
            speed: { min: 45, max: 140 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.towers = [];
        this.enemies = [];
        this.beams = [];
        this.spawnTimer = 1400;

        //  Pre-place 2 towers & active enemy wave so beams and range rings show right away
        this.placeTower(145, 285, 0, true);
        this.placeTower(455, 282, 1, true);
        [ 0.14, 0.30, 0.50, 0.66 ].forEach((tVal) => this.spawnEnemy(tVal));

        this.input.on('pointermove', (p) => this.drawPreview(p.x, p.y));
        this.input.on('pointerdown', (p) =>
        {
            if (p.y > 95 && p.y < 472 && this.canPlaceAt(p.x, p.y))
            {
                this.placeTower(p.x, p.y, this.selectedType, false);
            }
        });

        this.refreshHUD();

        this.add.text(400, 568, 'Click any grassy area or build pad to place a Tower along the path — Towers auto-target enemies in range!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    canPlaceAt (x, y)
    {
        for (const pt of this.pathSamples)
        {
            if (Phaser.Math.Distance.Between(x, y, pt.x, pt.y) < 38)
            {
                return false;
            }
        }
        for (const t of this.towers)
        {
            if (Phaser.Math.Distance.Between(x, y, t.x, t.y) < 42)
            {
                return false;
            }
        }
        return true;
    }

    placeTower (x, y, typeIdx, free)
    {
        const spec = this.towerTypes[typeIdx];
        if (!free && this.gold < spec.cost)
        {
            return;
        }
        if (!free)
        {
            this.gold -= spec.cost;
        }

        const base = this.add.rectangle(x, y, 36, 36, 0x1e293b).setStrokeStyle(3, spec.color);
        const turret = this.add.image(x, y, spec.tex).setScale(1.2);
        this.tweens.add({ targets: [ base, turret ], scaleX: '+=0.15', scaleY: '+=0.15', yoyo: true, duration: 120 });

        this.towers.push({ x, y, spec, cooldown: 0, base, turret });
        this.sparks.explode(12, x, y);
        this.drawRanges();
        this.refreshHUD();
    }

    spawnEnemy (startT = 0)
    {
        const frames = [ 'slime', 'imp', 'hobgoblin' ];
        const pt = this.path.getPoint(startT);
        const sprite = this.add.image(pt.x, pt.y, 'monsters', frames[this.wave % frames.length]).setScale(0.24);
        const maxHp = 3 + this.wave;
        this.enemies.push({ sprite, t: startT, hp: maxHp, maxHp, speed: 0.055 });
    }

    drawRanges ()
    {
        this.rangeGfx.clear();
        for (const t of this.towers)
        {
            this.rangeGfx.fillStyle(t.spec.color, 0.11);
            this.rangeGfx.fillCircle(t.x, t.y, t.spec.range);
            this.rangeGfx.lineStyle(2, t.spec.color, 0.45);
            this.rangeGfx.strokeCircle(t.x, t.y, t.spec.range);
        }
    }

    drawPreview (x, y)
    {
        this.previewGfx.clear();
        if (y <= 95 || y >= 472)
        {
            return;
        }
        const spec = this.towerTypes[this.selectedType];
        const ok = this.canPlaceAt(x, y) && this.gold >= spec.cost;
        const col = ok ? 0x4ade80 : 0xef4444;
        this.previewGfx.fillStyle(col, 0.15);
        this.previewGfx.fillCircle(x, y, spec.range);
        this.previewGfx.lineStyle(2, col, 0.8);
        this.previewGfx.strokeCircle(x, y, spec.range);
        this.previewGfx.strokeRect(x - 18, y - 18, 36, 36);
    }

    refreshHUD ()
    {
        this.goldText.setText(`GOLD: ${this.gold}`);
        this.waveText.setText(`WAVE: ${this.wave}`);
        this.livesText.setText(`LIVES: ${this.lives}`);
        this.killsText.setText(`DEFEATED: ${this.defeated}`);
        this.toolBtns.forEach((btn, idx) =>
        {
            const active = idx === this.selectedType;
            btn.setFillStyle(active ? 0x334155 : 0x1e293b);
            btn.setStrokeStyle(active ? 3 : 2, active ? 0xfacc15 : this.towerTypes[idx].color);
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        this.spawnTimer -= delta;
        if (this.spawnTimer <= 0)
        {
            this.spawnTimer = 1750;
            this.spawnEnemy(0);
        }

        //  Move enemies along spline & draw HP bars
        this.hpGfx.clear();
        for (let i = this.enemies.length - 1; i >= 0; i--)
        {
            const e = this.enemies[i];
            e.t += e.speed * dt;
            if (e.t >= 1)
            {
                this.lives = Math.max(1, this.lives - 1);
                e.sprite.destroy();
                this.enemies.splice(i, 1);
                this.refreshHUD();
                continue;
            }
            const pt = this.path.getPoint(e.t);
            e.sprite.setPosition(pt.x, pt.y);

            const pct = Phaser.Math.Clamp(e.hp / e.maxHp, 0, 1);
            this.hpGfx.fillStyle(0x0f172a, 0.85);
            this.hpGfx.fillRect(pt.x - 16, pt.y - 24, 32, 5);
            this.hpGfx.fillStyle(pct > 0.4 ? 0x4ade80 : 0xef4444, 1);
            this.hpGfx.fillRect(pt.x - 16, pt.y - 24, 32 * pct, 5);
        }

        //  Towers fire at leading enemy within range
        for (const t of this.towers)
        {
            t.cooldown -= delta;
            if (t.cooldown > 0)
            {
                continue;
            }
            let target = null;
            for (const e of this.enemies)
            {
                const d = Phaser.Math.Distance.Between(t.x, t.y, e.sprite.x, e.sprite.y);
                if (d <= t.spec.range && (!target || e.t > target.t))
                {
                    target = e;
                }
            }
            if (target)
            {
                t.cooldown = t.spec.rate;
                target.hp -= t.spec.dmg;
                this.beams.push({ x1: t.x, y1: t.y, x2: target.sprite.x, y2: target.sprite.y, color: t.spec.color, ttl: 320 });
                this.sparks.explode(8, target.sprite.x, target.sprite.y);

                if (target.hp <= 0)
                {
                    this.defeated++;
                    this.gold += 20;
                    target.sprite.destroy();
                    this.enemies.splice(this.enemies.indexOf(target), 1);
                    this.refreshHUD();
                }
            }
        }

        //  Render laser/cannon beams
        this.beamGfx.clear();
        for (let i = this.beams.length - 1; i >= 0; i--)
        {
            const b = this.beams[i];
            b.ttl -= delta;
            if (b.ttl <= 0)
            {
                this.beams.splice(i, 1);
                continue;
            }
            const alpha = b.ttl / 320;
            this.beamGfx.lineStyle(5, b.color, alpha);
            this.beamGfx.lineBetween(b.x1, b.y1, b.x2, b.y2);
            this.beamGfx.lineStyle(2, 0xffffff, alpha);
            this.beamGfx.lineBetween(b.x1, b.y1, b.x2, b.y2);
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
