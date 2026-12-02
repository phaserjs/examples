class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 488, 800, 224, 0x0f172a, 0.93);
        this.add.rectangle(400, 376, 800, 3, 0x60a5fa);

        this.add.text(400, 26, 'Loot & Equipment', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.gearPool = [
            { name: 'Iron Blade', atk: 12, icon: 'Match3_Icon_18', color: '#4ade80', hex: 0x4ade80 },
            { name: 'Frost Edge', atk: 18, icon: 'Match3_Icon_19', color: '#38bdf8', hex: 0x38bdf8 },
            { name: 'Amethyst Fang', atk: 26, icon: 'Match3_Icon_22', color: '#c084fc', hex: 0xc084fc },
            { name: 'Solar Relic', atk: 36, icon: 'Match3_Icon_24', color: '#facc15', hex: 0xfacc15 }
        ];
        this.equippedIdx = 0;
        this.dropItem = null;

        this.hero = this.add.image(195, 360, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(1.0);
        this.enemy = this.add.image(615, 360, 'monsters', 'hobgoblin').setOrigin(0.5, 1).setScale(0.95).setFlipX(true);
        this.enemy.setInteractive({ useHandCursor: true });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 70, max: 200 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Equipped gear HUD card on bottom-left
        this.add.rectangle(245, 466, 420, 120, 0x1e293b, 0.95).setStrokeStyle(2, 0x475569);
        this.add.text(58, 418, 'EQUIPPED WEAPON', { font: 'bold 13px Arial', fill: '#94a3b8' });
        this.eqIcon = this.add.image(98, 476, 'match3', 'Match3_Icon_18').setDisplaySize(54, 54);
        this.eqName = this.add.text(142, 452, '', { font: 'bold 20px Arial', fill: '#4ade80' });
        this.eqStat = this.add.text(142, 482, '', { font: 'bold 16px Arial', fill: '#e2e8f0' });

        //  Action buttons on bottom-right
        this.huntBtn = this.add.rectangle(620, 444, 240, 42, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(620, 444, '[SPACE] SLAY FOR LOOT', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.equipBtn = this.add.rectangle(620, 496, 240, 42, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.equipBtnTxt = this.add.text(620, 496, 'EQUIP DROPPED LOOT', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.huntBtn.on('pointerdown', () => { this.autoDemo = false; this.slayAndDrop(); });
        this.enemy.on('pointerdown', () => { this.autoDemo = false; this.slayAndDrop(); });
        this.equipBtn.on('pointerdown', () => { this.autoDemo = false; this.collectLoot(); });
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            if (this.dropItem)
            {
                this.collectLoot();
            }
            else
            {
                this.slayAndDrop();
            }
        });

        this.compareText = this.add.text(400, 112, '', {
            font: 'bold 26px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.updateEquipmentHud();

        //  Spawn an initial gleaming drop right away so the loop is unmistakable immediately
        this.spawnDrop(1);
        this.autoDemo = true;
        this.time.delayedCall(1900, () => this.runAutoLoop());

        this.add.text(400, 568, 'Slay monster to drop better gear, then click the glowing loot or press SPACE to equip it', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    runAutoLoop ()
    {
        if (!this.autoDemo)
        {
            return;
        }
        if (this.dropItem)
        {
            this.collectLoot();
            this.time.delayedCall(1200, () => this.runAutoLoop());
        }
        else
        {
            this.slayAndDrop();
            this.time.delayedCall(1200, () => this.runAutoLoop());
        }
    }

    slayAndDrop ()
    {
        if (this.dropItem)
        {
            return;
        }
        this.tweens.add({ targets: this.hero, x: 470, duration: 180, yoyo: true, ease: 'Power2' });
        this.enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.sparks.explode(24, this.enemy.x, 280);

        this.time.delayedCall(160, () =>
        {
            this.enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setAlpha(0.15);
            const nextIdx = (this.equippedIdx + 1) % this.gearPool.length;
            this.spawnDrop(nextIdx);
            this.time.delayedCall(900, () =>
            {
                const foes = [ 'hobgoblin', 'ogre', 'gnoll', 'troll' ];
                this.enemy.setFrame(Phaser.Utils.Array.GetRandom(foes)).setAlpha(1);
            });
        });
    }

    spawnDrop (gearIdx)
    {
        const g = this.gearPool[gearIdx];
        const beam = this.add.rectangle(430, 276, 36, 175, g.hex, 0.22);
        const icon = this.add.image(430, 326, 'match3', g.icon).setDisplaySize(54, 54).setInteractive({ useHandCursor: true });
        const diff = g.atk - this.gearPool[this.equippedIdx].atk;
        const sign = diff >= 0 ? `+${diff}` : `${diff}`;
        const label = this.add.text(430, 272, `${g.name} (ATK ${g.atk})`, {
            font: 'bold 15px Arial',
            fill: g.color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({ targets: icon, y: 312, duration: 480, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        this.compareText.setText(`LOOT DROP!  ATK ${this.gearPool[this.equippedIdx].atk} -> ${g.atk} (${sign})`).setColor(diff >= 0 ? '#4ade80' : '#f87171');

        icon.on('pointerdown', () => { this.autoDemo = false; this.collectLoot(); });
        this.dropItem = { gearIdx, beam, icon, label };
        this.equipBtn.setFillStyle(0x16a34a);
        this.equipBtnTxt.setText(`EQUIP ${g.name.toUpperCase()}`);
    }

    collectLoot ()
    {
        if (!this.dropItem)
        {
            return;
        }
        const { gearIdx, beam, icon, label } = this.dropItem;
        const prevAtk = this.gearPool[this.equippedIdx].atk;
        const next = this.gearPool[gearIdx];

        this.dropItem = null;
        beam.destroy();
        icon.destroy();
        label.destroy();

        this.tweens.add({ targets: this.hero, x: 400, duration: 190, yoyo: true, ease: 'Power2' });
        this.sparks.explode(26, 420, 315);

        this.equippedIdx = gearIdx;
        this.updateEquipmentHud();
        this.compareText.setText(`EQUIPPED!  ATK ${prevAtk} -> ${next.atk}`).setColor(next.color);
        this.equipBtn.setFillStyle(0x334155);
        this.equipBtnTxt.setText('NO LOOT ON GROUND');
    }

    updateEquipmentHud ()
    {
        const g = this.gearPool[this.equippedIdx];
        this.eqIcon.setFrame(g.icon);
        this.eqName.setText(g.name).setColor(g.color);
        this.eqStat.setText(`ATTACK POWER: ${g.atk}`);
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
