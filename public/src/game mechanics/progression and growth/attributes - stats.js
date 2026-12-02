class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 305, 740, 468, 0x0f172a, 0.88).setStrokeStyle(2, 0x334155);

        this.add.text(400, 26, 'Attributes & Stats', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Left panel: Hero preview & live derived performance stats
        this.add.rectangle(168, 295, 224, 390, 0x1e293b, 0.9).setStrokeStyle(2, 0x475569);
        this.hero = this.add.image(168, 280, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.1);
        this.add.text(168, 122, 'PALADIN', { font: 'bold 18px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.derivedText = this.add.text(168, 365, '', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0',
            align: 'center',
            lineSpacing: 8
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 380,
            speed: { min: 50, max: 160 },
            scale: { start: 0.35, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Right panel: Allocatable attributes with segmented stat bars
        this.points = 4;
        this.stats = [
            { key: 'STR', label: 'STRENGTH', desc: 'Melee ATK', value: 5, base: 3, max: 10, color: 0xef4444 },
            { key: 'DEX', label: 'DEXTERITY', desc: 'Crit & SPD', value: 4, base: 3, max: 10, color: 0x22c55e },
            { key: 'INT', label: 'INTELLECT', desc: 'Spell PWR', value: 3, base: 2, max: 10, color: 0x38bdf8 },
            { key: 'VIT', label: 'VITALITY', desc: 'Max HP', value: 4, base: 3, max: 10, color: 0xfacc15 }
        ];

        this.ptsText = this.add.text(312, 118, '', { font: 'bold 20px Arial', fill: '#facc15' });
        const resetBtn = this.add.rectangle(680, 128, 108, 34, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(680, 128, 'RESET', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.resetStats();
        });

        this.barGfx = this.add.graphics();
        this.valTexts = [];

        this.stats.forEach((s, i) =>
        {
            const y = 198 + i * 78;
            this.add.text(312, y - 16, `${s.key}  (${s.desc})`, { font: 'bold 15px Arial', fill: '#f8fafc' });
            const valTxt = this.add.text(608, y + 14, '', { font: 'bold 18px Arial', fill: '#ffffff' }).setOrigin(0.5);
            this.valTexts.push(valTxt);

            const minus = this.add.rectangle(655, y + 14, 34, 34, 0x334155)
                .setStrokeStyle(2, 0x64748b)
                .setInteractive({ useHandCursor: true });
            this.add.text(655, y + 14, '-', { font: 'bold 22px Arial', fill: '#f8fafc' }).setOrigin(0.5);

            const plus = this.add.rectangle(700, y + 14, 34, 34, 0x16a34a)
                .setStrokeStyle(2, 0x86efac)
                .setInteractive({ useHandCursor: true });
            this.add.text(700, y + 14, '+', { font: 'bold 22px Arial', fill: '#ffffff' }).setOrigin(0.5);

            minus.on('pointerdown', () => { this.autoDemo = false; this.changeStat(i, -1); });
            plus.on('pointerdown', () => { this.autoDemo = false; this.changeStat(i, 1); });
        });

        this.redraw();

        //  Gentle auto-allocation demo on startup
        this.autoDemo = true;
        this.demoIdx = 0;
        this.time.addEvent({
            delay: 650,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.points > 0)
                {
                    this.changeStat(this.demoIdx % this.stats.length, 1);
                    this.demoIdx++;
                }
                else
                {
                    this.resetStats();
                }
            }
        });

        this.add.text(400, 568, 'Click + / - buttons to invest Stat Points and watch derived combat numbers update live', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    changeStat (index, delta)
    {
        const s = this.stats[index];
        if (delta > 0 && (this.points <= 0 || s.value >= s.max))
        {
            return;
        }
        if (delta < 0 && s.value <= s.base)
        {
            return;
        }

        s.value += delta;
        this.points -= delta;
        const y = 198 + index * 78 + 14;
        if (delta > 0)
        {
            this.sparks.explode(14, 312 + (s.value - 1) * 26 + 10, y);
            this.tweens.add({ targets: this.hero, scale: 1.17, duration: 110, yoyo: true });
        }
        this.redraw();
    }

    resetStats ()
    {
        this.points = 6;
        this.stats.forEach((s) =>
        {
            s.value = s.base;
        });
        this.redraw();
    }

    redraw ()
    {
        this.ptsText.setText(`UNSPENT POINTS: ${this.points}`);
        this.barGfx.clear();

        this.stats.forEach((s, i) =>
        {
            const y = 198 + i * 78 + 4;
            for (let k = 0; k < s.max; k++)
            {
                const filled = k < s.value;
                this.barGfx.fillStyle(filled ? s.color : 0x1e293b, 1);
                this.barGfx.fillRoundedRect(312 + k * 26, y, 21, 20, 4);
                this.barGfx.lineStyle(1, filled ? 0xffffff : 0x475569, filled ? 0.5 : 0.8);
                this.barGfx.strokeRoundedRect(312 + k * 26, y, 21, 20, 4);
            }
            this.valTexts[i].setText(`${s.value}`);
        });

        const str = this.stats[0].value;
        const dex = this.stats[1].value;
        const intel = this.stats[2].value;
        const vit = this.stats[3].value;

        this.derivedText.setText([
            `ATK POWER:   ${10 + str * 5}`,
            `CRIT RATE:   ${5 + dex * 4}%`,
            `SPELL DMG:   ${8 + intel * 6}`,
            `MAX HP:      ${80 + vit * 25}`
        ].join('\n'));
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
