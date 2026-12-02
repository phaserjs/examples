class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Cavern stone floor
        this.add.rectangle(400, 514, 800, 172, 0x111827, 0.94);
        this.add.rectangle(400, 430, 800, 10, 0x475569);

        this.add.text(400, 26, 'Loot Tables', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Weighted loot table definition (weights sum to 100)
        this.lootTable = [
            {
                tier: 'COMMON',
                weight: 60,
                color: 0x94a3b8,
                hex: '#cbd5e1',
                flare: 'white',
                items: [
                    { name: 'Iron Apple', frame: 'Match3_Icon_10' },
                    { name: 'Herb Jar', frame: 'Match3_Icon_07' }
                ],
                count: 6
            },
            {
                tier: 'RARE',
                weight: 30,
                color: 0x38bdf8,
                hex: '#38bdf8',
                flare: 'blue',
                items: [
                    { name: 'Frost Diamond', frame: 'Match3_Icon_19' },
                    { name: 'Emerald Shard', frame: 'Match3_Icon_18' }
                ],
                count: 3
            },
            {
                tier: 'EPIC',
                weight: 10,
                color: 0xfacc15,
                hex: '#facc15',
                flare: 'yellow',
                items: [
                    { name: 'Astral Orb', frame: 'Match3_Icon_23' },
                    { name: 'Solar Gem', frame: 'Match3_Icon_24' }
                ],
                count: 1
            }
        ];

        this.totalDrops = 10;
        this.monsterFrames = [ 'ogre', 'hobgoblin', 'skeletalwarrior', 'troll', 'gnoll' ];
        this.monsterIndex = 0;
        this.autoDemo = true;

        //  Left combat arena: clickable monster + loot beam spot
        this.monsterName = this.add.text(168, 212, 'CAVERN OGRE', {
            font: 'bold 16px Arial',
            fill: '#fca5a5',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.monster = this.add.sprite(168, 424, 'monsters', 'ogre')
            .setOrigin(0.5, 1)
            .setScale(0.76)
            .setInteractive({ useHandCursor: true });

        this.tweens.add({
            targets: this.monster,
            scaleY: 0.8,
            duration: 650,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.beamGfx = this.add.graphics();
        this.lootSprite = this.add.image(344, 396, 'match3', 'Match3_Icon_23').setDisplaySize(54, 54);
        this.lootTierText = this.add.text(344, 280, '', {
            font: 'bold 18px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.lootNameText = this.add.text(344, 304, '', {
            font: 'bold 14px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Right panel: weighted loot table breakdown
        const panel = this.add.graphics();
        panel.fillStyle(0x0f172a, 0.92);
        panel.fillRoundedRect(450, 72, 322, 344, 12);
        panel.lineStyle(2, 0xf59e0b, 0.85);
        panel.strokeRoundedRect(450, 72, 322, 344, 12);

        this.add.text(611, 98, 'WEIGHTED LOOT TABLE', {
            font: 'bold 17px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.tierRows = this.lootTable.map((entry, idx) =>
        {
            const y = 160 + idx * 82;
            this.add.rectangle(611, y, 294, 68, 0x1e293b, 0.9).setStrokeStyle(1.5, entry.color);
            this.add.image(494, y, 'match3', entry.items[0].frame).setDisplaySize(40, 40);

            this.add.text(526, y - 15, `${entry.tier}  (${entry.weight}%)`, {
                font: 'bold 15px Arial',
                fill: entry.hex
            }).setOrigin(0, 0.5);

            const statText = this.add.text(746, y - 15, '0 drops', {
                font: 'bold 13px Arial',
                fill: '#e2e8f0'
            }).setOrigin(1, 0.5);

            this.add.rectangle(636, y + 14, 220, 12, 0x0f172a).setOrigin(0.5);
            const bar = this.add.rectangle(526, y + 14, 100, 12, entry.color).setOrigin(0, 0.5);

            return { entry, statText, bar };
        });

        this.totalText = this.add.text(611, 392, 'Total Rolls: 10  |  60% · 30% · 10%', {
            font: '13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            lifespan: 520,
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive controls
        this.makeButton(196, 488, 224, 42, 'SLAY MONSTER (SPACE)', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.slayMonster();
        });

        this.makeButton(414, 488, 152, 42, 'ROLL x20', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.simulateDrops(20);
        });

        this.makeButton(588, 488, 140, 42, 'RESET STATS', 0x475569, () =>
        {
            this.autoDemo = false;
            for (const entry of this.lootTable)
            {
                entry.count = 0;
            }
            this.totalDrops = 0;
            this.refreshTable();
        });

        this.monster.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.slayMonster();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.slayMonster();
        });

        this.add.text(400, 566, 'Click Monster or press SPACE to slay and roll weighted drops (60% Common · 30% Rare · 10% Epic)', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Show an initial Epic beam drop immediately so the scene pops at 700ms
        this.showLootDrop(this.lootTable[2], this.lootTable[2].items[0], false);
        this.refreshTable();

        this.time.addEvent({
            delay: 2400,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.slayMonster();
                }
            }
        });
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', onClick);
        return btn;
    }

    rollWeightedTier ()
    {
        let roll = Phaser.Math.RND.frac() * 100;
        for (const entry of this.lootTable)
        {
            roll -= entry.weight;
            if (roll <= 0)
            {
                return entry;
            }
        }
        return this.lootTable[0];
    }

    slayMonster ()
    {
        //  Hit flash using Phaser 4 TintModes.FILL
        this.monster.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.sparks.setConfig({ frame: 'red' });
        this.sparks.explode(14, this.monster.x, this.monster.y - 60);

        const tier = this.rollWeightedTier();
        const item = Phaser.Math.RND.pick(tier.items);
        tier.count++;
        this.totalDrops++;

        this.showLootDrop(tier, item, true);
        this.refreshTable();

        this.time.delayedCall(220, () =>
        {
            this.monster.clearTint();
            this.monsterIndex = (this.monsterIndex + 1) % this.monsterFrames.length;
            const nextKey = this.monsterFrames[this.monsterIndex];
            this.monster.setFrame(nextKey);
            this.monsterName.setText(nextKey.toUpperCase());
            this.tweens.add({ targets: this.monster, alpha: { from: 0.2, to: 1 }, duration: 240 });
        });
    }

    showLootDrop (tier, item, animateArc)
    {
        this.lootSprite.setFrame(item.frame).setDisplaySize(54, 54);
        this.lootTierText.setText(`${tier.tier} DROP!`).setFill(tier.hex);
        this.lootNameText.setText(item.name);

        //  Draw Diablo-style vertical rarity beam
        this.beamGfx.clear();
        this.beamGfx.fillStyle(tier.color, 0.16);
        this.beamGfx.fillRect(318, 120, 52, 298);
        this.beamGfx.fillStyle(tier.color, 0.34);
        this.beamGfx.fillRect(334, 150, 20, 268);
        this.beamGfx.fillStyle(tier.color, 0.45);
        this.beamGfx.fillEllipse(344, 418, 66, 14);

        if (animateArc)
        {
            this.lootSprite.setPosition(190, 355);
            this.tweens.add({
                targets: this.lootSprite,
                x: 344,
                duration: 380,
                ease: 'Quad.easeOut'
            });
            this.tweens.add({
                targets: this.lootSprite,
                y: 290,
                duration: 190,
                ease: 'Quad.easeOut',
                yoyo: true,
                onComplete: () =>
                {
                    this.lootSprite.setY(396);
                    this.sparks.setConfig({ frame: tier.flare });
                    this.sparks.explode(16, 344, 390);
                }
            });
        }
        else
        {
            this.lootSprite.setPosition(344, 396);
        }
    }

    simulateDrops (count)
    {
        let best = this.lootTable[0];
        for (let i = 0; i < count; i++)
        {
            const tier = this.rollWeightedTier();
            tier.count++;
            this.totalDrops++;
            if (tier.weight < best.weight)
            {
                best = tier;
            }
        }
        this.showLootDrop(best, Phaser.Math.RND.pick(best.items), true);
        this.refreshTable();
    }

    refreshTable ()
    {
        for (const row of this.tierRows)
        {
            const pct = this.totalDrops > 0 ? Math.round((row.entry.count / this.totalDrops) * 100) : 0;
            row.statText.setText(`${row.entry.count} (${pct}%)`);
            row.bar.width = Math.max(4, Math.round((pct / 100) * 220));
        }
        this.totalText.setText(`Total Rolls: ${this.totalDrops}  |  60% · 30% · 10%`);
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
