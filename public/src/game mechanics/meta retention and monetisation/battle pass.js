class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Battle Pass', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.xp = 240;
        this.xpPerTier = 100;
        this.maxTiers = 6;
        this.premium = false;

        //  Season Header Strip
        this.add.rectangle(400, 82, 720, 48, 0x0f172a, 0.9).setStrokeStyle(2, 0x6366f1);
        this.tierText = this.add.text(64, 82, 'SEASON 4  •  TIER 2 / 6', {
            font: 'bold 17px Arial',
            fill: '#38bdf8'
        }).setOrigin(0, 0.5);
        this.statusText = this.add.text(736, 82, 'FREE TRACK ONLY', {
            font: 'bold 15px Arial',
            fill: '#94a3b8'
        }).setOrigin(1, 0.5);

        //  Track row labels on left
        this.add.rectangle(76, 198, 72, 108, 0x1e293b, 0.94).setStrokeStyle(2, 0x38bdf8);
        this.add.text(76, 198, 'FREE\nTIER', { font: 'bold 14px Arial', fill: '#7dd3fc', align: 'center' }).setOrigin(0.5);

        this.add.rectangle(76, 332, 72, 108, 0x422006, 0.94).setStrokeStyle(2, 0xfacc15);
        this.add.text(76, 332, 'PAID\nPASS', { font: 'bold 14px Arial', fill: '#fde047', align: 'center' }).setOrigin(0.5);

        const freeCatalog = [
            { label: '50 G', atlas: 'match3', frame: 'Match3_Icon_28', claimed: true },
            { label: 'Emerald', atlas: 'match3', frame: 'Match3_Icon_18', claimed: true },
            { label: 'Heart', atlas: 'match3', frame: 'Match3_Icon_32', claimed: false },
            { label: '150 G', atlas: 'match3', frame: 'Match3_Icon_28', claimed: false },
            { label: 'Orb', atlas: 'match3', frame: 'Match3_Icon_23', claimed: false },
            { label: 'Diamond', atlas: 'match3', frame: 'Match3_Icon_19', claimed: false }
        ];

        const paidCatalog = [
            { label: 'Warrior', atlas: 'monsters', frame: 'hero-warrior', claimed: false },
            { label: 'Gem Bar', atlas: 'match3', frame: 'Match3_Icon_20', claimed: false },
            { label: 'Mage Skin', atlas: 'monsters', frame: 'hero-mage', claimed: false },
            { label: 'Jackpot', atlas: 'match3', frame: 'Match3_Icon_27', claimed: false },
            { label: 'Ranger', atlas: 'monsters', frame: 'hero-ranger', claimed: false },
            { label: 'Magma Pet', atlas: 'monsters', frame: 'magmagolem', claimed: false }
        ];

        this.freeCards = this.buildRow(freeCatalog, 198, false);
        this.paidCards = this.buildRow(paidCatalog, 332, true);

        //  Tier milestone numbers & seasonal XP bar
        for (let i = 0; i < this.maxTiers; i++)
        {
            const tx = 178 + i * 104;
            this.add.text(tx, 128, `LV ${i + 1}`, { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);
        }

        this.add.image(126, 418, 'darkui', 'track-empty').setOrigin(0, 0.5).setDisplaySize(624, 18);
        this.xpBar = this.add.image(126, 418, 'darkui', 'track-rainbow').setOrigin(0, 0.5).setDisplaySize(624, 18);
        this.xpLabel = this.add.text(438, 444, '', { font: 'bold 13px Arial', fill: '#cbd5e1' }).setOrigin(0.5);

        //  Interactive Buttons
        this.xpBtn = this.add.rectangle(256, 498, 232, 48, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(256, 498, '+ EARN MATCH XP (+80)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.xpBtn.on('pointerdown', () => this.earnXP(80));

        this.buyBtn = this.add.rectangle(546, 498, 252, 48, 0xd97706)
            .setStrokeStyle(2, 0xfde047)
            .setInteractive({ useHandCursor: true });
        this.buyLabel = this.add.text(546, 498, 'UNLOCK PAID PASS (950 G)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.buyBtn.on('pointerdown', () => this.unlockPremium());

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            lifespan: 520,
            speed: { min: 60, max: 190 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 566, 'Click + EARN MATCH XP to advance tiers  |  Click UNLOCK PAID PASS to open the golden premium track', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.refreshTrack();

        //  Auto-demonstrate crossing into Tier 3 so screenshot shows active progression + locked paid track
        this.time.delayedCall(420, () => this.earnXP(90));
    }

    buildRow (items, y, isPaid)
    {
        return items.map((item, i) =>
        {
            const cx = 178 + i * 104;
            const bg = this.add.rectangle(cx, y, 92, 108, 0x1e293b, 0.92)
                .setStrokeStyle(2, isPaid ? 0xca8a04 : 0x475569)
                .setInteractive({ useHandCursor: true });

            const icon = this.add.image(cx, y - 14, item.atlas, item.frame);
            const maxDim = Math.max(icon.width, icon.height);
            icon.setScale(Math.min(48 / maxDim, 1));

            const nameText = this.add.text(cx, y + 22, item.label, {
                font: 'bold 12px Arial',
                fill: '#f1f5f9'
            }).setOrigin(0.5);

            const tag = this.add.text(cx, y + 40, '', {
                font: 'bold 11px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);

            const lock = isPaid ? this.add.text(cx + 30, y - 36, '🔒', { font: '16px Arial' }).setOrigin(0.5) : null;

            const card = { ...item, bg, icon, nameText, tag, lock, cx, cy: y, tier: i + 1, isPaid };
            bg.on('pointerdown', () => this.claimCard(card));
            return card;
        });
    }

    earnXP (amount)
    {
        const oldTier = Math.floor(this.xp / this.xpPerTier);
        this.xp = Math.min(this.maxTiers * this.xpPerTier, this.xp + amount);
        const newTier = Math.floor(this.xp / this.xpPerTier);

        if (newTier > oldTier)
        {
            const tx = 178 + (newTier - 1) * 104;
            this.sparks.explode(22, tx, 198);
            const pop = this.add.text(tx, 148, `TIER ${newTier} UNLOCKED!`, {
                font: 'bold 15px Arial',
                fill: '#fde047',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.tweens.add({ targets: pop, y: 118, alpha: 0, duration: 900, onComplete: () => pop.destroy() });
        }

        this.refreshTrack();
    }

    unlockPremium ()
    {
        if (this.premium)
        {
            return;
        }
        this.premium = true;
        this.buyBtn.setFillStyle(0x15803d).setStrokeStyle(2, 0x86efac);
        this.buyLabel.setText('PREMIUM PASS ACTIVE ✓');
        this.statusText.setText('PREMIUM PASS ACTIVE ★').setColor('#fde047');

        const currentTier = Math.floor(this.xp / this.xpPerTier);
        this.paidCards.forEach((c) =>
        {
            if (c.lock)
            {
                c.lock.setVisible(false);
            }
            if (c.tier <= currentTier)
            {
                this.sparks.explode(14, c.cx, c.cy);
            }
        });

        this.refreshTrack();
    }

    claimCard (card)
    {
        const currentTier = Math.floor(this.xp / this.xpPerTier);
        if (card.claimed || card.tier > currentTier)
        {
            return;
        }
        if (card.isPaid && !this.premium)
        {
            this.cameras.main.shake(110, 0.004);
            return;
        }

        card.claimed = true;
        this.sparks.explode(18, card.cx, card.cy);
        this.refreshTrack();
    }

    refreshTrack ()
    {
        const currentTier = Math.floor(this.xp / this.xpPerTier);
        const totalMax = this.maxTiers * this.xpPerTier;

        this.tierText.setText(`SEASON 4  •  TIER ${currentTier} / ${this.maxTiers}`);
        this.xpLabel.setText(`SEASON XP: ${this.xp} / ${totalMax}`);
        this.xpBar.setCrop(0, 0, Math.max(4, Math.floor(592 * (this.xp / totalMax))), 18);

        const updateCard = (c) =>
        {
            const reached = c.tier <= currentTier;
            const lockedByPaywall = c.isPaid && !this.premium;

            if (c.claimed)
            {
                c.bg.setFillStyle(0x14532d, 0.92).setStrokeStyle(2, 0x4ade80);
                c.tag.setText('CLAIMED ✓').setColor('#86efac');
                c.icon.setAlpha(0.75);
            }
            else if (reached && !lockedByPaywall)
            {
                c.bg.setFillStyle(c.isPaid ? 0x713f12 : 0x1e3a8a, 0.96).setStrokeStyle(3, c.isPaid ? 0xfacc15 : 0x38bdf8);
                c.tag.setText('CLAIM!').setColor('#fde047');
                c.icon.setAlpha(1);
            }
            else if (reached && lockedByPaywall)
            {
                c.bg.setFillStyle(0x292018, 0.92).setStrokeStyle(2, 0xf59e0b);
                c.tag.setText('PAID ONLY').setColor('#fbbf24');
                c.icon.setAlpha(0.65);
            }
            else
            {
                c.bg.setFillStyle(0x0f172a, 0.85).setStrokeStyle(1.5, c.isPaid ? 0x78350f : 0x334155);
                c.tag.setText(`LV ${c.tier}`).setColor('#64748b');
                c.icon.setAlpha(0.4);
            }
        };

        this.freeCards.forEach(updateCard);
        this.paidCards.forEach(updateCard);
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
