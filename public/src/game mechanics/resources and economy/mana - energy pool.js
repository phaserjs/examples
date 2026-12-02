class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('orbBlue', 'assets/sprites/orb-blue.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 480, 800, 240, 0x0f172a, 0.94);
        this.add.rectangle(400, 360, 800, 3, 0x38bdf8);

        this.add.text(400, 26, 'Mana / Energy Pool', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.mage = this.add.image(155, 352, 'monsters', 'hero-mage').setOrigin(0.5, 1).setScale(0.95);
        this.golem = this.add.image(645, 352, 'monsters', 'stonegolem').setOrigin(0.5, 1).setScale(0.84).setFlipX(true);

        this.dmgTotal = 0;
        this.golemLabel = this.add.text(645, 128, 'TRAINING GOLEM  |  DMG: 0', {
            font: 'bold 15px Arial',
            fill: '#bae6fd',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            lifespan: 420,
            speed: { min: 70, max: 220 },
            scale: { start: 0.48, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.mana = 100;
        this.maxMana = 100;
        this.regenPerSec = 15;
        this.spellsInFlight = [];
        this.manaGfx = this.add.graphics();

        //  Mana Pool HUD labels
        this.add.text(44, 396, 'MANA POOL', {
            font: 'bold 16px Arial',
            fill: '#38bdf8'
        }).setOrigin(0, 0.5);

        this.manaText = this.add.text(632, 396, '100 / 100 MP', {
            font: 'bold 16px Arial',
            fill: '#bae6fd'
        }).setOrigin(0, 0.5);

        this.add.text(400, 424, '+15 MP / sec passive regeneration', {
            font: '13px Arial',
            fill: '#60a5fa'
        }).setOrigin(0.5);

        //  Three interactive spells at different mana costs
        const spellDefs = [
            { key: '1', name: 'Arcane Bolt', cost: 20, dmg: 22, color: 0x38bdf8, scale: 1.5 },
            { key: '2', name: 'Frost Nova', cost: 40, dmg: 48, color: 0x22d3ee, scale: 2.1 },
            { key: '3', name: 'Astral Surge', cost: 65, dmg: 85, color: 0xa855f7, scale: 2.8 }
        ];

        this.spellBtns = spellDefs.map((s, i) =>
        {
            const bx = 154 + i * 246;
            const by = 486;

            const box = this.add.rectangle(bx, by, 218, 66, 0x1e293b)
                .setStrokeStyle(2, s.color)
                .setInteractive({ useHandCursor: true });

            const nameTxt = this.add.text(bx, by - 12, `[${s.key}] ${s.name}`, {
                font: 'bold 15px Arial',
                fill: '#ffffff'
            }).setOrigin(0.5);

            const costTxt = this.add.text(bx, by + 13, `COST: ${s.cost} MP  |  ${s.dmg} DMG`, {
                font: 'bold 12px Arial',
                fill: '#38bdf8'
            }).setOrigin(0.5);

            const entry = { ...s, bx, by, box, nameTxt, costTxt };
            box.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.castSpell(i);
            });
            return entry;
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.castSpell(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.castSpell(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.castSpell(2); });

        this.autoDemo = true;
        this.demoStep = 1;

        //  Seed active mid-flight casts so screenshot immediately shows spent Mana Pool + flying magic
        this.mana = 48;
        const seedBolt = this.add.image(235, 265, 'orbBlue').setScale(2.2).setTint(0x22d3ee);
        seedBolt.dmg = 48;
        seedBolt.spellColor = 0x22d3ee;
        this.spellsInFlight.push(seedBolt);
        this.sparks.explode(14, this.mage.x + 36, 265);
        this.floatMsg(400, 368, '-40 MP', '#38bdf8');

        this.time.addEvent({
            delay: 1150,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const order = [ 0, 1, 2 ];
                const idx = order[this.demoStep % order.length];
                if (this.mana >= this.spellBtns[idx].cost)
                {
                    this.castSpell(idx);
                    this.demoStep++;
                }
            }
        });

        this.add.text(400, 570, 'Press 1 / 2 / 3 or Click Spells to spend Mana  |  Manage bursts while waiting for regeneration', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);
    }

    castSpell (idx)
    {
        const spell = this.spellBtns[idx];
        if (this.mana < spell.cost)
        {
            this.floatMsg(spell.bx, spell.by - 42, 'NOT ENOUGH MANA!', '#f87171');
            this.tweens.add({ targets: spell.box, x: spell.bx + 6, duration: 45, yoyo: true, repeat: 2 });
            return;
        }

        this.mana -= spell.cost;
        this.tweens.add({ targets: this.mage, x: 175, duration: 90, yoyo: true });
        this.sparks.explode(14, this.mage.x + 36, 265);
        this.floatMsg(400, 368, `-${spell.cost} MP`, '#38bdf8');

        const proj = this.add.image(this.mage.x + 42, 265, 'orbBlue').setScale(spell.scale).setTint(spell.color);
        proj.dmg = spell.dmg;
        proj.spellColor = spell.color;
        this.spellsInFlight.push(proj);
    }

    floatMsg (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 17px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 38, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Continuous Mana regeneration
        this.mana = Math.min(this.maxMana, this.mana + this.regenPerSec * dt);

        //  Move spells toward training golem
        for (let i = this.spellsInFlight.length - 1; i >= 0; i--)
        {
            const p = this.spellsInFlight[i];
            p.x += 340 * dt;
            p.rotation += 6 * dt;

            if (p.x >= this.golem.x - 42)
            {
                this.dmgTotal += p.dmg;
                this.golemLabel.setText(`TRAINING GOLEM  |  DMG: ${this.dmgTotal}`);
                this.sparks.explode(22, this.golem.x - 20, p.y);
                this.golem.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(120, () => this.golem.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                this.floatMsg(this.golem.x, 200, `-${p.dmg}!`, '#bae6fd');

                p.destroy();
                this.spellsInFlight.splice(i, 1);
            }
        }

        //  Draw glowing Mana Pool bar
        this.manaGfx.clear();
        const bx = 158;
        const by = 384;
        const bw = 456;
        const bh = 24;

        this.manaGfx.fillStyle(0x1e293b, 1);
        this.manaGfx.fillRoundedRect(bx, by, bw, bh, 7);
        this.manaGfx.lineStyle(2, 0x38bdf8, 1);
        this.manaGfx.strokeRoundedRect(bx, by, bw, bh, 7);

        const fillW = Math.max(0, (bw - 6) * (this.mana / this.maxMana));
        if (fillW > 2)
        {
            this.manaGfx.fillStyle(0x0284c7, 1);
            this.manaGfx.fillRoundedRect(bx + 3, by + 3, fillW, bh - 6, 5);
            this.manaGfx.fillStyle(0x38bdf8, 0.75);
            this.manaGfx.fillRoundedRect(bx + 3, by + 3, fillW, (bh - 6) * 0.45, 4);
        }

        this.manaText.setText(`${Math.floor(this.mana)} / ${this.maxMana} MP`);

        //  Update spell button affordability
        this.spellBtns.forEach((s) =>
        {
            const ready = this.mana >= s.cost;
            s.box.setFillStyle(ready ? 0x1e293b : 0x0b1220);
            s.box.setStrokeStyle(2, ready ? s.color : 0x334155);
            s.nameTxt.setColor(ready ? '#ffffff' : '#64748b');
            s.costTxt.setColor(ready ? '#38bdf8' : '#ef4444');
        });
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
