class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.image('firstaid', 'assets/sprites/firstaid.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 492, 800, 216, 0x0f172a, 0.94);
        this.add.rectangle(400, 384, 800, 3, 0xf59e0b);

        this.add.text(400, 26, 'Consumables', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Hero HP panel (top-left) and Remaining belt counter (top-right)
        this.add.rectangle(206, 102, 326, 62, 0x0f172a, 0.86).setStrokeStyle(2, 0x475569);
        this.hpText = this.add.text(64, 86, 'HERO HP: 36 / 100', {
            font: 'bold 16px Arial',
            fill: '#f87171'
        });
        this.hpGfx = this.add.graphics();

        this.add.rectangle(638, 102, 232, 62, 0x0f172a, 0.86).setStrokeStyle(2, 0xf59e0b);
        this.leftText = this.add.text(638, 102, 'CONSUMABLES: 3 / 3', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Hero and Enemy
        this.hero = this.add.image(210, 374, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(0.95);
        this.enemy = this.add.image(610, 374, 'monsters', 'magmagolem').setOrigin(0.5, 1).setScale(0.84).setFlipX(true);

        this.healSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white' ],
            lifespan: 520,
            speed: { min: 55, max: 165 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 360,
            speed: { min: 70, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.hp = 36;
        this.maxHp = 100;
        this.bolts = [];
        this.autoDemo = true;
        this.demoTimer = 100;

        //  Single-use consumable belt (3 finite slots)
        const defs = [
            { key: '1', name: 'Health Potion', heal: 40, texture: 'match3', frame: 'Match3_Icon_07', size: 42 },
            { key: '2', name: 'Field Medkit', heal: 45, texture: 'firstaid', frame: null, size: 38 },
            { key: '3', name: 'Life Elixir', heal: 60, texture: 'heart', frame: null, size: 40 }
        ];

        this.slots = defs.map((d, i) =>
        {
            const sx = 148 + i * 184;
            const sy = 472;

            const card = this.add.rectangle(sx, sy, 166, 108, 0x1e293b)
                .setStrokeStyle(2, 0xef4444)
                .setInteractive({ useHandCursor: true });

            const icon = d.frame
                ? this.add.image(sx, sy - 20, d.texture, d.frame).setDisplaySize(d.size, d.size)
                : this.add.image(sx, sy - 20, d.texture).setDisplaySize(d.size, d.size);

            const title = this.add.text(sx, sy + 16, `[${d.key}] ${d.name}`, {
                font: 'bold 13px Arial',
                fill: '#f8fafc'
            }).setOrigin(0.5);

            const sub = this.add.text(sx, sy + 36, `+${d.heal} HP (1 USE)`, {
                font: 'bold 12px Arial',
                fill: '#4ade80'
            }).setOrigin(0.5);

            const slot = { ...d, sx, sy, card, icon, title, sub, used: false };
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.useConsumable(i);
            });
            return slot;
        });

        //  Restock button for a fresh run
        const restockBtn = this.add.rectangle(700, 472, 132, 68, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(700, 472, 'RESTOCK\n[R] NEW RUN', {
            font: 'bold 13px Arial',
            fill: '#e2e8f0',
            align: 'center'
        }).setOrigin(0.5);
        restockBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.restockAll();
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.useConsumable(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.useConsumable(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.useConsumable(2); });
        this.input.keyboard.on('keydown-R', () => { this.autoDemo = false; this.restockAll(); });

        //  Fire an immediate bolt + periodic enemy attacks
        this.spawnBolt(500);
        this.time.addEvent({
            delay: 1450,
            loop: true,
            callback: () => this.spawnBolt(540)
        });

        this.add.text(400, 570, 'Press 1 / 2 / 3 or Click a Consumable to heal immediately — once used, each item is gone for the run!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    spawnBolt (startX)
    {
        const b = this.add.image(startX, 305, 'orb').setScale(1.7);
        this.bolts.push(b);
    }

    useConsumable (idx)
    {
        const slot = this.slots[idx];
        if (slot.used)
        {
            this.floatMsg(slot.sx, slot.sy - 40, 'ALREADY SPENT!', '#94a3b8');
            return;
        }

        slot.used = true;
        slot.card.setFillStyle(0x0f172a).setStrokeStyle(2, 0x334155);
        slot.icon.setAlpha(0.22).setTint(0x475569);
        slot.title.setColor('#475569');
        slot.sub.setText('SPENT (EMPTY)').setColor('#64748b');

        this.hp = Math.min(this.maxHp, this.hp + slot.heal);
        this.healSparks.explode(24, this.hero.x, this.hero.y - 65);
        this.floatMsg(this.hero.x, this.hero.y - 120, `+${slot.heal} HP`, '#4ade80');
        this.floatMsg(slot.sx, slot.sy - 40, 'CONSUMED!', '#fde047');
        this.refreshLeftCount();
    }

    restockAll ()
    {
        this.hp = 100;
        this.slots.forEach((slot) =>
        {
            slot.used = false;
            slot.card.setFillStyle(0x1e293b).setStrokeStyle(2, 0xef4444);
            slot.icon.setAlpha(1).clearTint();
            slot.title.setColor('#f8fafc');
            slot.sub.setText(`+${slot.heal} HP (1 USE)`).setColor('#4ade80');
        });
        this.refreshLeftCount();
        this.floatMsg(400, 220, 'NEW RUN — BELT RESTOCKED!', '#38bdf8');
    }

    refreshLeftCount ()
    {
        const left = this.slots.filter((s) => !s.used).length;
        this.leftText.setText(left > 0 ? `CONSUMABLES: ${left} / 3` : 'NO POTIONS LEFT!');
        this.leftText.setColor(left > 0 ? '#fde047' : '#f87171');
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 18px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 44, alpha: 0, duration: 780, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Auto-demo uses potions when HP gets dangerously low, and restocks after exhausting all 3
        if (this.autoDemo)
        {
            this.demoTimer -= delta;
            if (this.demoTimer <= 0 && this.hp <= 45)
            {
                const avail = this.slots.findIndex((s) => !s.used);
                if (avail !== -1)
                {
                    this.useConsumable(avail);
                    this.demoTimer = 1500;
                }
            }
        }

        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x -= 260 * dt;

            if (b.x <= this.hero.x + 36)
            {
                this.hp = Math.max(0, this.hp - 22);
                this.hitSparks.explode(14, this.hero.x + 15, b.y);
                this.hero.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(140, () => this.hero.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                this.floatMsg(this.hero.x + 10, this.hero.y - 110, '-22 HP', '#f87171');

                if (this.hp <= 0)
                {
                    this.restockAll();
                }

                b.destroy();
                this.bolts.splice(i, 1);
            }
        }

        //  Draw HP bar
        this.hpGfx.clear();
        const bx = 62;
        const by = 110;
        const bw = 288;
        const color = this.hp <= 35 ? 0xef4444 : (this.hp <= 65 ? 0xf59e0b : 0x22c55e);

        this.hpGfx.fillStyle(0x1e293b, 1);
        this.hpGfx.fillRoundedRect(bx, by, bw, 16, 5);
        this.hpGfx.lineStyle(1.5, 0x94a3b8, 0.8);
        this.hpGfx.strokeRoundedRect(bx, by, bw, 16, 5);
        this.hpGfx.fillStyle(color, 1);
        this.hpGfx.fillRoundedRect(bx + 2, by + 2, (bw - 4) * (this.hp / this.maxHp), 12, 4);

        this.hpText.setText(`HERO HP: ${this.hp} / ${this.maxHp}`);
        this.hpText.setColor(this.hp <= 35 ? '#f87171' : (this.hp <= 65 ? '#fbbf24' : '#4ade80'));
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
