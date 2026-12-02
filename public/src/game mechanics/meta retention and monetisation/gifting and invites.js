class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('match3', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Sunny meadow ground
        this.add.rectangle(400, 520, 800, 160, 0x15803d);
        this.add.rectangle(400, 444, 800, 14, 0x4ade80);

        this.add.text(400, 26, 'Gifting & Invites', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.myHearts = 100;
        this.friendHearts = 100;
        this.myGold = 200;
        this.friendsJoined = 2;

        this.friendRoster = [
            { name: 'ALEX', frame: 'hero-mage' },
            { name: 'MAYA', frame: 'hero-ranger' },
            { name: 'FINN', frame: 'swashbuckler' },
            { name: 'KIRA', frame: 'scout' }
        ];
        this.friendIndex = 0;

        //  Top Mutual Referral Milestone Bar
        this.add.rectangle(400, 84, 680, 46, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.inviteText = this.add.text(84, 84, 'REFERRAL CODE: PHASER-42', {
            font: 'bold 15px Arial',
            fill: '#fde047'
        }).setOrigin(0, 0.5);
        this.friendsText = this.add.text(716, 84, 'FRIENDS INVITED: 2 / 4  •  BOTH SIDES REWARDED!', {
            font: 'bold 14px Arial',
            fill: '#86efac'
        }).setOrigin(1, 0.5);

        //  Dotted gift flight arc guide
        const arc = this.add.graphics();
        arc.lineStyle(2, 0xffffff, 0.45);
        for (let i = 0; i <= 24; i++)
        {
            if (i % 2 === 1)
            {
                continue;
            }
            const t1 = i / 24;
            const t2 = (i + 0.6) / 24;
            const x1 = Phaser.Math.Linear(195, 605, t1);
            const y1 = 352 - Math.sin(t1 * Math.PI) * 165;
            const x2 = Phaser.Math.Linear(195, 605, t2);
            const y2 = 352 - Math.sin(t2 * Math.PI) * 165;
            arc.lineBetween(x1, y1, x2, y2);
        }

        //  Left Player (YOU)
        this.add.rectangle(160, 210, 184, 62, 0x0f172a, 0.88).setStrokeStyle(2, 0x38bdf8);
        this.add.text(160, 194, 'YOU', { font: 'bold 15px Arial', fill: '#7dd3fc' }).setOrigin(0.5);
        this.myStats = this.add.text(160, 220, '♥ 100   •   200 G', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.youSprite = this.add.image(160, 440, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(0.95);

        //  Right Player (FRIEND)
        this.add.rectangle(640, 210, 184, 62, 0x0f172a, 0.88).setStrokeStyle(2, 0xf472b6);
        this.friendNameText = this.add.text(640, 194, 'FRIEND: ALEX', { font: 'bold 15px Arial', fill: '#f9a8d4' }).setOrigin(0.5);
        this.friendStats = this.add.text(640, 220, '♥ 100   •   BONUS!', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        this.friendSprite = this.add.image(640, 440, 'monsters', 'hero-mage').setOrigin(0.5, 1).setScale(0.92).setFlipX(true);

        //  Wrapped Gift Box Container that arcs between players
        this.gift = this.add.container(400, 188);
        const boxGfx = this.add.graphics();
        boxGfx.fillStyle(0xdc2626, 1);
        boxGfx.fillRoundedRect(-24, -22, 48, 44, 6);
        boxGfx.lineStyle(2, 0x7f1d1d, 1);
        boxGfx.strokeRoundedRect(-24, -22, 48, 44, 6);
        boxGfx.fillStyle(0xfacc15, 1);
        boxGfx.fillRect(-5, -22, 10, 44);
        boxGfx.fillRect(-24, -5, 48, 10);
        boxGfx.fillCircle(-8, -26, 7);
        boxGfx.fillCircle(8, -26, 7);
        this.gift.add(boxGfx);

        this.giftInFlight = false;
        this.giftProgress = 0.5;

        //  Mutual reward pill in center
        this.add.rectangle(400, 344, 216, 40, 0x0f172a, 0.82).setStrokeStyle(2, 0x4ade80);
        this.add.text(400, 344, 'MUTUAL: +50 ♥ EACH SIDE', {
            font: 'bold 14px Arial',
            fill: '#86efac'
        }).setOrigin(0.5);

        //  Action Buttons on Grass Footer
        const sendBtn = this.add.rectangle(262, 496, 240, 50, 0xe11d48)
            .setStrokeStyle(2, 0xfda4af)
            .setInteractive({ useHandCursor: true });
        this.add.text(262, 496, 'SEND GIFT (+50 ♥ EACH)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        sendBtn.on('pointerdown', () =>
        {
            this.autoLoop = false;
            this.sendGift();
        });

        const invBtn = this.add.rectangle(540, 496, 250, 50, 0x2563eb)
            .setStrokeStyle(2, 0x93c5fd)
            .setInteractive({ useHandCursor: true });
        this.add.text(540, 496, 'INVITE FRIEND (+200 G EACH)', { font: 'bold 15px Arial', fill: '#ffffff' }).setOrigin(0.5);
        invBtn.on('pointerdown', () =>
        {
            this.autoLoop = false;
            this.inviteFriend();
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            lifespan: 480,
            speed: { min: 60, max: 180 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.add.text(400, 566, 'Click SEND GIFT to toss a gift box with mutual hearts  |  Click INVITE FRIEND for referral bonuses', {
            font: '14px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Auto-demonstrate arcing gift flight immediately so screenshot catches the box mid-arc!
        this.autoLoop = true;
        this.sendGift();
    }

    sendGift ()
    {
        if (this.giftInFlight)
        {
            return;
        }
        this.giftInFlight = true;
        this.giftProgress = 0;
        this.gift.setVisible(true);
        this.tweens.add({ targets: this.youSprite, y: 422, duration: 140, yoyo: true });
    }

    inviteFriend ()
    {
        this.friendIndex = (this.friendIndex + 1) % this.friendRoster.length;
        const f = this.friendRoster[this.friendIndex];
        this.friendsJoined++;
        this.myGold += 200;

        this.friendSprite.setTexture('monsters', f.frame).setFlipX(true);
        this.friendNameText.setText(`FRIEND: ${f.name}`);
        this.friendsText.setText(`FRIENDS INVITED: ${this.friendsJoined}  •  REFERRAL BONUS!`);
        this.myStats.setText(`♥ ${this.myHearts}   •   ${this.myGold} G`);

        this.friendSprite.x = 760;
        this.tweens.add({ targets: this.friendSprite, x: 640, duration: 360, ease: 'Back.easeOut' });
        this.sparks.explode(22, 640, 360);
        this.sparks.explode(22, 160, 360);

        this.floatReward(160, 290, '+200 G REFERRAL!', '#fde047');
        this.floatReward(640, 290, `${f.name} JOINED! +200 G`, '#86efac');
    }

    floatReward (x, y, text, color)
    {
        const t = this.add.text(x, y, text, {
            font: 'bold 17px Arial',
            fill: color,
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: t, y: y - 42, alpha: 0, duration: 950, onComplete: () => t.destroy() });
    }

    update (time, delta)
    {
        if (!this.giftInFlight)
        {
            return;
        }

        this.giftProgress += delta / 1400;
        const p = Math.min(1, this.giftProgress);
        const eased = Phaser.Math.Easing.Quadratic.InOut(p);

        this.gift.x = Phaser.Math.Linear(195, 605, eased);
        this.gift.y = 352 - Math.sin(eased * Math.PI) * 165;
        this.gift.angle = Math.sin(p * Math.PI * 3) * 14;

        if (Math.random() < 0.35)
        {
            this.sparks.emitParticleAt(this.gift.x, this.gift.y, 1);
        }

        if (p >= 1)
        {
            this.giftInFlight = false;
            this.gift.setVisible(false);

            //  Mutual reward pops on BOTH sides!
            this.myHearts += 50;
            this.friendHearts += 50;
            this.myStats.setText(`♥ ${this.myHearts}   •   ${this.myGold} G`);
            this.friendStats.setText(`♥ ${this.friendHearts}   •   BONUS!`);

            this.tweens.add({ targets: [ this.youSprite, this.friendSprite ], y: 416, duration: 150, yoyo: true });
            this.sparks.explode(18, 160, 360);
            this.sparks.explode(18, 640, 360);

            this.floatReward(160, 295, '+50 ♥ GIFT BONUS!', '#4ade80');
            this.floatReward(640, 295, '+50 ♥ RECEIVED!', '#f472b6');

            if (this.autoLoop)
            {
                this.time.delayedCall(900, () =>
                {
                    if (this.autoLoop)
                    {
                        this.sendGift();
                    }
                });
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
