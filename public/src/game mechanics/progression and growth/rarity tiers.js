class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 300, 800, 600, 0x090d16, 0.45);

        this.add.text(400, 26, 'Rarity Tiers', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Five colour-coded rarity tiers with weighted drop chances
        this.tiers = [
            { name: 'COMMON', chance: 50, color: 0x94a3b8, hex: '#cbd5e1', item: 'Quartz Shard', pwr: 12, icon: 'Match3_Icon_23', flare: 'white', count: 6 },
            { name: 'UNCOMMON', chance: 28, color: 0x22c55e, hex: '#4ade80', item: 'Emerald Gem', pwr: 28, icon: 'Match3_Icon_18', flare: 'green', count: 3 },
            { name: 'RARE', chance: 14, color: 0x3b82f6, hex: '#60a5fa', item: 'Sapphire Prism', pwr: 52, icon: 'Match3_Icon_19', flare: 'blue', count: 2 },
            { name: 'EPIC', chance: 6, color: 0xa855f7, hex: '#c084fc', item: 'Void Amethyst', pwr: 88, icon: 'Match3_Icon_22', flare: 'red', count: 1 },
            { name: 'LEGENDARY', chance: 2, color: 0xfacc15, hex: '#fde047', item: 'Solar Crown', pwr: 145, icon: 'Match3_Icon_24', flare: 'yellow', count: 1 }
        ];

        //  Central drop showcase pedestal + vertical light beam
        this.beam = this.add.rectangle(400, 175, 110, 250, 0xfacc15, 0.16);
        this.aura = this.add.circle(400, 185, 62, 0xfacc15, 0.2).setStrokeStyle(3, 0xfacc15);
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 550,
            speed: { min: 90, max: 210 },
            scale: { start: 0.28, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(2);
        this.dropIcon = this.add.image(400, 185, 'match3', 'Match3_Icon_24').setDisplaySize(86, 86).setDepth(5);
        this.tierBadge = this.add.text(400, 272, '', {
            font: 'bold 24px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        this.itemDetail = this.add.text(400, 304, '', {
            font: 'bold 16px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Roll drop button
        const rollBtn = this.add.rectangle(400, 354, 240, 40, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 354, '[SPACE] ROLL LOOT CHEST', {
            font: 'bold 14px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);

        rollBtn.on('pointerdown', () => { this.autoDemo = false; this.rollWeightedDrop(); });
        this.input.keyboard.on('keydown-SPACE', () => { this.autoDemo = false; this.rollWeightedDrop(); });

        //  Bottom row of all 5 colour-coded rarity cards
        this.cards = this.tiers.map((t, i) =>
        {
            const x = 96 + i * 152;
            const y = 466;
            const panel = this.add.rectangle(x, y, 138, 126, 0x0f172a, 0.94)
                .setStrokeStyle(3, t.color)
                .setInteractive({ useHandCursor: true });
            this.add.image(x, y - 16, 'match3', t.icon).setDisplaySize(46, 46);
            this.add.text(x, y + 22, t.name, { font: 'bold 13px Arial', fill: t.hex }).setOrigin(0.5);
            const sub = this.add.text(x, y + 42, '', { font: '12px Arial', fill: '#94a3b8' }).setOrigin(0.5);

            panel.on('pointerdown', () => { this.autoDemo = false; this.showTier(i, false); });
            return { panel, sub };
        });

        //  Start by showcasing LEGENDARY immediately, then cycle tiers gently in auto-demo
        this.autoDemo = true;
        this.demoIdx = 4;
        this.showTier(4, false);
        this.time.addEvent({
            delay: 1400,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.demoIdx = (this.demoIdx + 1) % this.tiers.length;
                    this.showTier(this.demoIdx, false);
                }
            }
        });

        this.add.text(400, 568, 'Press SPACE / Click ROLL to open weighted drops, or click any colour tier to inspect', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    rollWeightedDrop ()
    {
        const roll = Phaser.Math.FloatBetween(0, 100);
        let acc = 0;
        let chosen = 0;
        for (let i = 0; i < this.tiers.length; i++)
        {
            acc += this.tiers[i].chance;
            if (roll <= acc)
            {
                chosen = i;
                break;
            }
        }
        this.showTier(chosen, true);
    }

    showTier (index, increment)
    {
        const t = this.tiers[index];
        if (increment)
        {
            t.count++;
        }

        this.beam.setFillStyle(t.color, 0.14 + index * 0.04);
        this.aura.setFillStyle(t.color, 0.18 + index * 0.03).setStrokeStyle(3, t.color);
        this.dropIcon.setFrame(t.icon).setDisplaySize(86, 86);
        this.tierBadge.setText(t.name).setColor(t.hex);
        this.itemDetail.setText(`${t.item}   •   POWER +${t.pwr}   (${t.chance}% Drop Rate)`);

        this.tweens.killTweensOf(this.dropIcon);
        this.dropIcon.setScale(0.22);
        this.tweens.add({ targets: this.dropIcon, displayWidth: 86, displayHeight: 86, duration: 240, ease: 'Back.easeOut' });

        this.sparks.updateConfig({ frame: [ t.flare, 'white' ] });
        this.sparks.explode(10 + index * 8, 400, 185);

        this.cards.forEach((c, i) =>
        {
            const tier = this.tiers[i];
            c.panel.setFillStyle(i === index ? tier.color : 0x0f172a, i === index ? 0.25 : 0.94);
            c.panel.setStrokeStyle(i === index ? 4 : 2, tier.color);
            c.sub.setText(`${tier.chance}%  |  x${tier.count}`);
        });
    }

    update (time)
    {
        this.aura.setScale(1 + Math.sin(time * 0.006) * 0.07);
        this.dropIcon.y = 185 + Math.sin(time * 0.005) * 6;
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
