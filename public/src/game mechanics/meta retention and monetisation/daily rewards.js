class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Daily Rewards', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Reward schedule: escalating rewards across a 7-day login streak
        this.rewards = [
            { day: 1, label: '50 G', gold: 50, frame: 'Match3_Icon_28', grand: false },
            { day: 2, label: '100 G', gold: 100, frame: 'Match3_Icon_28', grand: false },
            { day: 3, label: '150 G', gold: 150, frame: 'Match3_Icon_24', grand: false },
            { day: 4, label: '250 G', gold: 250, frame: 'Match3_Icon_18', grand: false },
            { day: 5, label: '400 G', gold: 400, frame: 'Match3_Icon_17', grand: false },
            { day: 6, label: '600 G', gold: 600, frame: 'Match3_Icon_22', grand: false },
            { day: 7, label: '1000 G', gold: 1000, frame: 'Match3_Icon_19', grand: true }
        ];

        //  Start on Day 3 so a streak is already underway
        this.streak = 2;
        this.totalGold = 150;
        this.cards = [];

        //  Top streak & bank banner
        this.add.rectangle(400, 92, 680, 56, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.streakText = this.add.text(90, 92, '', {
            font: 'bold 18px Arial',
            fill: '#38bdf8'
        }).setOrigin(0, 0.5);
        this.multText = this.add.text(400, 92, '', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        this.goldText = this.add.text(710, 92, '', {
            font: 'bold 18px Arial',
            fill: '#4ade80'
        }).setOrigin(1, 0.5);

        //  Build 7 daily reward cards
        this.rewards.forEach((r, i) =>
        {
            const cx = 82 + i * 106;
            const cy = 264;
            const bg = this.add.rectangle(cx, cy, 94, 158, 0x1e293b, 0.95)
                .setStrokeStyle(2, 0x475569)
                .setInteractive({ useHandCursor: true });

            const header = this.add.text(cx, cy - 58, r.grand ? 'DAY 7 ★' : `DAY ${r.day}`, {
                font: 'bold 14px Arial',
                fill: r.grand ? '#fde047' : '#cbd5e1'
            }).setOrigin(0.5);

            const icon = this.add.image(cx, cy - 8, 'match3', r.frame).setDisplaySize(48, 48);
            const value = this.add.text(cx, cy + 36, r.label, {
                font: 'bold 14px Arial',
                fill: '#f8fafc'
            }).setOrigin(0.5);

            const badge = this.add.text(cx, cy + 60, '', {
                font: 'bold 12px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);

            bg.on('pointerdown', () =>
            {
                if (i === this.streak % 7)
                {
                    this.claimToday();
                }
            });

            this.cards.push({ bg, header, icon, value, badge, cx, cy, reward: r });
        });

        //  Streak progress pips beneath cards
        this.pips = [];
        for (let i = 0; i < 7; i++)
        {
            const px = 82 + i * 106;
            this.pips.push(this.add.circle(px, 370, 8, 0x334155).setStrokeStyle(2, 0x64748b));
        }

        //  Interactive action buttons
        this.claimBtn = this.add.rectangle(285, 456, 260, 52, 0x16a34a)
            .setStrokeStyle(2, 0x86efac)
            .setInteractive({ useHandCursor: true });
        this.claimLabel = this.add.text(285, 456, 'CLAIM DAY 3 REWARD', {
            font: 'bold 16px Arial',
            fill: '#ffffff'
        }).setOrigin(0.5);
        this.claimBtn.on('pointerdown', () => this.claimToday());

        this.missBtn = this.add.rectangle(548, 456, 210, 52, 0x7f1d1d)
            .setStrokeStyle(2, 0xf87171)
            .setInteractive({ useHandCursor: true });
        this.add.text(548, 456, 'MISS A DAY (RESET)', {
            font: 'bold 15px Arial',
            fill: '#fecaca'
        }).setOrigin(0.5);
        this.missBtn.on('pointerdown', () => this.missDay());

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'blue' ],
            lifespan: 600,
            speed: { min: 70, max: 210 },
            scale: { start: 0.48, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 566, 'Click CLAIM (or the glowing Day card) to grow your streak  |  Click MISS A DAY to test streak reset', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.refreshBoard();

        //  Auto-demonstrate claiming Day 3 shortly after launch
        this.time.delayedCall(450, () => this.claimToday());
    }

    claimToday ()
    {
        const idx = this.streak % 7;
        const card = this.cards[idx];
        const mult = 1 + idx * 0.25;
        const payout = Math.round(card.reward.gold * mult);

        this.totalGold += payout;
        this.streak++;

        this.sparks.explode(card.reward.grand ? 34 : 20, card.cx, card.cy - 8);
        this.tweens.add({ targets: card.icon, scaleX: card.icon.scaleX * 1.35, scaleY: card.icon.scaleY * 1.35, duration: 150, yoyo: true });

        const msg = card.reward.grand ? `JACKPOT +${payout} G!` : `+${payout} G!`;
        const pop = this.add.text(card.cx, card.cy - 92, msg, {
            font: 'bold 18px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({
            targets: pop,
            y: pop.y - 34,
            alpha: 0,
            duration: 950,
            onComplete: () => pop.destroy()
        });

        this.refreshBoard();
    }

    missDay ()
    {
        this.streak = 0;
        this.cameras.main.shake(150, 0.005);

        const warn = this.add.text(400, 152, 'STREAK BROKEN — BACK TO DAY 1!', {
            font: 'bold 18px Arial',
            fill: '#f87171',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.tweens.add({ targets: warn, y: 128, alpha: 0, duration: 1100, onComplete: () => warn.destroy() });
        this.refreshBoard();
    }

    refreshBoard ()
    {
        const currentIdx = this.streak % 7;
        const mult = (1 + currentIdx * 0.25).toFixed(2);

        this.streakText.setText(`STREAK: ${this.streak} ${this.streak === 1 ? 'DAY' : 'DAYS'}`);
        this.multText.setText(`BONUS MULTIPLIER: ${mult}x`);
        this.goldText.setText(`BANK: ${this.totalGold} G`);
        this.claimLabel.setText(`CLAIM DAY ${currentIdx + 1} REWARD`);

        if (this.pulseTween)
        {
            this.pulseTween.stop();
        }

        this.cards.forEach((c, i) =>
        {
            const claimed = i < currentIdx;
            const isToday = i === currentIdx;

            c.icon.setAlpha(claimed ? 0.55 : 1);
            c.icon.setDisplaySize(48, 48);

            if (claimed)
            {
                c.bg.setFillStyle(0x14532d, 0.92).setStrokeStyle(2, 0x4ade80);
                c.badge.setText('CLAIMED ✓').setColor('#86efac');
                this.pips[i].setFillStyle(0x4ade80).setStrokeStyle(2, 0xbbf7d0);
            }
            else if (isToday)
            {
                c.bg.setFillStyle(0x312e81, 0.96).setStrokeStyle(3, 0xfacc15);
                c.badge.setText('READY!').setColor('#fde047');
                this.pips[i].setFillStyle(0xfacc15).setStrokeStyle(2, 0xfef08a);

                this.pulseTween = this.tweens.add({
                    targets: c.icon,
                    y: c.cy - 16,
                    duration: 420,
                    yoyo: true,
                    repeat: -1,
                    ease: 'Sine.easeInOut'
                });
            }
            else
            {
                c.bg.setFillStyle(0x1e293b, 0.9).setStrokeStyle(2, c.reward.grand ? 0xf59e0b : 0x475569);
                c.badge.setText(c.reward.grand ? 'GRAND' : 'LOCKED').setColor(c.reward.grand ? '#fbbf24' : '#64748b');
                this.pips[i].setFillStyle(0x1e293b).setStrokeStyle(2, 0x475569);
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
