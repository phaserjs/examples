class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Gacha / Loot Boxes', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top wallet & drop-rate disclosure bar
        this.add.rectangle(152, 74, 212, 40, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.image(76, 74, 'match3', 'Match3_Icon_19').setDisplaySize(28, 28);
        this.gems = 900;
        this.gemsText = this.add.text(100, 74, 'GEMS: 900', {
            font: 'bold 17px Arial',
            fill: '#38bdf8'
        }).setOrigin(0, 0.5);

        this.add.rectangle(578, 74, 356, 40, 0x0f172a, 0.92).setStrokeStyle(2, 0x6366f1);
        this.add.text(578, 74, 'RATES:  ★ 70%   ·   ★★ 25%   ·   ★★★ 5%', {
            font: 'bold 14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Center stage: Mystery Crate (left) -> Explosive Reward Reveal (right)
        const stage = this.add.graphics();
        stage.fillStyle(0x0f172a, 0.86);
        stage.fillRoundedRect(46, 110, 708, 250, 14);
        stage.lineStyle(2, 0x8b5cf6, 0.8);
        stage.strokeRoundedRect(46, 110, 708, 250, 14);

        this.add.text(204, 134, 'MYSTERY LOOT BOX', { font: 'bold 15px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.crate = this.add.image(204, 236, 'crate')
            .setScale(1.75)
            .setInteractive({ useHandCursor: true });

        this.crateQ = this.add.text(204, 236, '?', {
            font: 'bold 48px Arial',
            fill: '#fef08a',
            stroke: '#451a03',
            strokeThickness: 6
        }).setOrigin(0.5);

        this.add.text(204, 330, 'Cost: 100 Gems  (Click to open)', {
            font: '13px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Reward reveal aura + sprite on right half of stage (particles behind sprite!)
        this.auraGfx = this.add.graphics().setDepth(2);
        this.sparks = this.add.particles(0, 0, 'flares', {
            lifespan: 480,
            speed: { min: 110, max: 210 },
            scale: { start: 0.3, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(3);

        this.revealSprite = this.add.image(536, 234, 'monsters', 'hero-mage').setScale(0.76).setDepth(5);
        this.revealRarity = this.add.text(536, 136, '★★★ LEGENDARY!', {
            font: 'bold 18px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(6);

        this.revealName = this.add.text(536, 332, 'HERO MAGE', {
            font: 'bold 18px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(6);

        //  Recent pull collection shelf
        this.add.text(56, 382, 'RECENT COLLECTION:', { font: 'bold 13px Arial', fill: '#94a3b8' });
        this.shelfSlots = [];
        for (let i = 0; i < 6; i++)
        {
            const sx = 104 + i * 118;
            const sy = 438;
            const card = this.add.rectangle(sx, sy, 102, 74, 0x1e293b, 0.92).setStrokeStyle(2, 0x475569);
            const icon = this.add.image(sx, sy - 6, 'monsters', 'slime').setDisplaySize(46, 46).setVisible(false);
            const stars = this.add.text(sx, sy + 24, '', { font: 'bold 12px Arial', fill: '#fde047' }).setOrigin(0.5);
            this.shelfSlots.push({ card, icon, stars });
        }

        this.pool = [
            { tier: '★ COMMON', stars: '★', weight: 70, color: 0x94a3b8, hex: '#cbd5e1', flare: 'white', frames: [ 'slime', 'goblin', 'imp', 'wererat' ] },
            { tier: '★★ RARE', stars: '★★', weight: 25, color: 0x38bdf8, hex: '#38bdf8', flare: 'blue', frames: [ 'assassin', 'scout', 'swashbuckler' ] },
            { tier: '★★★ LEGENDARY!', stars: '★★★', weight: 5, color: 0xfacc15, hex: '#facc15', flare: 'yellow', frames: [ 'hero-mage', 'hero-warrior', 'magmagolem' ] }
        ];

        this.recent = [];
        this.opening = false;
        this.autoDemo = true;

        //  Interactive buttons
        this.makeButton(182, 514, 224, 42, 'OPEN BOX — 100 GEMS', 0xd97706, () =>
        {
            this.autoDemo = false;
            this.openBox();
        });

        this.makeButton(424, 514, 214, 42, 'OPEN x5 — 450 GEMS', 0x7c3aed, () =>
        {
            this.autoDemo = false;
            this.openMulti(5, 450);
        });

        this.makeButton(642, 514, 168, 42, '+500 FREE GEMS', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.gems += 500;
            this.gemsText.setText(`GEMS: ${this.gems}`);
        });

        this.crate.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.openBox();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.openBox();
        });

        this.add.text(400, 568, 'Click Mystery Crate or press SPACE to spend Gems for randomized drops  |  Weighted odds: 70% / 25% / 5%', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Pre-fill 3 pulls + display a crisp Legendary reveal immediately so the hero stands out cleanly!
        this.pushShelf(this.pool[0], 'slime');
        this.pushShelf(this.pool[0], 'goblin');
        this.pushShelf(this.pool[1], 'assassin');
        this.gems -= 100;
        this.gemsText.setText(`GEMS: ${this.gems}`);
        this.revealReward(this.pool[2], 'hero-mage', true);
        this.pushShelf(this.pool[2], 'hero-mage');

        this.time.addEvent({
            delay: 2800,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    if (this.gems < 100) { this.gems += 500; }
                    this.openBox();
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

    rollTier ()
    {
        let r = Phaser.Math.RND.frac() * 100;
        for (const t of this.pool)
        {
            r -= t.weight;
            if (r <= 0) { return t; }
        }
        return this.pool[0];
    }

    openBox (forcedTier, forcedFrame)
    {
        if (this.opening)
        {
            return;
        }
        if (this.gems < 100)
        {
            this.revealName.setText('NOT ENOUGH GEMS! Click +500').setFill('#f87171');
            return;
        }

        this.opening = true;
        this.gems -= 100;
        this.gemsText.setText(`GEMS: ${this.gems}`);

        //  Anticipation crate shake
        this.tweens.add({
            targets: [ this.crate, this.crateQ ],
            x: '+=8',
            duration: 45,
            yoyo: true,
            repeat: 6,
            onComplete: () =>
            {
                this.crate.setX(204);
                this.crateQ.setX(204);

                const tier = forcedTier || this.rollTier();
                const frame = forcedFrame || Phaser.Math.RND.pick(tier.frames);
                this.revealReward(tier, frame);
                this.pushShelf(tier, frame);
                this.opening = false;
            }
        });
    }

    openMulti (count, cost)
    {
        if (this.opening || this.gems < cost)
        {
            return;
        }

        this.gems -= cost;
        this.gemsText.setText(`GEMS: ${this.gems}`);

        let bestTier = this.pool[0];
        let bestFrame = 'slime';
        for (let i = 0; i < count; i++)
        {
            const t = this.rollTier();
            const f = Phaser.Math.RND.pick(t.frames);
            this.pushShelf(t, f);
            if (t.weight <= bestTier.weight)
            {
                bestTier = t;
                bestFrame = f;
            }
        }
        this.revealReward(bestTier, bestFrame);
    }

    revealReward (tier, frame, instant)
    {
        this.auraGfx.clear();
        this.auraGfx.fillStyle(tier.color, 0.22);
        this.auraGfx.fillCircle(536, 234, 82);
        this.auraGfx.lineStyle(4, tier.color, 0.9);
        this.auraGfx.strokeCircle(536, 234, 86);
        this.auraGfx.lineStyle(2, 0xffffff, 0.5);
        this.auraGfx.strokeCircle(536, 234, 100);

        this.revealSprite.setFrame(frame);
        const fitScale = Math.min(148 / this.revealSprite.width, 148 / this.revealSprite.height);
        if (instant)
        {
            this.revealSprite.setScale(fitScale);
        }
        else
        {
            this.revealSprite.setScale(fitScale * 0.25);
            this.tweens.add({
                targets: this.revealSprite,
                scale: fitScale,
                duration: 240,
                ease: 'Back.easeOut'
            });
        }

        this.revealRarity.setText(tier.tier).setFill(tier.hex);
        this.revealName.setText(frame.replace('-', ' ').toUpperCase()).setFill('#ffffff');

        this.sparks.setConfig({ frame: tier.flare });
        this.sparks.explode(tier.weight === 5 ? 18 : 12, 536, 234);
    }

    pushShelf (tier, frame)
    {
        this.recent.unshift({ tier, frame });
        if (this.recent.length > 6) { this.recent.pop(); }

        for (let i = 0; i < this.shelfSlots.length; i++)
        {
            const slot = this.shelfSlots[i];
            const entry = this.recent[i];
            if (entry)
            {
                slot.card.setStrokeStyle(2.5, entry.tier.color);
                slot.icon.setFrame(entry.frame);
                const s = Math.min(52 / slot.icon.width, 46 / slot.icon.height);
                slot.icon.setScale(s).setVisible(true);
                slot.stars.setText(entry.tier.stars).setFill(entry.tier.hex);
            }
        }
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
