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
        this.add.rectangle(400, 300, 800, 600, 0x0b1120, 0.45);

        this.add.text(400, 26, 'Unlockables', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.banner = this.add.text(400, 80, '', {
            font: 'bold 22px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue' ],
            lifespan: 550,
            speed: { min: 70, max: 230 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Four roster characters — locked slots stay silhouetted behind padlocks until goals are cleared
        this.roster = [
            { name: 'WARRIOR', frame: 'hero-warrior', goal: 'Starter Hero', color: 0xef4444, unlocked: true },
            { name: 'RANGER', frame: 'hero-ranger', goal: 'Win 3 Matches', color: 0x22c55e, unlocked: true },
            { name: 'MAGE', frame: 'hero-mage', goal: 'Collect 50 Gems', color: 0x38bdf8, unlocked: false },
            { name: 'ASSASSIN', frame: 'assassin', goal: 'No-Hit Boss Clear', color: 0xc084fc, unlocked: false }
        ];

        this.lockGfx = this.add.graphics().setDepth(10);
        this.cards = this.roster.map((item, i) =>
        {
            const x = 118 + i * 188;
            const y = 266;
            const panel = this.add.rectangle(x, y, 168, 250, 0x0f172a, 0.92).setStrokeStyle(3, 0x334155);
            const sprite = this.add.image(x, y + 48, 'monsters', item.frame).setOrigin(0.5, 1).setScale(0.95);
            const title = this.add.text(x, y + 72, item.name, { font: 'bold 16px Arial', fill: '#ffffff' }).setOrigin(0.5);
            const status = this.add.text(x, y + 98, '', { font: 'bold 13px Arial', fill: '#94a3b8' }).setOrigin(0.5);

            const btn = this.add.rectangle(x, 434, 158, 42, 0x2563eb)
                .setStrokeStyle(2, 0x93c5fd)
                .setInteractive({ useHandCursor: true });
            const btnTxt = this.add.text(x, 434, '', {
                font: 'bold 12px Arial',
                fill: '#ffffff',
                align: 'center'
            }).setOrigin(0.5);

            btn.on('pointerdown', () =>
            {
                this.autoDemo = false;
                this.unlockSlot(i);
            });

            return { x, y, panel, sprite, title, status, btn, btnTxt };
        });

        const resetBtn = this.add.rectangle(400, 504, 190, 38, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(400, 504, 'RELOCK REWARDS', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        resetBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.roster[1].unlocked = false;
            this.roster[2].unlocked = false;
            this.roster[3].unlocked = false;
            this.banner.setText('Complete milestone goals below to unlock secret heroes!');
            this.refreshCards();
        });

        this.refreshCards();

        //  Auto-unlock MAGE at 450ms so the opening shot shows unlocked heroes, a live reveal & a locked silhouette
        this.autoDemo = true;
        this.time.delayedCall(450, () =>
        {
            if (this.autoDemo)
            {
                this.unlockSlot(2);
            }
        });

        this.add.text(400, 568, 'Click any locked goal button to fulfill its milestone and reveal the silhouetted character', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);
    }

    unlockSlot (index)
    {
        const item = this.roster[index];
        if (item.unlocked)
        {
            return;
        }
        item.unlocked = true;
        const card = this.cards[index];

        this.sparks.explode(34, card.x, card.y - 12);
        this.tweens.add({ targets: card.sprite, scale: 1.15, duration: 180, yoyo: true, ease: 'Back.easeOut' });
        this.banner.setText(`UNLOCKED!  ${item.name}  (${item.goal})`).setScale(0.8);
        this.tweens.add({ targets: this.banner, scale: 1, duration: 220, ease: 'Back.easeOut' });

        this.refreshCards();
    }

    refreshCards ()
    {
        this.lockGfx.clear();

        this.roster.forEach((item, i) =>
        {
            const c = this.cards[i];
            if (item.unlocked)
            {
                c.panel.setStrokeStyle(3, item.color).setFillStyle(0x1e293b, 0.94);
                c.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY).setAlpha(1);
                c.title.setText(item.name).setColor('#ffffff');
                c.status.setText('PLAYABLE').setColor('#4ade80');
                c.btn.setFillStyle(0x14532d).setStrokeStyle(2, 0x4ade80);
                c.btnTxt.setText('COMPLETED').setColor('#86efac');
            }
            else
            {
                c.panel.setStrokeStyle(2, 0x334155).setFillStyle(0x0f172a, 0.94);
                c.sprite.setTint(0x090d16).setTintMode(Phaser.TintModes.FILL).setAlpha(0.95);
                c.title.setText('???').setColor('#64748b');
                c.status.setText('LOCKED').setColor('#f87171');
                c.btn.setFillStyle(0x2563eb).setStrokeStyle(2, 0x93c5fd);
                c.btnTxt.setText(item.goal.toUpperCase()).setColor('#ffffff');

                //  Crisp vector padlock over silhouetted character
                this.lockGfx.lineStyle(4, 0xfacc15, 1);
                this.lockGfx.beginPath();
                this.lockGfx.arc(c.x, c.y - 14, 13, Math.PI, 0, false);
                this.lockGfx.strokePath();
                this.lockGfx.fillStyle(0xfacc15, 1);
                this.lockGfx.fillRoundedRect(c.x - 18, c.y - 14, 36, 28, 5);
                this.lockGfx.fillStyle(0x0f172a, 1);
                this.lockGfx.fillCircle(c.x, c.y - 2, 4);
            }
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
