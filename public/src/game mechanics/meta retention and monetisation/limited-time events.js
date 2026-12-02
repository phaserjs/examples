class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Limited-Time Events', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Event timer state (simulated 72h event winding down rapidly to show urgency)
        this.totalEventSec = 72 * 3600;
        this.remainingSec = 18 * 3600 + 24 * 60 + 50;
        this.candy = 25;
        this.expired = false;

        //  Top Seasonal Event Banner
        this.bannerBg = this.add.rectangle(400, 118, 700, 114, 0x2e1065, 0.92).setStrokeStyle(3, 0xf97316);
        this.add.image(108, 108, 'match3', 'Match3_Icon_06').setDisplaySize(54, 54);
        this.add.image(692, 108, 'match3', 'Match3_Icon_06').setDisplaySize(54, 54);

        this.eventTitle = this.add.text(400, 86, '☾  HALLOWEEN HARVEST EVENT  ☠', {
            font: 'bold 22px Arial',
            fill: '#fb923c',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.countdownText = this.add.text(400, 120, '', {
            font: 'bold 18px Arial',
            fill: '#fca5a5'
        }).setOrigin(0.5);

        //  Urgency countdown bar
        this.add.image(160, 152, 'darkui', 'track-empty').setOrigin(0, 0.5).setDisplaySize(480, 16);
        this.timeBar = this.add.image(160, 152, 'darkui', 'track-red').setOrigin(0, 0.5).setDisplaySize(480, 16);

        //  Candy counter & clickable floating event pumpkins
        this.candyText = this.add.text(400, 200, 'EVENT CANDY: 25  (Click Pumpkins before time runs out!)', {
            font: 'bold 15px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.pumpkins = [ 160, 320, 480, 640 ].map((px, i) =>
        {
            const p = this.add.image(px, 248 + (i % 2) * 16, 'match3', 'Match3_Icon_06')
                .setDisplaySize(46, 46)
                .setInteractive({ useHandCursor: true });

            this.tweens.add({
                targets: p,
                y: p.y - 12,
                duration: 620 + i * 90,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            p.on('pointerdown', () => this.collectPumpkin(p));
            return p;
        });

        //  3 Limited-Time Exclusive Rewards (lock forever when timer expires!)
        const exclusives = [
            { name: 'Pumpkin Charm', cost: 20, atlas: 'match3', frame: 'Match3_Icon_06', owned: false },
            { name: 'Spooky Ghost', cost: 40, atlas: 'monsters', frame: 'ghost', owned: false },
            { name: 'Dark Reaper', cost: 60, atlas: 'monsters', frame: 'darkreaper', owned: false }
        ];

        this.rewardCards = exclusives.map((item, i) =>
        {
            const cx = 186 + i * 214;
            const cy = 376;

            const bg = this.add.rectangle(cx, cy, 192, 146, 0x0f172a, 0.92)
                .setStrokeStyle(2, 0xf97316)
                .setInteractive({ useHandCursor: true });

            const badge = this.add.text(cx, cy - 56, 'LIMITED EXCLUSIVE', {
                font: 'bold 11px Arial',
                fill: '#fb923c'
            }).setOrigin(0.5);

            this.add.circle(cx, cy - 10, 34, 0x4c1d95, 0.65).setStrokeStyle(1.5, 0xa855f7, 0.6);

            const sprite = this.add.image(cx, cy - 10, item.atlas, item.frame);
            const maxDim = Math.max(sprite.width, sprite.height);
            sprite.setScale(Math.min(72 / maxDim, 1));
            sprite.enableFilters();
            const cm = sprite.filters.internal.addColorMatrix().colorMatrix;

            const name = this.add.text(cx, cy + 32, item.name, {
                font: 'bold 14px Arial',
                fill: '#f8fafc'
            }).setOrigin(0.5);

            const btn = this.add.text(cx, cy + 54, `CLAIM (${item.cost} CANDY)`, {
                font: 'bold 12px Arial',
                fill: '#fde047'
            }).setOrigin(0.5);

            const card = { item, bg, badge, sprite, cm, name, btn, cx, cy };
            bg.on('pointerdown', () => this.claimExclusive(card));
            return card;
        });

        //  Time control buttons to test urgency & event expiry
        this.ffBtn = this.add.rectangle(292, 498, 224, 44, 0xdc2626)
            .setStrokeStyle(2, 0xfca5a5)
            .setInteractive({ useHandCursor: true });
        this.add.text(292, 498, 'FAST-FORWARD TIME (-12h)', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.ffBtn.on('pointerdown', () => this.skipTime(12 * 3600));

        this.restartBtn = this.add.rectangle(536, 498, 200, 44, 0x334155)
            .setStrokeStyle(2, 0x94a3b8)
            .setInteractive({ useHandCursor: true });
        this.add.text(536, 498, 'RESTART EVENT', { font: 'bold 14px Arial', fill: '#e2e8f0' }).setOrigin(0.5);
        this.restartBtn.on('pointerdown', () => this.restartEvent());

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: 480,
            speed: { min: 60, max: 180 },
            scale: { start: 0.44, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 566, 'Click Pumpkins to earn Candy & unlock exclusives before time runs out  |  FAST-FORWARD to test expiry', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.refreshRewards();

        //  Auto-pop one pumpkin at 450ms for lively visual feedback
        this.time.delayedCall(450, () => this.collectPumpkin(this.pumpkins[1]));
    }

    collectPumpkin (pumpkin)
    {
        if (this.expired)
        {
            return;
        }
        this.candy += 10;
        this.candyText.setText(`EVENT CANDY: ${this.candy}  (Click Pumpkins before time runs out!)`);
        this.sparks.explode(16, pumpkin.x, pumpkin.y);
        this.tweens.add({ targets: pumpkin, scaleX: pumpkin.scaleX * 1.35, scaleY: pumpkin.scaleY * 1.35, duration: 110, yoyo: true });

        const pop = this.add.text(pumpkin.x, pumpkin.y - 24, '+10 CANDY', {
            font: 'bold 15px Arial',
            fill: '#fb923c',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 34, alpha: 0, duration: 750, onComplete: () => pop.destroy() });

        this.refreshRewards();
    }

    claimExclusive (card)
    {
        if (this.expired || card.item.owned || this.candy < card.item.cost)
        {
            this.cameras.main.shake(100, 0.004);
            return;
        }
        this.candy -= card.item.cost;
        card.item.owned = true;
        this.candyText.setText(`EVENT CANDY: ${this.candy}  (Click Pumpkins before time runs out!)`);
        this.sparks.explode(24, card.cx, card.cy);
        this.refreshRewards();
    }

    skipTime (sec)
    {
        this.remainingSec = Math.max(0, this.remainingSec - sec);
        if (this.remainingSec <= 0 && !this.expired)
        {
            this.expireEvent();
        }
    }

    expireEvent ()
    {
        this.expired = true;
        this.bannerBg.setFillStyle(0x1e293b, 0.94).setStrokeStyle(3, 0x64748b);
        this.eventTitle.setText('EVENT ENDED — RETURNS NEXT YEAR').setColor('#94a3b8');
        this.countdownText.setText('TIME EXPIRED  (00h 00m 00s)').setColor('#ef4444');
        this.candyText.setText('LIMITED SHOP CLOSED — UNCLAIMED ITEMS LOCKED').setColor('#f87171');
        this.pumpkins.forEach((p) => p.setAlpha(0.2));
        this.refreshRewards();
    }

    restartEvent ()
    {
        this.expired = false;
        this.remainingSec = 36 * 3600;
        this.candy = 25;
        this.bannerBg.setFillStyle(0x2e1065, 0.92).setStrokeStyle(3, 0xf97316);
        this.eventTitle.setText('☾  HALLOWEEN HARVEST EVENT  ☠').setColor('#fb923c');
        this.countdownText.setColor('#fca5a5');
        this.candyText.setText('EVENT CANDY: 25  (Click Pumpkins before time runs out!)').setColor('#fde047');
        this.pumpkins.forEach((p) => p.setAlpha(1));
        this.rewardCards.forEach((c) =>
        {
            c.item.owned = false;
            c.cm.reset();
        });
        this.refreshRewards();
    }

    refreshRewards ()
    {
        this.rewardCards.forEach((c) =>
        {
            if (c.item.owned)
            {
                c.cm.reset();
                c.bg.setFillStyle(0x14532d, 0.94).setStrokeStyle(2, 0x4ade80);
                c.badge.setText('UNLOCKED ✓').setColor('#86efac');
                c.btn.setText('OWNED FOREVER').setColor('#4ade80');
            }
            else if (this.expired)
            {
                c.cm.grayscale(1);
                c.bg.setFillStyle(0x0f172a, 0.9).setStrokeStyle(2, 0x475569);
                c.badge.setText('EXPIRED').setColor('#ef4444');
                c.btn.setText('UNAVAILABLE').setColor('#64748b');
            }
            else
            {
                const canBuy = this.candy >= c.item.cost;
                c.cm.reset();
                c.bg.setFillStyle(canBuy ? 0x3b0764 : 0x0f172a, 0.94).setStrokeStyle(2, canBuy ? 0xfacc15 : 0xf97316);
                c.badge.setText('LIMITED EXCLUSIVE').setColor('#fb923c');
                c.btn.setText(`CLAIM (${c.item.cost} CANDY)`).setColor(canBuy ? '#4ade80' : '#fde047');
            }
        });
    }

    update (time, delta)
    {
        if (this.expired)
        {
            this.timeBar.setCrop(0, 0, 2, 18);
            return;
        }

        //  Accelerated clock (1 real sec = 10 event minutes) so urgency is clearly felt
        this.remainingSec = Math.max(0, this.remainingSec - (delta / 1000) * 600);
        if (this.remainingSec <= 0)
        {
            this.expireEvent();
            return;
        }

        const hrs = Math.floor(this.remainingSec / 3600);
        const mins = Math.floor((this.remainingSec % 3600) / 60);
        const secs = Math.floor(this.remainingSec % 60);
        this.countdownText.setText(`ENDS IN  ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`);

        const ratio = this.remainingSec / this.totalEventSec;
        this.timeBar.setCrop(0, 0, Math.max(4, Math.floor(592 * ratio)), 18);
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
