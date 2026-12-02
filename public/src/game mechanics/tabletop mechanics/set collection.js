class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/casinotable.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Set Collection', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Target set panel (top) & Market pool (bottom)
        const g = this.add.graphics();
        g.fillStyle(0x0b1d15, 0.86);
        g.fillRoundedRect(54, 58, 692, 232, 14);
        g.lineStyle(2, 0xd4af37, 0.9);
        g.strokeRoundedRect(54, 58, 692, 232, 14);

        g.fillStyle(0x0f172a, 0.86);
        g.fillRoundedRect(54, 310, 692, 224, 14);
        g.lineStyle(2, 0x38bdf8, 0.75);
        g.strokeRoundedRect(54, 310, 692, 224, 14);

        this.add.text(78, 72, 'COLLECT ALL 4 GEM COLORS FOR +10 SET BONUS', {
            font: 'bold 14px Arial',
            fill: '#fde68a'
        });

        this.score = 10;
        this.setsDone = 1;
        this.autoDemo = true;
        this.scoreText = this.add.text(722, 72, '', { font: 'bold 16px Arial', fill: '#4ade80' }).setOrigin(1, 0);

        this.gemTypes = [
            { id: 'ruby', name: 'RUBY', frame: 'Match3_Icon_17', color: 0xef4444 },
            { id: 'sapphire', name: 'SAPPHIRE', frame: 'Match3_Icon_23', color: 0x38bdf8 },
            { id: 'emerald', name: 'EMERALD', frame: 'Match3_Icon_18', color: 0x22c55e },
            { id: 'amber', name: 'AMBER', frame: 'Match3_Icon_21', color: 0xfacc15 }
        ];

        this.collected = { ruby: true, sapphire: true, emerald: true, amber: false };
        this.slotNodes = {};

        this.gemTypes.forEach((gem, i) =>
        {
            const x = 166 + i * 156;
            const y = 176;
            const frame = this.add.rectangle(x, y, 126, 144, 0x111827, 0.92).setStrokeStyle(3, gem.color, 0.85);
            const icon = this.add.image(x, y - 14, 'match3', gem.frame).setDisplaySize(70, 70);
            const lbl = this.add.text(x, y + 46, gem.name, { font: 'bold 13px Arial', fill: '#f8fafc' }).setOrigin(0.5);
            this.slotNodes[gem.id] = { frame, icon, lbl, x, y, color: gem.color };
        });

        this.bonusBanner = this.add.text(400, 268, '', {
            font: 'bold 18px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(78, 324, 'GEM MARKET  (Click a needed gem to complete the set)', {
            font: 'bold 14px Arial',
            fill: '#cbd5e1'
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            lifespan: 480,
            speed: { min: 70, max: 190 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.marketNodes = [];
        this.buildMarket();
        this.refreshSlots();

        this.add.text(400, 570, 'Click gems in the market to complete all 4 colors for a +10 Set Bonus (duplicates give only +1 pt)', {
            font: '14px Arial',
            fill: '#e2e8f0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Auto-complete the 4th gem right away so the +10 Set Bonus pops immediately
        this.pickMarketGem(0);

        this.time.addEvent({
            delay: 1500,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                const idx = this.marketNodes.findIndex((m) => !this.collected[m.gem.id]);
                if (idx >= 0)
                {
                    this.pickMarketGem(idx);
                }
            }
        });
    }

    buildMarket ()
    {
        const initial = [ 3, 0, 1, 2, 3, 0 ];
        for (let i = 0; i < 6; i++)
        {
            const gem = this.gemTypes[initial[i]];
            const x = 122 + i * 111;
            const y = 432;
            const card = this.add.rectangle(x, y, 92, 134, 0x1e293b)
                .setStrokeStyle(2, gem.color)
                .setInteractive({ useHandCursor: true });
            const icon = this.add.image(x, y - 14, 'match3', gem.frame).setDisplaySize(54, 54);
            const txt = this.add.text(x, y + 42, gem.name, { font: 'bold 11px Arial', fill: '#e2e8f0' }).setOrigin(0.5);

            const node = { card, icon, txt, gem, x, y };
            card.on('pointerover', () => card.setScale(1.06));
            card.on('pointerout', () => card.setScale(1));
            card.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.pickMarketGem(i);
            });
            this.marketNodes.push(node);
        }
    }

    pickMarketGem (index)
    {
        const node = this.marketNodes[index];
        const gem = node.gem;
        const slot = this.slotNodes[gem.id];

        if (this.collected[gem.id])
        {
            this.score += 1;
            this.bonusBanner.setText(`Duplicate ${gem.name}: +1 pt (need missing colors for +10!)`).setFill('#fbbf24');
        }
        else
        {
            this.collected[gem.id] = true;
            const flyer = this.add.image(node.x, node.y - 14, 'match3', gem.frame).setDisplaySize(54, 54).setDepth(10);
            this.tweens.add({
                targets: flyer,
                x: slot.x,
                y: slot.y - 14,
                duration: 280,
                ease: 'Cubic.easeOut',
                onComplete: () => flyer.destroy()
            });

            const allFour = this.gemTypes.every((t) => this.collected[t.id]);
            if (allFour)
            {
                this.score += 10;
                this.setsDone++;
                this.bonusBanner.setText('★ COMPLETE 4-COLOR SET!  +10 BONUS! ★').setFill('#4ade80');
                this.tweens.add({ targets: this.bonusBanner, scale: { from: 1.35, to: 1 }, duration: 280, ease: 'Back.easeOut' });
                this.sparks.explode(26, 400, 186);

                this.time.delayedCall(1200, () =>
                {
                    this.gemTypes.forEach((t) => { this.collected[t.id] = false; });
                    this.bonusBanner.setText('Start collecting the next 4-color set!').setFill('#94a3b8');
                    this.refreshSlots();
                });
            }
            else
            {
                const count = this.gemTypes.filter((t) => this.collected[t.id]).length;
                this.bonusBanner.setText(`Added ${gem.name} (${count}/4 collected)`).setFill('#38bdf8');
            }
        }

        //  Restock picked market slot
        const nextGem = Phaser.Utils.Array.GetRandom(this.gemTypes);
        node.gem = nextGem;
        node.icon.setFrame(nextGem.frame).setDisplaySize(54, 54);
        node.txt.setText(nextGem.name);
        node.card.setStrokeStyle(2, nextGem.color);

        this.refreshSlots();
    }

    refreshSlots ()
    {
        this.scoreText.setText(`SCORE: ${this.score}  |  SETS: ${this.setsDone}`);
        this.gemTypes.forEach((gem) =>
        {
            const has = this.collected[gem.id];
            const slot = this.slotNodes[gem.id];
            slot.icon.setAlpha(has ? 1 : 0.16);
            slot.frame.setFillStyle(has ? gem.color : 0x111827, has ? 0.25 : 0.9);
            slot.lbl.setText(has ? `${gem.name} ✓` : `NEED ${gem.name}`).setFill(has ? '#ffffff' : '#64748b');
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
