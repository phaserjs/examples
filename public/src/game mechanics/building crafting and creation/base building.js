class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky').setDisplaySize(800, 600);

        //  Hilltop ground & HUD bar
        this.add.rectangle(400, 488, 800, 128, 0x1e293b);
        this.add.rectangle(400, 434, 800, 22, 0x2f5e3b);
        this.add.rectangle(400, 566, 800, 68, 0x090d16, 0.94);

        this.add.text(400, 26, 'Base Building', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.gold = 140;
        this.repelled = 3;
        this.plots = [
            { id: 'mine', name: 'Gold Mine', x: 112, level: 0, max: 3, cost: 30, color: 0xf59e0b },
            { id: 'barracks', name: 'Barracks', x: 256, level: 1, max: 3, cost: 50, color: 0x3b82f6 },
            { id: 'keep', name: 'Citadel', x: 416, level: 2, max: 3, cost: 70, color: 0xeab308 },
            { id: 'tower', name: 'Watchtower', x: 564, level: 1, max: 3, cost: 50, color: 0x38bdf8 }
        ];

        //  Top status pills
        this.add.rectangle(130, 72, 190, 36, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.goldText = this.add.text(130, 72, 'GOLD: 140', { font: 'bold 15px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.add.rectangle(340, 72, 190, 36, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.baseLvText = this.add.text(340, 72, 'BASE POWER: 4', { font: 'bold 15px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.add.rectangle(575, 72, 240, 36, 0x0f172a, 0.88).setStrokeStyle(2, 0x4ade80);
        this.repelText = this.add.text(575, 72, 'RAIDERS REPELLED: 3', { font: 'bold 15px Arial', fill: '#86efac' }).setOrigin(0.5);

        this.baseGfx = this.add.graphics();
        this.boltGfx = this.add.graphics();

        //  Defender patrolling in front of barracks
        this.guard = this.add.image(315, 404, 'monsters', 'hero-warrior').setScale(0.32);

        //  Clickable upgrade zones & badges above each plot
        this.plotBadges = [];
        this.plotButtons = [];

        this.plots.forEach((plot, idx) =>
        {
            const hit = this.add.rectangle(plot.x, 345, 118, 175, 0xffffff, 0.001)
                .setInteractive({ useHandCursor: true });
            hit.on('pointerdown', () => this.upgradePlot(idx));

            const badge = this.add.text(plot.x, 232, '+ BUILD', {
                font: 'bold 13px Arial',
                fill: '#4ade80',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            this.plotBadges.push(badge);

            const bx = 112 + idx * 192;
            const btn = this.add.rectangle(bx, 492, 176, 40, 0x1e293b)
                .setStrokeStyle(2, plot.color)
                .setInteractive({ useHandCursor: true });
            const lbl = this.add.text(bx, 492, '', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            btn.on('pointerdown', () => this.upgradePlot(idx));
            this.plotButtons.push({ btn, lbl });
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue' ],
            lifespan: 460,
            speed: { min: 50, max: 160 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.raiders = [];
        this.bolts = [];
        this.fireCooldown = 250;
        this.spawnTimer = 1800;
        this.incomeTimer = 1500;

        //  Pre-seed approaching raiders and active turret bolt so defense looks alive immediately
        this.spawnRaider(700);
        this.spawnRaider(764);
        this.bolts.push({ x: 615, y: 315, vx: 210, vy: 170 });

        this.refreshUI();
        this.drawBase(0);

        this.add.text(400, 568, 'Click any Base Plot or Bottom Button to Build & Upgrade — Grow your Citadel and repel incoming raiders!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnRaider (x = 785)
    {
        const frame = Phaser.Utils.Array.GetRandom([ 'slime', 'imp', 'hobgoblin' ]);
        const sprite = this.add.image(x, 405, 'monsters', frame).setScale(0.28).setFlipX(true);
        this.raiders.push({ sprite, hp: 4 });
    }

    upgradePlot (idx)
    {
        const plot = this.plots[idx];
        const cost = plot.cost * (plot.level + 1);
        if (plot.level >= plot.max || this.gold < cost)
        {
            return;
        }

        this.gold -= cost;
        plot.level++;
        this.sparks.explode(20, plot.x, 370);
        this.floatMsg(plot.x, 290, `${plot.name.toUpperCase()} LV ${plot.level}!`, '#4ade80');
        this.refreshUI();
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 15px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 40, alpha: 0, duration: 850, onComplete: () => t.destroy() });
    }

    refreshUI ()
    {
        const totalLv = this.plots.reduce((sum, p) => sum + p.level, 0);
        this.goldText.setText(`GOLD: ${this.gold}`);
        this.baseLvText.setText(`BASE POWER: ${totalLv}`);
        this.repelText.setText(`RAIDERS REPELLED: ${this.repelled}`);

        this.plots.forEach((plot, idx) =>
        {
            const { btn, lbl } = this.plotButtons[idx];
            const badge = this.plotBadges[idx];
            if (plot.level >= plot.max)
            {
                btn.setFillStyle(0x0f172a).setStrokeStyle(2, 0x475569);
                lbl.setText(`${plot.name} MAX`).setColor('#94a3b8');
                badge.setText(`LV ${plot.level} ★`).setColor('#facc15');
            }
            else
            {
                const cost = plot.cost * (plot.level + 1);
                const canAfford = this.gold >= cost;
                const action = plot.level === 0 ? 'BUILD' : `LV ${plot.level + 1}`;
                btn.setFillStyle(canAfford ? 0x1e293b : 0x0f172a).setStrokeStyle(2, canAfford ? plot.color : 0x475569);
                lbl.setText(`${plot.name} ${action} (${cost}G)`).setColor(canAfford ? '#ffffff' : '#64748b');
                badge.setText(plot.level === 0 ? `+ BUILD (${cost}G)` : `+ UPGRADE`).setColor(canAfford ? '#4ade80' : '#94a3b8');
            }
        });
    }

    drawBase (time)
    {
        const g = this.baseGfx;
        g.clear();
        const groundY = 424;

        //  1. Gold Mine
        const mine = this.plots[0];
        if (mine.level === 0)
        {
            g.lineStyle(2, 0xf59e0b, 0.8);
            g.strokeRect(mine.x - 42, groundY - 22, 84, 22);
        }
        else
        {
            g.fillStyle(0x78350f, 1);
            g.fillRect(mine.x - 44, groundY - 48 - mine.level * 12, 88, 48 + mine.level * 12);
            g.fillStyle(0x0f172a, 1);
            g.fillRoundedRect(mine.x - 20, groundY - 38, 40, 38, { tl: 18, tr: 18, bl: 0, br: 0 });
            g.fillStyle(0xfacc15, 1);
            g.fillCircle(mine.x - 28, groundY - 10, 7);
            g.fillCircle(mine.x + 28, groundY - 10, 7);
        }

        //  2. Barracks
        const bar = this.plots[1];
        const bh = 54 + bar.level * 22;
        g.fillStyle(0x334155, 1);
        g.fillRect(bar.x - 48, groundY - bh, 96, bh);
        g.fillStyle(0x2563eb, 1);
        g.fillTriangle(bar.x - 56, groundY - bh, bar.x + 56, groundY - bh, bar.x, groundY - bh - 34);
        g.fillStyle(0x0f172a, 1);
        g.fillRect(bar.x - 14, groundY - 34, 28, 34);
        g.fillStyle(0x93c5fd, 1);
        g.fillRect(bar.x - 34, groundY - bh + 18, 14, 16);
        g.fillRect(bar.x + 20, groundY - bh + 18, 14, 16);

        //  3. Central Citadel Keep
        const keep = this.plots[2];
        const kh = 84 + keep.level * 30;
        g.fillStyle(0x475569, 1);
        g.fillRect(keep.x - 56, groundY - kh, 112, kh);
        g.lineStyle(2, 0x94a3b8, 1);
        g.strokeRect(keep.x - 56, groundY - kh, 112, kh);
        //  Battlements
        g.fillStyle(0x64748b, 1);
        for (let b = -54; b <= 38; b += 22)
        {
            g.fillRect(keep.x + b, groundY - kh - 14, 14, 14);
        }
        //  Golden roof & waving flag
        g.fillStyle(0xd97706, 1);
        g.fillTriangle(keep.x - 42, groundY - kh - 14, keep.x + 42, groundY - kh - 14, keep.x, groundY - kh - 58);
        const wave = Math.sin(time * 0.008) * 4;
        g.lineStyle(3, 0xe2e8f0, 1);
        g.lineBetween(keep.x, groundY - kh - 58, keep.x, groundY - kh - 92);
        g.fillStyle(0xef4444, 1);
        g.fillTriangle(keep.x, groundY - kh - 92, keep.x + 34, groundY - kh - 82 + wave, keep.x, groundY - kh - 72);
        //  Gate & glowing windows
        g.fillStyle(0x1e293b, 1);
        g.fillRoundedRect(keep.x - 20, groundY - 46, 40, 46, { tl: 18, tr: 18, bl: 0, br: 0 });
        g.fillStyle(0xfef08a, 0.9);
        g.fillRect(keep.x - 36, groundY - kh + 24, 16, 22);
        g.fillRect(keep.x + 20, groundY - kh + 24, 16, 22);

        //  4. Watchtower
        const tower = this.plots[3];
        const th = 94 + tower.level * 26;
        g.fillStyle(0x475569, 1);
        g.fillRect(tower.x - 26, groundY - th, 52, th);
        g.fillStyle(0x64748b, 1);
        g.fillRect(tower.x - 36, groundY - th - 16, 72, 20);
        g.fillStyle(0x38bdf8, 0.95);
        g.fillCircle(tower.x, groundY - th - 26, 11 + tower.level * 2);

        //  Perimeter Wall grows with total base level
        const totalLv = this.plots.reduce((s, p) => s + p.level, 0);
        const wallH = Math.min(28, 10 + totalLv * 2);
        g.fillStyle(0x64748b, 1);
        for (let wx = 58; wx <= 616; wx += 22)
        {
            g.fillRect(wx, groundY - wallH, 16, wallH);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.drawBase(time);

        //  Pulse plot badges & patrol barracks guard
        this.plotBadges.forEach((badge, idx) =>
        {
            const plot = this.plots[idx];
            const baseY = plot.level === 0 ? 372 : (idx === 2 ? 156 : 234);
            badge.y = baseY + Math.sin(time * 0.006 + idx) * 4;
        });
        this.guard.x = 305 + Math.sin(time * 0.0022) * 42;
        this.guard.setFlipX(Math.cos(time * 0.0022) < 0);

        //  Passive Gold income from Citadel + Mine
        this.incomeTimer -= delta;
        if (this.incomeTimer <= 0)
        {
            this.incomeTimer = 1700;
            const income = 8 + this.plots[0].level * 12 + this.plots[2].level * 5;
            this.gold += income;
            const srcX = this.plots[0].level > 0 ? this.plots[0].x : this.plots[2].x;
            this.floatMsg(srcX, 340, `+${income}G`, '#facc15');
            this.refreshUI();
        }

        //  Spawn raiders periodically
        this.spawnTimer -= delta;
        if (this.spawnTimer <= 0 && this.raiders.length < 3)
        {
            this.spawnTimer = 2600;
            this.spawnRaider(785);
        }

        //  Watchtower fires bolts at closest raider
        this.fireCooldown -= delta;
        const tower = this.plots[3];
        if (this.fireCooldown <= 0 && this.raiders.length > 0)
        {
            const target = this.raiders[0];
            if (target.sprite.x < 765)
            {
                this.fireCooldown = Math.max(420, 1150 - tower.level * 220);
                const sy = 424 - (94 + tower.level * 26) - 26;
                const ang = Phaser.Math.Angle.Between(tower.x, sy, target.sprite.x, target.sprite.y);
                this.bolts.push({ x: tower.x, y: sy, vx: Math.cos(ang) * 380, vy: Math.sin(ang) * 380 });
            }
        }

        //  Move raiders & resolve hits
        for (let i = this.raiders.length - 1; i >= 0; i--)
        {
            const r = this.raiders[i];
            if (r.sprite.x > 642)
            {
                r.sprite.x -= 42 * dt;
            }
        }

        this.boltGfx.clear();
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;

            this.boltGfx.fillStyle(0xfef08a, 1);
            this.boltGfx.fillCircle(b.x, b.y, 6);
            this.boltGfx.lineStyle(3, 0x38bdf8, 0.9);
            this.boltGfx.lineBetween(b.x, b.y, b.x - b.vx * 0.04, b.y - b.vy * 0.04);

            let hit = false;
            for (let j = this.raiders.length - 1; j >= 0; j--)
            {
                const r = this.raiders[j];
                if (Phaser.Math.Distance.Between(b.x, b.y, r.sprite.x, r.sprite.y) < 30)
                {
                    hit = true;
                    r.hp--;
                    this.sparks.explode(10, r.sprite.x, r.sprite.y);
                    if (r.hp <= 0)
                    {
                        this.repelled++;
                        this.gold += 15;
                        this.floatMsg(r.sprite.x, r.sprite.y - 24, '+15G', '#4ade80');
                        r.sprite.destroy();
                        this.raiders.splice(j, 1);
                        this.refreshUI();
                    }
                    break;
                }
            }
            if (hit || b.x > 810 || b.y > 440)
            {
                this.bolts.splice(i, 1);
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
