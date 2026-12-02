class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Stage floor behind the arcade Continue overlay
        this.add.rectangle(400, 495, 800, 210, 0x141322, 0.94);
        this.add.rectangle(400, 392, 800, 4, 0x6366f1);

        //  Title
        this.add.text(400, 26, 'Continues & Credits', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Paused battle scene showing exact spot where hero fell
        this.hero = this.add.image(240, 392, 'monsters', 'hero-warrior').setOrigin(0.5, 1).setScale(0.76);
        this.boss = this.add.image(580, 392, 'monsters', 'ogre').setOrigin(0.5, 1).setScale(0.86).setFlipX(true);

        //  Top-left credits counter
        this.add.rectangle(135, 82, 224, 44, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15, 0.75);
        this.creditsText = this.add.text(135, 82, 'CREDITS: 2   |   CONT: 2', {
            font: 'bold 15px Courier',
            fill: '#fde047'
        }).setOrigin(0.5);

        //  Particles for coin insert & instant revive
        this.goldSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 90, max: 240 },
            lifespan: 550,
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.reviveSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'green', 'white' ],
            speed: { min: 80, max: 260 },
            lifespan: 600,
            scale: { start: 0.5, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Center Arcade CONTINUE? overlay
        this.overlayDim = this.add.rectangle(400, 300, 800, 600, 0x050816, 0.48);
        this.continuePanel = this.add.container(400, 240);

        const panelBg = this.add.rectangle(0, 0, 350, 210, 0x0f172a, 0.94).setStrokeStyle(3, 0xf59e0b);
        this.panelHeader = this.add.text(0, -72, 'CONTINUE?', {
            font: 'bold 34px Courier',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.countdownText = this.add.text(0, 4, '9', {
            font: 'bold 84px Courier',
            fill: '#f87171',
            stroke: '#450a0a',
            strokeThickness: 6
        }).setOrigin(0.5);
        this.panelSub = this.add.text(0, 74, 'INSERT COIN TO RESUME HERE', {
            font: 'bold 14px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);
        this.continuePanel.add([ panelBg, this.panelHeader, this.countdownText, this.panelSub ]);

        this.ringGfx = this.add.graphics();

        //  Arcade Coin Slot unit (bottom-right)
        this.add.rectangle(668, 468, 196, 114, 0x1e293b, 0.95).setStrokeStyle(2, 0x94a3b8);
        this.add.text(668, 424, 'ARCADE COIN SLOT', { font: 'bold 12px Courier', fill: '#cbd5e1' }).setOrigin(0.5);
        this.add.rectangle(668, 484, 72, 14, 0x020617).setStrokeStyle(2, 0xf59e0b);
        this.add.text(668, 508, '25¢  INSERT COIN', { font: 'bold 13px Arial', fill: '#facc15' }).setOrigin(0.5);

        //  Animated golden coin hovering cleanly above slot
        this.coinGfx = this.add.container(668, 456);
        const coinOuter = this.add.circle(0, 0, 16, 0xfacc15).setStrokeStyle(3, 0xb45309);
        const coinLabel = this.add.text(0, 0, '$', { font: 'bold 18px Arial', fill: '#78350f' }).setOrigin(0.5);
        this.coinGfx.add([ coinOuter, coinLabel ]);

        //  Interactive Buttons
        this.insertBtn = this.makeButton(180, 464, 210, 46, 'INSERT COIN / CONTINUE', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.spendCreditToContinue();
        });
        this.koBtn = this.makeButton(420, 464, 170, 46, 'TAKE FATAL HIT', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.triggerKnockout();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.spendCreditToContinue();
        });
        this.input.keyboard.on('keydown-C', () =>
        {
            this.autoDemo = false;
            this.spendCreditToContinue();
        });
        this.input.keyboard.on('keydown-K', () =>
        {
            this.autoDemo = false;
            this.triggerKnockout();
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'SPACE / C or Click INSERT COIN to spend a credit and resume in place  |  K to test Knockout', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.credits = 2;
        this.state = 'continue';
        this.countdown = 9.0;
        this.autoDemo = true;
        this.autoTimer = 0;

        //  Start knocked out so the iconic CONTINUE? countdown & coin slot are live right away
        this.triggerKnockout();
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const bg = this.add.rectangle(x, y, w, h, color, 0.9)
            .setStrokeStyle(2, 0xffffff, 0.65)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', onClick);
        return bg;
    }

    triggerKnockout ()
    {
        this.state = 'continue';
        this.countdown = 8.6;
        this.autoTimer = 0;
        this.hero.setAngle(-82).setY(398).setTint(0x94a3b8);
        this.overlayDim.setVisible(true);
        this.continuePanel.setVisible(true);
        this.panelHeader.setText('CONTINUE?').setColor('#ffffff');
        this.panelSub.setText('INSERT COIN TO RESUME HERE').setColor('#fde047');
        this.coinGfx.setVisible(true).setY(456).setAlpha(1);
    }

    spendCreditToContinue ()
    {
        if (this.state === 'playing')
        {
            this.credits = Math.min(9, this.credits + 1);
            this.goldSparks.explode(14, 668, 468);
            this.updateCreditsLabel();
            return;
        }

        //  Allow inserting a fresh coin even if credits reached 0
        if (this.credits <= 0)
        {
            this.credits = 1;
        }
        this.credits--;
        this.updateCreditsLabel();

        //  Animate coin dropping into the illuminated coin slot
        this.coinGfx.setVisible(true).setY(428).setAlpha(1);
        this.tweens.add({
            targets: this.coinGfx,
            y: 472,
            alpha: 0,
            duration: 280,
            ease: 'Quad.easeIn',
            onComplete: () =>
            {
                this.goldSparks.explode(20, 668, 468);
                this.resumeBattle();
            }
        });
    }

    resumeBattle ()
    {
        this.state = 'playing';
        this.autoTimer = 0;
        this.overlayDim.setVisible(false);
        this.continuePanel.setVisible(false);
        this.ringGfx.clear();

        //  Revive hero right where they fell with full energy!
        this.hero.setAngle(0).setY(392).clearTint();
        this.reviveSparks.explode(28, this.hero.x, this.hero.y - 60);
        this.tweens.add({ targets: this.hero, alpha: { from: 0.35, to: 1 }, duration: 110, repeat: 5, yoyo: true });

        const banner = this.add.text(400, 155, 'CREDIT ACCEPTED — RESUMING BATTLE!', {
            font: 'bold 24px Courier',
            fill: '#4ade80',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        this.tweens.add({ targets: banner, y: 120, alpha: 0, duration: 1300, onComplete: () => banner.destroy() });
    }

    updateCreditsLabel ()
    {
        this.creditsText.setText(`CREDITS: ${this.credits}   |   CONT: ${this.credits}`);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.autoTimer += dt;

        if (this.state === 'continue')
        {
            this.countdown = Math.max(0, this.countdown - dt * 1.15);
            const num = Math.ceil(this.countdown);
            this.countdownText.setText(String(num));
            this.countdownText.setColor(num <= 3 ? '#ef4444' : '#fb923c');

            //  Bob coin cleanly above slot inviting insertion
            if (!this.tweens.isTweening(this.coinGfx))
            {
                this.coinGfx.y = 456 + Math.sin(time * 0.008) * 7;
            }

            //  Radial countdown arc around number
            const frac = this.countdown - Math.floor(this.countdown);
            this.ringGfx.clear();
            this.ringGfx.lineStyle(5, num <= 3 ? 0xef4444 : 0xf59e0b, 0.85);
            this.ringGfx.beginPath();
            this.ringGfx.arc(400, 244, 52, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
            this.ringGfx.strokePath();

            if (this.countdown <= 0)
            {
                this.state = 'gameover';
                this.panelHeader.setText('GAME OVER').setColor('#f87171');
                this.countdownText.setText('0');
                this.panelSub.setText('PRESS SPACE TO INSERT COIN & RESTART').setColor('#38bdf8');
                this.ringGfx.clear();
            }

            //  Auto-demo lets viewer read CONTINUE? 8..7, then drops coin at 2.4s
            if (this.autoDemo && this.autoTimer > 2.4)
            {
                this.autoTimer = 0;
                this.spendCreditToContinue();
            }
        }
        else if (this.state === 'playing')
        {
            //  Active battle bob
            this.hero.x = 240 + Math.sin(time * 0.006) * 18;
            this.boss.x = 580 - Math.sin(time * 0.005) * 20;

            if (this.autoDemo && this.autoTimer > 2.2)
            {
                if (this.credits === 0)
                {
                    this.credits = 2;
                    this.updateCreditsLabel();
                }
                this.triggerKnockout();
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e0b1f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
