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
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 520, 800, 160, 0x0f172a, 0.92);
        this.add.rectangle(400, 442, 800, 3, 0x334155);

        this.add.text(400, 26, 'Aggro / Threat', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tetherGfx = this.add.graphics();
        this.barGfx = this.add.graphics();

        //  Boss hovers above the party and targets whoever has highest threat
        this.boss = this.add.image(200, 155, 'monsters', 'ogre').setScale(0.62);
        this.bossLabel = this.add.text(200, 74, 'BOSS TARGET: TANK', {
            font: 'bold 16px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        const roleDefs = [
            { role: 'TANK', frame: 'hero-warrior', x: 190, scale: 0.78, threat: 82, btn: '[1] TAUNT +45', add: 45, color: 0x2563eb },
            { role: 'DPS', frame: 'assassin', x: 400, scale: 0.90, threat: 60, btn: '[2] NUKE +38', add: 38, color: 0xdc2626 },
            { role: 'HEALER', frame: 'hero-mage', x: 610, scale: 0.74, threat: 30, btn: '[3] HEAL +22', add: 22, color: 0x16a34a }
        ];

        this.party = roleDefs.map((d, i) =>
        {
            const sprite = this.add.image(d.x, 444, 'monsters', d.frame).setOrigin(0.5, 1).setScale(d.scale);
            const nameTxt = this.add.text(d.x, 250, d.role, {
                font: 'bold 15px Arial',
                fill: '#e2e8f0',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            const valTxt = this.add.text(d.x, 294, `Threat: ${d.threat}`, {
                font: 'bold 13px Arial',
                fill: '#fca5a5'
            }).setOrigin(0.5);

            const btn = this.add.rectangle(d.x, 488, 156, 38, d.color, 0.95)
                .setStrokeStyle(2, 0xffffff, 0.45)
                .setInteractive({ useHandCursor: true });
            this.add.text(d.x, 488, d.btn, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

            const member = { ...d, sprite, nameTxt, valTxt, index: i };
            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.useAbility(i);
            });
            return member;
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            lifespan: 360,
            speed: { min: 70, max: 190 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.targetIndex = 0;
        this.autoDemo = true;
        this.demoStep = 0;

        this.input.keyboard.on('keydown-ONE', () => { this.autoDemo = false; this.useAbility(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.autoDemo = false; this.useAbility(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.autoDemo = false; this.useAbility(2); });

        this.add.text(400, 566, '1: Tank Taunt  |  2: DPS Nuke  |  3: Healer Heal  (Boss switches target to whoever tops the Threat meter!)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Auto-demo periodically triggers DPS pull and Tank reclaim
        this.time.addEvent({
            delay: 1450,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo) return;
                const seq = [ 1, 0, 2, 1 ];
                this.useAbility(seq[this.demoStep++ % seq.length]);
            }
        });
    }

    useAbility (idx)
    {
        const m = this.party[idx];
        m.threat = Math.min(100, m.threat + m.add);

        //  Slight decay on others so threat stays dynamic
        this.party.forEach((p, i) =>
        {
            if (i !== idx)
            {
                p.threat = Math.max(10, p.threat - 10);
            }
        });

        this.tweens.add({ targets: m.sprite, y: 424, duration: 90, yoyo: true });
        this.sparks.explode(12, m.sprite.x, m.sprite.y - 75);

        const pop = this.add.text(m.sprite.x, m.sprite.y - 148, `+${m.add} THREAT`, {
            font: 'bold 17px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 36, alpha: 0, duration: 680, onComplete: () => pop.destroy() });

        //  Determine highest-threat hero
        let topIdx = 0;
        this.party.forEach((p, i) =>
        {
            if (p.threat > this.party[topIdx].threat)
            {
                topIdx = i;
            }
        });

        if (topIdx !== this.targetIndex)
        {
            this.targetIndex = topIdx;
            const alert = this.add.text(400, 215, `AGGRO SWITCHED → ${this.party[topIdx].role}!`, {
                font: 'bold 20px Arial',
                fill: '#f87171',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.tweens.add({ targets: alert, y: 185, alpha: 0, duration: 900, onComplete: () => alert.destroy() });
        }
    }

    update (time, delta)
    {
        const tgt = this.party[this.targetIndex];
        this.boss.x = Phaser.Math.Linear(this.boss.x, tgt.x, Math.min(1, delta * 0.008));
        this.boss.y = 148 + Math.sin(time * 0.004) * 7;
        this.bossLabel.setPosition(this.boss.x, 70).setText(`BOSS TARGET: ${tgt.role}`);

        //  Draw glowing red dashed aggro tether from Boss to current target
        this.tetherGfx.clear();
        this.tetherGfx.lineStyle(4, 0xef4444, 0.9);
        const y0 = this.boss.y + 52;
        const y1 = 236;
        const segs = 8;
        for (let s = 0; s < segs; s += 2)
        {
            const f1 = s / segs;
            const f2 = (s + 1) / segs;
            this.tetherGfx.lineBetween(
                Phaser.Math.Linear(this.boss.x, tgt.x, f1),
                Phaser.Math.Linear(y0, y1, f1),
                Phaser.Math.Linear(this.boss.x, tgt.x, f2),
                Phaser.Math.Linear(y0, y1, f2)
            );
        }

        //  Draw threat meters & highlight active aggro target
        this.barGfx.clear();
        this.party.forEach((p, i) =>
        {
            const isTgt = i === this.targetIndex;
            p.valTxt.setText(`Threat: ${Math.round(p.threat)}`);
            p.nameTxt.setColor(isTgt ? '#f87171' : '#e2e8f0');

            if (isTgt)
            {
                this.barGfx.lineStyle(3, 0xef4444, 0.85);
                this.barGfx.strokeCircle(p.x, 386, 56);
            }

            this.barGfx.fillStyle(0x0f172a, 0.92);
            this.barGfx.fillRoundedRect(p.x - 62, 266, 124, 14, 4);
            this.barGfx.fillStyle(isTgt ? 0xef4444 : 0xf97316, 1);
            this.barGfx.fillRoundedRect(p.x - 60, 268, 120 * (p.threat / 100), 10, 3);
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
