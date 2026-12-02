class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('starfield', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('darkui', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 26, 'Rewarded Ads', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.gold = 150;
        this.gems = 2;
        this.adsWatched = 0;
        this.adPlaying = false;
        this.adDuration = 4000;
        this.adElapsed = 0;
        this.pendingReward = null;

        //  Left Panel: Player Wallet & Opt-In Ad Offers
        this.add.rectangle(188, 294, 300, 412, 0x0f172a, 0.92).setStrokeStyle(2, 0x38bdf8);
        this.add.text(188, 114, 'OPT-IN AD OFFERS', { font: 'bold 17px Arial', fill: '#7dd3fc' }).setOrigin(0.5);

        this.goldText = this.add.text(188, 154, 'GOLD: 150 G   |   GEMS: 2', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.watchedText = this.add.text(188, 182, 'Ads Completed: 0', {
            font: '13px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Offer 1: Watch Ad for +250 Gold
        this.goldOfferBtn = this.buildOfferCard(188, 262, 'Match3_Icon_28', '+250 GOLD', 'Watch 4s Ad', 0x15803d, 0x86efac, () =>
        {
            this.startAd({ type: 'gold', amount: 250, label: '+250 GOLD', frame: 'Match3_Icon_28' });
        });

        //  Offer 2: Watch Ad for +5 Gems
        this.gemOfferBtn = this.buildOfferCard(188, 372, 'Match3_Icon_19', '+5 DIAMONDS', 'Watch 4s Ad', 0x1d4ed8, 0x93c5fd, () =>
        {
            this.startAd({ type: 'gems', amount: 5, label: '+5 DIAMONDS', frame: 'Match3_Icon_19' });
        });

        this.add.text(188, 462, 'Value Exchange: Optional view\nSkipping early forfeits reward', {
            font: '12px Arial',
            fill: '#94a3b8',
            align: 'center'
        }).setOrigin(0.5);

        //  Right Panel: Simulated Mobile Video Ad Player
        this.add.rectangle(564, 294, 396, 412, 0x020617, 0.96).setStrokeStyle(3, 0x64748b);

        //  Inner Video Viewport (352 x 220)
        this.adScreenBg = this.add.tileSprite(564, 264, 352, 220, 'starfield');
        this.add.rectangle(564, 264, 352, 220).setStrokeStyle(2, 0x334155);

        //  Mock Sponsored Game Ad elements inside viewport
        this.adShip = this.add.image(490, 274, 'ship').setScale(0.9);
        this.adStar = this.add.image(642, 254, 'star').setScale(0.45);
        this.adBanner = this.add.text(564, 198, 'PLAY GALAXY BLAST!', {
            font: 'bold 18px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.adBadge = this.add.text(404, 170, 'AD', {
            font: 'bold 12px Arial',
            fill: '#0f172a',
            backgroundColor: '#facc15',
            padding: { x: 6, y: 2 }
        }).setOrigin(0, 0.5);

        this.adTimerText = this.add.text(728, 170, 'Reward in 4s', {
            font: 'bold 13px Arial',
            fill: '#ffffff',
            backgroundColor: '#1e293b',
            padding: { x: 8, y: 3 }
        }).setOrigin(1, 0.5);

        //  Reward Celebration Overlay inside screen (hidden while ad plays)
        this.rewardOverlay = this.add.container(564, 264).setVisible(false);
        const ovBg = this.add.rectangle(0, 0, 352, 220, 0x052e16, 0.94);
        this.ovTitle = this.add.text(0, -56, 'REWARD EARNED!', {
            font: 'bold 24px Arial',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.ovPayout = this.add.text(0, -18, '+250 GOLD', {
            font: 'bold 20px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        this.ovCoins = [];
        for (let i = 0; i < 5; i++)
        {
            const c = this.add.image(-96 + i * 48, 44, 'match3', 'Match3_Icon_28').setDisplaySize(38, 38);
            this.tweens.add({ targets: c, y: 30, duration: 380, delay: i * 80, yoyo: true, repeat: -1 });
            this.ovCoins.push(c);
        }
        this.rewardOverlay.add([ ovBg, this.ovTitle, this.ovPayout, ...this.ovCoins ]);

        //  Ad Progress Bar & Skip Early Button
        this.add.image(388, 396, 'darkui', 'track-empty').setOrigin(0, 0.5).setDisplaySize(352, 16);
        this.adBar = this.add.image(388, 396, 'darkui', 'track-green').setOrigin(0, 0.5).setDisplaySize(352, 16);

        this.adStatusText = this.add.text(564, 424, 'Choose an offer on the left to watch an ad', {
            font: '13px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.skipBtn = this.add.rectangle(564, 466, 224, 38, 0x7f1d1d)
            .setStrokeStyle(2, 0xf87171)
            .setInteractive({ useHandCursor: true });
        this.skipLabel = this.add.text(564, 466, 'SKIP EARLY (NO REWARD)', {
            font: 'bold 13px Arial',
            fill: '#fecaca'
        }).setOrigin(0.5);
        this.skipBtn.on('pointerdown', () => this.skipAd());

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'green' ],
            lifespan: 500,
            speed: { min: 70, max: 200 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 566, 'Click a WATCH AD offer to play a 4s sponsored clip  |  Watch to 100% for the reward or click SKIP EARLY', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Auto-start an opt-in Gold ad immediately so screenshot clearly shows active Ad playback + timer bar
        this.startAd({ type: 'gold', amount: 250, label: '+250 GOLD', frame: 'Match3_Icon_28' });
    }

    buildOfferCard (x, y, frame, title, sub, fill, stroke, onClick)
    {
        const bg = this.add.rectangle(x, y, 256, 86, fill, 0.92)
            .setStrokeStyle(2, stroke)
            .setInteractive({ useHandCursor: true });
        this.add.image(x - 86, y, 'match3', frame).setDisplaySize(44, 44);
        this.add.text(x - 48, y - 14, title, { font: 'bold 17px Arial', fill: '#ffffff' }).setOrigin(0, 0.5);
        this.add.text(x - 48, y + 14, `▶  ${sub}`, { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0, 0.5);
        bg.on('pointerdown', onClick);
        return bg;
    }

    startAd (reward)
    {
        if (this.adPlaying)
        {
            return;
        }
        this.adPlaying = true;
        this.adElapsed = 450;
        this.pendingReward = reward;
        this.rewardOverlay.setVisible(false);
        this.adStatusText.setText(`Watching sponsored ad for ${reward.label}...`).setColor('#fde047');
        this.skipBtn.setAlpha(1);
        this.skipLabel.setAlpha(1);
    }

    skipAd ()
    {
        if (!this.adPlaying)
        {
            return;
        }
        this.adPlaying = false;
        this.adElapsed = 0;
        this.adBar.setCrop(0, 0, 2, 18);
        this.adTimerText.setText('Skipped');
        this.adStatusText.setText('Ad skipped early — NO REWARD granted!').setColor('#f87171');
        this.cameras.main.shake(120, 0.004);
    }

    finishAd ()
    {
        this.adPlaying = false;
        const r = this.pendingReward;
        this.adsWatched++;

        if (r.type === 'gold')
        {
            this.gold += r.amount;
        }
        else
        {
            this.gems += r.amount;
        }

        this.goldText.setText(`GOLD: ${this.gold} G   |   GEMS: ${this.gems}`);
        this.watchedText.setText(`Ads Completed: ${this.adsWatched}`);

        this.ovPayout.setText(r.label);
        this.ovCoins.forEach((c) => c.setTexture('match3', r.frame).setDisplaySize(38, 38));
        this.rewardOverlay.setVisible(true);
        this.adTimerText.setText('Complete ✓');
        this.adStatusText.setText(`Reward granted: ${r.label}! Click an offer to watch another`).setColor('#4ade80');

        this.sparks.explode(26, 564, 264);
        this.sparks.explode(16, 188, 154);
    }

    update (time, delta)
    {
        this.adScreenBg.tilePositionX += delta * 0.08;
        this.adShip.y = 274 + Math.sin(time * 0.007) * 16;
        this.adStar.angle += delta * 0.14;

        if (!this.adPlaying)
        {
            return;
        }

        this.adElapsed += delta;
        const ratio = Math.min(1, this.adElapsed / this.adDuration);
        const secsLeft = Math.max(1, Math.ceil((this.adDuration - this.adElapsed) / 1000));

        this.adTimerText.setText(`Reward in ${secsLeft}s`);
        this.adBar.setCrop(0, 0, Math.max(4, Math.floor(592 * ratio)), 18);

        if (this.adElapsed >= this.adDuration)
        {
            this.finishAd();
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
