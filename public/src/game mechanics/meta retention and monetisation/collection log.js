class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Collection Log', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  12-creature Bestiary catalogue
        this.entries = [
            { id: 1, name: 'Slime', frame: 'slime', habitat: 'Meadow', rarity: 'Common', found: true },
            { id: 2, name: 'Goblin', frame: 'goblin', habitat: 'Forest', rarity: 'Common', found: true },
            { id: 3, name: 'Ghost', frame: 'ghost', habitat: 'Crypt', rarity: 'Uncommon', found: true },
            { id: 4, name: 'Imp', frame: 'imp', habitat: 'Cavern', rarity: 'Uncommon', found: true },
            { id: 5, name: 'Spider', frame: 'giantspider', habitat: 'Caves', rarity: 'Uncommon', found: true },
            { id: 6, name: 'Zombie', frame: 'zombie', habitat: 'Ruins', rarity: 'Common', found: true },
            { id: 7, name: 'Skeleton', frame: 'skeletalwarrior', habitat: 'Dungeon', rarity: 'Rare', found: false },
            { id: 8, name: 'Frogman', frame: 'frogman', habitat: 'Swamp', rarity: 'Rare', found: false },
            { id: 9, name: 'Troll', frame: 'troll', habitat: 'Hills', rarity: 'Rare', found: false },
            { id: 10, name: 'Ogre', frame: 'ogre', habitat: 'Peaks', rarity: 'Epic', found: false },
            { id: 11, name: 'Ice Golem', frame: 'icegolem', habitat: 'Glacier', rarity: 'Epic', found: false },
            { id: 12, name: 'Magma Golem', frame: 'magmagolem', habitat: 'Volcano', rarity: 'Legend', found: false }
        ];

        //  Completion progress bar at top
        this.progressLabel = this.add.text(56, 72, '', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0, 0.5);

        this.add.image(266, 72, 'darkui', 'track-empty').setOrigin(0, 0.5).setDisplaySize(480, 16);
        this.progressBar = this.add.image(266, 72, 'darkui', 'track-aqua').setOrigin(0, 0.5).setDisplaySize(480, 16);

        //  4x3 Specimen Grid on the left
        this.cards = this.entries.map((entry, i) =>
        {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const cx = 104 + col * 112;
            const cy = 160 + row * 124;

            const bg = this.add.rectangle(cx, cy, 102, 114, 0x1e293b, 0.94)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });

            const num = this.add.text(cx - 42, cy - 46, `#${String(entry.id).padStart(2, '0')}`, {
                font: 'bold 11px Arial',
                fill: '#64748b'
            }).setOrigin(0, 0.5);

            const sprite = this.add.image(cx, cy - 6, 'monsters', entry.frame);
            const maxDim = Math.max(sprite.width, sprite.height);
            sprite.setScale(Math.min(62 / maxDim, 1));

            const qMark = this.add.text(cx, cy - 6, '?', {
                font: 'bold 28px Arial',
                fill: '#e2e8f0',
                stroke: '#0f172a',
                strokeThickness: 4
            }).setOrigin(0.5);

            const label = this.add.text(cx, cy + 40, '', {
                font: 'bold 12px Arial',
                fill: '#f1f5f9'
            }).setOrigin(0.5);

            bg.on('pointerdown', () =>
            {
                if (!entry.found)
                {
                    this.discoverEntry(i);
                }
                else
                {
                    this.selectEntry(i);
                }
            });

            return { entry, bg, num, sprite, qMark, label, cx, cy };
        });

        //  Right-hand Field Guide Inspector Panel
        this.add.rectangle(638, 284, 240, 362, 0x0f172a, 0.94).setStrokeStyle(2, 0x38bdf8);
        this.detailTitle = this.add.text(638, 132, '', { font: 'bold 18px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.detailSprite = this.add.image(638, 232, 'monsters', 'slime');
        this.detailHabitat = this.add.text(638, 336, '', { font: '14px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        this.detailRarity = this.add.text(638, 362, '', { font: 'bold 14px Arial', fill: '#38bdf8' }).setOrigin(0.5);

        const exploreBtn = this.add.rectangle(638, 418, 200, 44, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.add.text(638, 418, 'EXPLORE (+1 FIND)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        exploreBtn.on('pointerdown', () => this.discoverNext());

        const resetBtn = this.add.rectangle(272, 502, 164, 38, 0x334155)
            .setStrokeStyle(1.5, 0x64748b)
            .setInteractive({ useHandCursor: true });
        this.add.text(272, 502, 'RESET LOG', { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () => this.resetLog());

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 500,
            speed: { min: 60, max: 180 },
            scale: { start: 0.44, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.selectedIndex = 0;

        this.add.text(400, 566, 'Click any ? silhouette (or EXPLORE) to discover new creatures  |  Click found entries to inspect', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.refreshAll();
        this.selectEntry(0);

        //  Auto-discover #07 Skeleton so thumbnail captures a fresh registration + mixed silhouettes
        this.time.delayedCall(450, () => this.discoverEntry(6));
    }

    discoverEntry (idx)
    {
        const card = this.cards[idx];
        if (!card || card.entry.found)
        {
            return;
        }
        card.entry.found = true;
        this.sparks.explode(20, card.cx, card.cy);

        const pop = this.add.text(card.cx, card.cy - 32, 'NEW!', {
            font: 'bold 16px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: card.cy - 68, alpha: 0, duration: 850, onComplete: () => pop.destroy() });

        this.refreshAll();
        this.selectEntry(idx);
    }

    discoverNext ()
    {
        const nextIdx = this.entries.findIndex((e) => !e.found);
        if (nextIdx >= 0)
        {
            this.discoverEntry(nextIdx);
        }
    }

    resetLog ()
    {
        this.entries.forEach((e, i) =>
        {
            e.found = i < 2;
        });
        this.refreshAll();
        this.selectEntry(0);
    }

    selectEntry (idx)
    {
        this.selectedIndex = idx;
        const entry = this.entries[idx];

        this.detailSprite.setTexture('monsters', entry.frame);
        const maxDim = Math.max(this.detailSprite.width, this.detailSprite.height);
        this.detailSprite.setScale(Math.min(130 / maxDim, 1));

        if (entry.found)
        {
            this.detailSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
            this.detailTitle.setText(`#${String(entry.id).padStart(2, '0')}  ${entry.name}`);
            this.detailHabitat.setText(`Habitat: ${entry.habitat}`);
            this.detailRarity.setText(`Rarity: ${entry.rarity}`);
        }
        else
        {
            this.detailSprite.setTint(0x020617).setTintMode(Phaser.TintModes.FILL);
            this.detailTitle.setText(`#${String(entry.id).padStart(2, '0')}  ???`);
            this.detailHabitat.setText('Habitat: Undiscovered');
            this.detailRarity.setText('Click card to register!');
        }

        this.refreshBorders();
    }

    refreshBorders ()
    {
        this.cards.forEach((c, i) =>
        {
            const selected = i === this.selectedIndex;
            if (selected)
            {
                c.bg.setStrokeStyle(3, 0xfacc15);
            }
            else if (c.entry.found)
            {
                c.bg.setStrokeStyle(2, 0x38bdf8);
            }
            else
            {
                c.bg.setStrokeStyle(1.5, 0x334155);
            }
        });
    }

    refreshAll ()
    {
        let foundCount = 0;
        this.cards.forEach((c) =>
        {
            if (c.entry.found)
            {
                foundCount++;
                c.bg.setFillStyle(0x1e293b, 0.96);
                c.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
                c.qMark.setVisible(false);
                c.label.setText(c.entry.name).setColor('#f8fafc');
            }
            else
            {
                c.bg.setFillStyle(0x0f172a, 0.88);
                c.sprite.setTint(0x334155).setTintMode(Phaser.TintModes.FILL);
                c.qMark.setVisible(true);
                c.label.setText('???').setColor('#64748b');
            }
        });

        const pct = Math.round((foundCount / this.entries.length) * 100);
        this.progressLabel.setText(`FOUND: ${foundCount} / ${this.entries.length}  (${pct}%)`);
        this.progressBar.setCrop(0, 0, Math.max(4, Math.floor(592 * (foundCount / this.entries.length))), 18);
        this.refreshBorders();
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
