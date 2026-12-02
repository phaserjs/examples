class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Pity Timer', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Latest pull hero showcase panel
        this.showcaseBg = this.add.rectangle(400, 144, 540, 152, 0x0f172a, 0.92).setStrokeStyle(3, 0x475569);
        this.showcaseIcon = this.add.image(230, 144, 'match3', 'Match3_Icon_07').setDisplaySize(86, 86);
        this.showcaseRarity = this.add.text(300, 108, '3★ COMMON  (Base 5★ odds: 5%)', {
            font: 'bold 16px Arial',
            fill: '#94a3b8'
        }).setOrigin(0, 0.5);

        this.showcaseName = this.add.text(300, 142, 'Herb Potion', {
            font: 'bold 24px Arial',
            fill: '#ffffff'
        }).setOrigin(0, 0.5);

        this.showcaseNote = this.add.text(300, 178, 'Each miss builds Pity toward guaranteed 5★', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0, 0.5);

        //  10-pull pity track slots
        this.add.text(400, 244, 'PULL HISTORY  (10TH MISS GUARANTEES A 5★ LEGENDARY)', {
            font: 'bold 13px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.maxPity = 10;
        this.slots = [];
        for (let i = 0; i < this.maxPity; i++)
        {
            const sx = 86 + i * 70;
            const sy = 304;
            const box = this.add.rectangle(sx, sy, 60, 76, 0x1e293b, 0.9).setStrokeStyle(2, i === 9 ? 0xfacc15 : 0x475569);
            const icon = this.add.image(sx, sy - 6, 'match3', 'Match3_Icon_07').setDisplaySize(34, 34).setVisible(false);
            const num = this.add.text(sx, sy + 26, i === 9 ? '10★' : `#${i + 1}`, {
                font: 'bold 12px Arial',
                fill: i === 9 ? '#fde047' : '#94a3b8'
            }).setOrigin(0.5);
            this.slots.push({ box, icon, num, x: sx, y: sy });
        }

        //  Pity progress bar
        this.add.rectangle(400, 396, 680, 56, 0x0f172a, 0.92).setStrokeStyle(2, 0x334155);
        this.add.rectangle(400, 408, 636, 18, 0x1e293b);
        this.pityBar = this.add.rectangle(82, 408, 0, 18, 0x38bdf8).setOrigin(0, 0.5);

        this.pityLabel = this.add.text(400, 384, 'PITY COUNTER: 0 / 10', {
            font: 'bold 15px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 580,
            speed: { min: 80, max: 240 },
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.commonPool = [
            { name: 'Herb Potion', frame: 'Match3_Icon_07' },
            { name: 'Copper Coin', frame: 'Match3_Icon_28' },
            { name: 'Wild Berry', frame: 'Match3_Icon_11' },
            { name: 'Iron Clover', frame: 'Match3_Icon_30' },
            { name: 'Crisp Apple', frame: 'Match3_Icon_10' }
        ];
        this.legendaryPool = [
            { name: 'Archmage Nova', atlas: 'monsters', frame: 'hero-mage' },
            { name: 'Solar Paladin', atlas: 'monsters', frame: 'hero-warrior' },
            { name: 'Magma Titan', atlas: 'monsters', frame: 'magmagolem' }
        ];

        this.pity = 0;
        this.history = [];
        this.autoDemo = true;

        //  Interactive controls
        this.makeButton(196, 486, 198, 42, 'PULL x1 (SPACE)', 0x2563eb, () =>
        {
            this.autoDemo = false;
            this.doPull();
        });

        this.makeButton(410, 486, 196, 42, 'PULL TO PITY', 0xd97706, () =>
        {
            this.autoDemo = false;
            this.pullUntilWin();
        });

        this.makeButton(606, 486, 148, 42, 'RESET', 0x475569, () =>
        {
            this.autoDemo = false;
            this.resetPity();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.doPull();
        });

        this.add.text(400, 566, 'SPACE to pull (5% base 5★ chance)  |  9 misses guarantee a 5★ Legendary on pull #10!', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Pre-fill 9 varied misses + trigger pull #10 GUARANTEED 5★ right away so the full mechanic shines!
        for (let i = 0; i < 9; i++)
        {
            this.doPull(true, false, this.commonPool[i % this.commonPool.length], true);
        }
        this.doPull(false, true, null, true);

        this.time.addEvent({
            delay: 1500,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    if (this.history.length >= this.maxPity)
                    {
                        this.resetPity();
                    }
                    else
                    {
                        this.doPull();
                    }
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

    resetPity ()
    {
        this.pity = 0;
        this.history = [];
        for (let i = 0; i < this.slots.length; i++)
        {
            const s = this.slots[i];
            s.box.setFillStyle(0x1e293b, 0.9).setStrokeStyle(2, i === 9 ? 0xfacc15 : 0x475569);
            s.icon.setVisible(false);
        }
        this.refreshBar(false);
    }

    doPull (forceMiss, forcePity, forcedCommon, silent)
    {
        //  Start a fresh visual strip if previous strip finished with a 5★
        if (this.history.length >= this.maxPity || (this.history.length > 0 && this.history[this.history.length - 1].isWin))
        {
            this.resetPity();
        }

        this.pity++;
        const triggeredPity = forcePity || this.pity >= this.maxPity;
        const luckyWin = !forceMiss && !triggeredPity && Phaser.Math.RND.frac() < 0.05;
        const isWin = triggeredPity || luckyWin;

        const slotIdx = this.history.length;
        const slot = this.slots[slotIdx];

        if (isWin)
        {
            const hero = forcePity ? this.legendaryPool[0] : Phaser.Math.RND.pick(this.legendaryPool);
            this.history.push({ isWin: true, triggeredPity });

            slot.box.setFillStyle(0x713f12, 0.95).setStrokeStyle(3, 0xfacc15);
            slot.icon.setTexture(hero.atlas, hero.frame);
            const slotScale = Math.min(46 / slot.icon.width, 46 / slot.icon.height);
            slot.icon.setScale(slotScale).setVisible(true);

            this.showcaseBg.setStrokeStyle(4, 0xfacc15);
            this.showcaseIcon.setTexture(hero.atlas, hero.frame);
            const heroScale = Math.min(116 / this.showcaseIcon.width, 116 / this.showcaseIcon.height);
            this.showcaseIcon.setScale(heroScale);
            this.showcaseRarity.setText(triggeredPity ? '★★★★★ GUARANTEED PITY REWARD!' : '★★★★★ LUCKY 5% LEGENDARY!').setFill('#facc15');
            this.showcaseName.setText(hero.name).setFill('#fef08a');
            this.showcaseNote.setText('Pity timer fulfilled! Counter resets to 0 on your next pull.').setFill('#fde047');

            if (!silent)
            {
                this.tweens.add({ targets: this.showcaseIcon, scale: { from: heroScale * 0.4, to: heroScale }, duration: 240, ease: 'Back.easeOut' });
                this.sparks.explode(16, 230, 144);
                this.sparks.explode(10, slot.x, slot.y);
            }
            this.refreshBar(true);
        }
        else
        {
            const item = forcedCommon || Phaser.Math.RND.pick(this.commonPool);
            this.history.push({ isWin: false, triggeredPity: false });

            slot.box.setFillStyle(0x334155, 0.85).setStrokeStyle(2, 0x64748b);
            slot.icon.setTexture('match3', item.frame).setDisplaySize(34, 34).setVisible(true);

            this.showcaseBg.setStrokeStyle(2, 0x475569);
            this.showcaseIcon.setTexture('match3', item.frame).setDisplaySize(76, 76);
            this.showcaseRarity.setText('3★ COMMON MISS  (5% base rate)').setFill('#94a3b8');
            this.showcaseName.setText(item.name).setFill('#e2e8f0');
            const left = this.maxPity - this.pity;
            this.showcaseNote.setText(`Bad luck protection: ${left} pull${left === 1 ? '' : 's'} until guaranteed 5★!`).setFill('#38bdf8');
            this.refreshBar(false);
        }
    }

    pullUntilWin ()
    {
        if (this.history.length >= this.maxPity || (this.history.length > 0 && this.history[this.history.length - 1].isWin))
        {
            this.resetPity();
        }

        while (this.history.length < this.maxPity)
        {
            this.doPull();
            if (this.history[this.history.length - 1].isWin)
            {
                break;
            }
        }
    }

    refreshBar (won)
    {
        const ratio = Math.min(1, this.pity / this.maxPity);
        this.pityBar.width = Math.round(ratio * 636);
        this.pityBar.setFillStyle(won ? 0xfacc15 : (this.pity >= 8 ? 0xf59e0b : 0x38bdf8));

        if (won)
        {
            this.pityLabel.setText(`PITY ${this.pity} / ${this.maxPity}  —  GUARANTEED 5★ LEGENDARY UNLOCKED!`).setFill('#facc15');
        }
        else
        {
            this.pityLabel.setText(`PITY COUNTER: ${this.pity} / ${this.maxPity}  (${this.maxPity - this.pity} left until guaranteed 5★)`).setFill('#e2e8f0');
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
