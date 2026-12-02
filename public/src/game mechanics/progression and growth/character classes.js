class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 466, 800, 268, 0x0f172a, 0.92);
        this.add.rectangle(400, 332, 800, 3, 0x38bdf8);

        this.add.text(400, 26, 'Character Classes', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.classes = [
            {
                name: 'WARRIOR',
                frame: 'hero-warrior',
                role: 'Frontline Tank  •  Heavy Armor & Melee',
                ability: 'SHIELD BASH',
                color: 0xef4444,
                hex: '#f87171',
                flare: 'red',
                stats: { HP: 95, ATK: 80, SPD: 45, MAG: 25 }
            },
            {
                name: 'RANGER',
                frame: 'hero-ranger',
                role: 'Agile Marksman  •  High Speed & Crit',
                ability: 'VOLLEY SHOT',
                color: 0x22c55e,
                hex: '#4ade80',
                flare: 'green',
                stats: { HP: 65, ATK: 75, SPD: 95, MAG: 40 }
            },
            {
                name: 'MAGE',
                frame: 'hero-mage',
                role: 'Arcane Nuker  •  Elemental AoE Spells',
                ability: 'ARCANE NOVA',
                color: 0x38bdf8,
                hex: '#38bdf8',
                flare: 'blue',
                stats: { HP: 45, ATK: 35, SPD: 60, MAG: 100 }
            }
        ];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'green', 'blue', 'yellow' ],
            lifespan: 450,
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Three selectable class pedestals across the stage
        this.views = this.classes.map((cls, i) =>
        {
            const x = 165 + i * 235;
            const frame = this.add.rectangle(x, 198, 194, 218, 0x0f172a, 0.58)
                .setStrokeStyle(3, 0x475569)
                .setInteractive({ useHandCursor: true });
            const pedestal = this.add.ellipse(x, 272, 130, 24, cls.color, 0.25);
            const sprite = this.add.image(x, 270, 'monsters', cls.frame).setOrigin(0.5, 1).setScale(0.98);
            const label = this.add.text(x, 290, `[${i + 1}] ${cls.name}`, {
                font: 'bold 16px Arial',
                fill: '#e2e8f0'
            }).setOrigin(0.5);

            frame.on('pointerdown', () => { this.autoDemo = false; this.selectClass(i); });
            return { x, frame, pedestal, sprite, label };
        });

        //  Bottom class card showing role, signature ability & 4 stat bars
        this.classTitle = this.add.text(56, 360, '', { font: 'bold 22px Arial', fill: '#ffffff' });
        this.classRole = this.add.text(56, 392, '', { font: '15px Arial', fill: '#cbd5e1' });

        this.abilityBtn = this.add.rectangle(168, 466, 224, 46, 0x2563eb)
            .setStrokeStyle(2, 0xffffff)
            .setInteractive({ useHandCursor: true });
        this.abilityBtnTxt = this.add.text(168, 466, '', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.abilityBtn.on('pointerdown', () => { this.autoDemo = false; this.previewAbility(); });

        this.statKeys = [ 'HP', 'ATK', 'SPD', 'MAG' ];
        this.statColors = [ 0xef4444, 0xf97316, 0x22c55e, 0x38bdf8 ];
        this.barGfx = this.add.graphics();
        this.statVals = this.statKeys.map((k, i) =>
        {
            const y = 368 + i * 38;
            this.add.text(392, y, k, { font: 'bold 15px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);
            return this.add.text(740, y, '', { font: 'bold 15px Arial', fill: '#f8fafc' }).setOrigin(1, 0.5);
        });

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.selectClass(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.selectClass(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.selectClass(2); });
        this.input.keyboard.on('keydown-LEFT', () => { this.autoDemo = false; this.selectClass((this.selected + 2) % 3); });
        this.input.keyboard.on('keydown-RIGHT', () => { this.autoDemo = false; this.selectClass((this.selected + 1) % 3); });
        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.previewAbility(); });

        this.selected = 0;
        this.selectClass(0);

        //  Cycle classes gently in auto-demo
        this.autoDemo = true;
        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.selectClass((this.selected + 1) % 3);
                }
            }
        });

        this.add.text(400, 568, 'Click a hero or press 1 / 2 / 3 / Arrows to compare classes  |  SPACE to test signature ability', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    selectClass (index)
    {
        this.selected = index;
        const cls = this.classes[index];

        this.views.forEach((v, i) =>
        {
            const on = i === index;
            v.frame.setStrokeStyle(on ? 4 : 2, on ? cls.color : 0x334155);
            v.frame.setFillStyle(on ? cls.color : 0x0f172a, on ? 0.2 : 0.58);
            v.pedestal.setAlpha(on ? 0.5 : 0.14);
            v.sprite.setAlpha(on ? 1 : 0.78);
            v.label.setColor(on ? cls.hex : '#94a3b8');
        });

        this.classTitle.setText(cls.name).setColor(cls.hex);
        this.classRole.setText(cls.role);
        this.abilityBtn.setFillStyle(cls.color, 0.9);
        this.abilityBtnTxt.setText(`[SPACE] ${cls.ability}`);

        this.barGfx.clear();
        this.statKeys.forEach((k, i) =>
        {
            const y = 368 + i * 38;
            const val = cls.stats[k];
            this.barGfx.fillStyle(0x1e293b, 1);
            this.barGfx.fillRoundedRect(448, y - 10, 240, 20, 5);
            this.barGfx.fillStyle(this.statColors[i], 1);
            this.barGfx.fillRoundedRect(451, y - 7, 234 * (val / 100), 14, 4);
            this.statVals[i].setText(`${val}`);
        });

        this.previewAbility();
    }

    previewAbility ()
    {
        const cls = this.classes[this.selected];
        const v = this.views[this.selected];
        this.sparks.updateConfig({ frame: [ cls.flare, 'white' ] });
        this.sparks.explode(22, v.x, 195);

        const ring = this.add.circle(v.x, 200, 32, cls.color, 0.22).setStrokeStyle(3, cls.color);
        this.tweens.add({ targets: ring, scale: 2.3, alpha: 0, duration: 420, onComplete: () => ring.destroy() });

        const pop = this.add.text(v.x, 118, `${cls.ability}!`, {
            font: 'bold 16px Arial',
            fill: cls.hex,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 84, alpha: 0, duration: 700, onComplete: () => pop.destroy() });
    }

    update (time)
    {
        this.views.forEach((v, i) =>
        {
            v.sprite.y = i === this.selected ? 270 - Math.abs(Math.sin(time * 0.007)) * 10 : 270;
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
