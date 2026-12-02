class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('cavern', 'assets/skies/cavern1.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'cavern').setTint(0x94a3b8);
        this.add.rectangle(400, 488, 800, 224, 0x0f172a, 0.85);
        this.add.rectangle(400, 380, 800, 5, 0x475569);

        //  Title
        this.add.text(400, 24, 'Team Roles', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 54, 'THE HOLY TRINITY:  HEALER SUSTAINS  →  TANK HOLDS AGGRO  ←  DPS BURNS BOSS', {
            font: 'bold 13px Arial',
            fill: '#e2e8f0',
            backgroundColor: '#0f172a',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5);

        //  Party Formation: Backline Healer, Midline DPS, Frontline Tank vs Raid Boss
        this.healer = this.makeUnit(120, 326, 'hero-mage', 0.72, 'HEALER', 'RESTORES TANK', 0x4ade80, '#4ade80', 100);
        this.dps = this.makeUnit(268, 328, 'hero-ranger', 0.74, 'DPS', 'HIGH DAMAGE', 0xfbbf24, '#fbbf24', 100);
        this.tank = this.makeUnit(430, 324, 'hero-warrior', 0.84, 'TANK', 'SHIELD & AGGRO', 0x38bdf8, '#38bdf8', 74);
        this.boss = this.makeUnit(666, 302, 'icegolem', 0.86, 'RAID BOSS', 'TARGETS TANK', 0xef4444, '#f87171', 76);

        //  Tank's Glowing Protective Energy Shield Arc
        this.shieldGfx = this.add.graphics();
        this.shieldUp = true;

        //  Live projectile & heal-orb arrays
        this.heals = [];
        this.bolts = [];
        this.autoTimer = { heal: 0, dps: 0, boss: 0 };

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'blue', 'red' ],
            speed: { min: 50, max: 160 },
            lifespan: 380,
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Role Ability Bar
        const makeSkill = (x, label, sub, color, cb) =>
        {
            const btn = this.add.rectangle(x, 474, 174, 54, color, 0.92)
                .setStrokeStyle(2, 0xe2e8f0)
                .setInteractive({ useHandCursor: true });
            this.add.text(x, 464, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
            this.add.text(x, 484, sub, { font: '11px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
            btn.on('pointerdown', cb);
        };

        makeSkill(118, '1: HEAL TANK', 'Support (+22 HP)', 0x15803d, () => this.castHeal());
        makeSkill(306, '2: DPS VOLLEY', 'Damage (-18 Boss)', 0xb45309, () => this.fireDps());
        makeSkill(494, '3: TANK SHIELD', 'Toggle Block / Aggro', 0x0369a1, () => this.toggleShield());
        makeSkill(682, '4: BOSS SLAM', 'Test Tank Mitigation', 0xb91c1c, () => this.bossStrike());

        this.keys = this.input.keyboard.addKeys('ONE,TWO,THREE,FOUR');

        //  Seed active mid-flight Heal arc & DPS bolt so all 3 roles show instantly
        this.castHeal(0.45);
        this.fireDps(535);
        this.drawShield(1);

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Press 1–4 or Click Role Skills  |  Try Turning Off Tank Shield (3) to See Why Coordination Matters!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    makeUnit (x, y, frame, scale, role, desc, color, hex, hp)
    {
        this.add.ellipse(x, 384, 88, 20, 0x000000, 0.45);
        const sprite = this.add.image(x, y, 'monsters', frame).setScale(scale);
        const badge = this.add.text(x, 152, role, {
            font: 'bold 15px Arial',
            fill: hex,
            backgroundColor: '#0f172a',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5);
        const sub = this.add.text(x, 178, desc, { font: 'bold 11px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        this.add.rectangle(x, 200, 108, 12, 0x1e293b).setStrokeStyle(1, color);
        const bar = this.add.rectangle(x - 52, 200, 104 * (hp / 100), 8, color).setOrigin(0, 0.5);
        return { x, y, sprite, badge, sub, bar, hp, maxHp: 100, color, hex };
    }

    updateBar (u)
    {
        u.bar.width = Math.max(0, 104 * (u.hp / u.maxHp));
    }

    floatText (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 18px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 42, alpha: 0, duration: 680, onComplete: () => t.destroy() });
    }

    drawShield (pulse)
    {
        this.shieldGfx.clear();
        if (!this.shieldUp)
        {
            return;
        }
        const sx = this.tank.x + 50;
        const sy = this.tank.y - 6;
        this.shieldGfx.lineStyle(8, 0x38bdf8, 0.35 + pulse * 0.25);
        this.shieldGfx.beginPath();
        this.shieldGfx.arc(sx - 24, sy, 66, -0.78, 0.78, false);
        this.shieldGfx.strokePath();
        this.shieldGfx.lineStyle(3, 0xe0f2fe, 0.95);
        this.shieldGfx.beginPath();
        this.shieldGfx.arc(sx - 24, sy, 66, -0.78, 0.78, false);
        this.shieldGfx.strokePath();
    }

    toggleShield ()
    {
        this.shieldUp = !this.shieldUp;
        this.tank.sub.setText(this.shieldUp ? 'SHIELD & AGGRO' : 'SHIELD DOWN!').setColor(this.shieldUp ? '#cbd5e1' : '#f87171');
        this.boss.sub.setText(this.shieldUp ? 'TARGETS TANK' : 'TARGETS DPS!').setColor(this.shieldUp ? '#cbd5e1' : '#fde047');
        this.drawShield(1);
    }

    castHeal (initProg)
    {
        const plus = this.add.text(this.healer.x + 20, this.healer.y - 40, ' +HP ', {
            font: 'bold 18px Arial',
            fill: '#4ade80',
            backgroundColor: '#052e16',
            stroke: '#052e16',
            strokeThickness: 2,
            padding: { x: 4, y: 2 }
        }).setOrigin(0.5);
        this.heals.push({ obj: plus, prog: initProg || 0 });
    }

    fireDps (startX)
    {
        const bolt = this.add.image(startX || this.dps.x + 36, this.dps.y - 10, 'orb').setScale(1.45).setTint(0xfbbf24);
        this.bolts.push(bolt);
    }

    bossStrike ()
    {
        const target = this.shieldUp ? this.tank : this.dps;
        const dmg = this.shieldUp ? 12 : 34;

        this.tweens.add({ targets: this.boss.sprite, x: this.boss.x - 36, duration: 120, yoyo: true });
        target.hp = Math.max(12, target.hp - dmg);
        this.updateBar(target);
        this.sparks.explode(14, target.x + 24, target.y - 10);
        this.floatText(target.x, target.y - 68, this.shieldUp ? `BLOCKED -${dmg}` : `CRIT -${dmg}!`, this.shieldUp ? '#38bdf8' : '#f87171');
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const pulse = (Math.sin(time / 180) + 1) * 0.5;
        this.drawShield(pulse);

        if (Phaser.Input.Keyboard.JustDown(this.keys.ONE)) this.castHeal();
        if (Phaser.Input.Keyboard.JustDown(this.keys.TWO)) this.fireDps();
        if (Phaser.Input.Keyboard.JustDown(this.keys.THREE)) this.toggleShield();
        if (Phaser.Input.Keyboard.JustDown(this.keys.FOUR)) this.bossStrike();

        //  Automated Holy Trinity cadence
        this.autoTimer.heal += delta;
        this.autoTimer.dps += delta;
        this.autoTimer.boss += delta;
        if (this.autoTimer.heal > 1550)
        {
            this.autoTimer.heal = 0;
            this.castHeal();
        }
        if (this.autoTimer.dps > 950)
        {
            this.autoTimer.dps = 0;
            this.fireDps();
        }
        if (this.autoTimer.boss > 1750)
        {
            this.autoTimer.boss = 0;
            this.bossStrike();
        }

        //  Arcing Healer orbs from Healer -> Tank
        for (let i = this.heals.length - 1; i >= 0; i--)
        {
            const h = this.heals[i];
            h.prog += dt * 1.15;
            const x = Phaser.Math.Linear(this.healer.x + 18, this.tank.x, h.prog);
            const y = this.healer.y - 36 - Math.sin(h.prog * Math.PI) * 95;
            h.obj.setPosition(x, y);

            if (h.prog >= 1)
            {
                const healTarget = this.shieldUp ? this.tank : this.dps;
                healTarget.hp = Math.min(100, healTarget.hp + 20);
                this.updateBar(healTarget);
                this.sparks.explode(10, healTarget.x, healTarget.y - 20);
                this.floatText(healTarget.x, healTarget.y - 54, '+20', '#4ade80');
                h.obj.destroy();
                this.heals.splice(i, 1);
            }
        }

        //  DPS Bolts hitting Raid Boss
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x += 430 * dt;
            if (b.x >= this.boss.x - 48)
            {
                this.boss.hp -= 14;
                if (this.boss.hp <= 0) this.boss.hp = 100;
                this.updateBar(this.boss);
                this.sparks.explode(12, b.x, b.y);
                this.floatText(this.boss.x, this.boss.y - 76, '-14', '#fbbf24');
                b.destroy();
                this.bolts.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0f172a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
