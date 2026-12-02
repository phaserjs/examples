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

        this.add.text(400, 26, 'Gambling Minigames', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Slot machine symbols & multipliers
        this.symbols = [
            { key: '777', frame: 'Match3_Icon_27', mult: 10, label: '3x 777  = 10x' },
            { key: 'COIN', frame: 'Match3_Icon_28', mult: 5, label: '3x Coin = 5x' },
            { key: 'GEM', frame: 'Match3_Icon_19', mult: 4, label: '3x Gem  = 4x' },
            { key: 'CHERRY', frame: 'Match3_Icon_11', mult: 3, label: '3x Fruit = 3x' },
            { key: 'CLOVER', frame: 'Match3_Icon_30', mult: 2, label: '3x Luck = 2x' }
        ];

        //  Draw retro casino slot cabinet (left-center)
        const cab = this.add.graphics();
        cab.fillStyle(0x7c2d12, 1);
        cab.fillRoundedRect(54, 72, 404, 446, 18);
        cab.lineStyle(4, 0xfacc15, 1);
        cab.strokeRoundedRect(54, 72, 404, 446, 18);

        //  Marquee banner
        cab.fillStyle(0x1e1b4b, 1);
        cab.fillRoundedRect(78, 90, 356, 52, 10);
        cab.lineStyle(2, 0xfde047, 1);
        cab.strokeRoundedRect(78, 90, 356, 52, 10);

        this.add.text(256, 116, 'GOLD SAUCER SLOTS', {
            font: 'bold 22px Arial',
            fill: '#fde047',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Marquee bulbs
        this.bulbs = [];
        for (let i = 0; i < 11; i++)
        {
            const b = this.add.circle(78 + i * 35.6, 80, 4.5, i % 2 === 0 ? 0xfef08a : 0xf59e0b);
            this.bulbs.push(b);
        }

        //  3 recessed reel windows
        this.reels = [];
        const reelXs = [ 142, 256, 370 ];
        for (let i = 0; i < 3; i++)
        {
            const rx = reelXs[i];
            cab.fillStyle(0xf8fafc, 1);
            cab.fillRoundedRect(rx - 48, 166, 96, 178, 10);
            cab.lineStyle(3, 0x334155, 1);
            cab.strokeRoundedRect(rx - 48, 166, 96, 178, 10);

            const topSym = this.add.image(rx, 200, 'match3', this.symbols[(i + 1) % 5].frame).setDisplaySize(44, 44).setAlpha(0.45);
            const midSym = this.add.image(rx, 255, 'match3', this.symbols[0].frame).setDisplaySize(68, 68);
            const botSym = this.add.image(rx, 310, 'match3', this.symbols[(i + 2) % 5].frame).setDisplaySize(44, 44).setAlpha(0.45);

            this.reels.push({ x: rx, topSym, midSym, botSym, spinning: false, index: 0 });
        }

        //  Glowing center payline bar
        this.payline = this.add.rectangle(256, 255, 344, 6, 0xef4444, 0.45);

        //  LED payout banner & coin tray
        this.add.rectangle(256, 386, 356, 46, 0x0f172a, 0.96).setStrokeStyle(2, 0xf59e0b);
        this.statusText = this.add.text(256, 386, 'PULL LEVER OR PRESS SPACE!', {
            font: 'bold 16px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        cab.fillStyle(0x1e293b, 1);
        cab.fillRoundedRect(92, 434, 328, 62, 10);
        cab.lineStyle(2, 0x64748b, 1);
        cab.strokeRoundedRect(92, 434, 328, 62, 10);

        //  Clickable side lever
        this.leverArm = this.add.rectangle(472, 228, 12, 92, 0xcbd5e1).setOrigin(0.5, 1).setStrokeStyle(2, 0x475569);
        this.add.rectangle(466, 232, 20, 32, 0x64748b).setStrokeStyle(2, 0x1e293b);
        this.leverKnob = this.add.circle(472, 134, 18, 0xef4444)
            .setStrokeStyle(3, 0xfca5a5)
            .setInteractive({ useHandCursor: true });

        this.leverKnob.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.spin();
        });

        //  Right side panel: Credits, Bet selector, and Paytable
        cab.fillStyle(0x0f172a, 0.92);
        cab.fillRoundedRect(510, 74, 248, 444, 12);
        cab.lineStyle(2, 0xfacc15, 0.8);
        cab.strokeRoundedRect(510, 74, 248, 444, 12);

        this.credits = 250;
        this.bet = 25;
        this.add.text(634, 98, 'CREDITS', { font: 'bold 12px Arial', fill: '#94a3b8' }).setOrigin(0.5);
        this.creditsText = this.add.text(634, 126, '250 G', { font: 'bold 28px Arial', fill: '#facc15' }).setOrigin(0.5);

        this.betText = this.add.text(634, 168, 'BET: 25 G', { font: 'bold 16px Arial', fill: '#38bdf8' }).setOrigin(0.5);
        this.makeButton(564, 204, 86, 30, 'BET -', 0x475569, () =>
        {
            this.autoDemo = false;
            this.bet = Math.max(10, this.bet - 15);
            this.betText.setText(`BET: ${this.bet} G`);
        });
        this.makeButton(704, 204, 86, 30, 'BET +', 0x475569, () =>
        {
            this.autoDemo = false;
            this.bet = Math.min(55, this.bet + 15);
            this.betText.setText(`BET: ${this.bet} G`);
        });

        //  Visual paytable
        this.add.text(634, 244, 'PAYTABLE', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);
        this.symbols.forEach((s, i) =>
        {
            const py = 276 + i * 32;
            this.add.image(550, py, 'match3', s.frame).setDisplaySize(24, 24);
            this.add.text(574, py, s.label, { font: 'bold 14px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);
        });

        this.makeButton(634, 466, 208, 46, 'SPIN (SPACE)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.spin();
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 500,
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.coins = [];
        this.spinning = false;
        this.autoDemo = true;
        this.bulbTick = 0;

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.spin();
        });

        this.add.text(400, 566, 'Click red Lever or press SPACE to spin  |  Adjust Bet and chase the 10x Triple 777 Jackpot!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Fast initial spin landing on Triple 777 by ~520ms for an eye-catching jackpot thumbnail!
        this.spin([ 0, 0, 0 ]);

        this.time.addEvent({
            delay: 3000,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo && !this.spinning)
                {
                    this.spin();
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

    spin (forcedResults)
    {
        if (this.spinning)
        {
            return;
        }
        if (this.credits < this.bet)
        {
            this.credits = 200;
        }

        this.spinning = true;
        this.credits -= this.bet;
        this.creditsText.setText(`${this.credits} G`);
        this.statusText.setText('SPINNING... GOOD LUCK!').setFill('#93c5fd');

        //  Pull lever animation
        this.tweens.add({ targets: this.leverKnob, y: 290, duration: 140, yoyo: true, ease: 'Quad.easeInOut' });
        this.tweens.add({ targets: this.leverArm, scaleY: -0.7, duration: 140, yoyo: true, ease: 'Quad.easeInOut' });

        const targets = forcedResults || [
            Phaser.Math.RND.between(0, this.symbols.length - 1),
            Phaser.Math.RND.between(0, this.symbols.length - 1),
            Phaser.Math.RND.between(0, this.symbols.length - 1)
        ];

        const stopTimes = forcedResults ? [ 190, 320, 450 ] : [ 450, 780, 1120 ];

        this.reels.forEach((reel, i) =>
        {
            reel.spinning = true;
            this.time.delayedCall(stopTimes[i], () =>
            {
                reel.spinning = false;
                this.setReelSymbol(reel, targets[i]);
                this.tweens.add({ targets: reel.midSym, y: { from: 242, to: 255 }, duration: 130, ease: 'Bounce.easeOut' });

                if (i === 2)
                {
                    this.evaluateSpin(targets);
                }
            });
        });
    }

    setReelSymbol (reel, idx)
    {
        const len = this.symbols.length;
        reel.index = idx;
        reel.topSym.setFrame(this.symbols[(idx + len - 1) % len].frame);
        reel.midSym.setFrame(this.symbols[idx].frame);
        reel.botSym.setFrame(this.symbols[(idx + 1) % len].frame);
    }

    evaluateSpin (targets)
    {
        this.spinning = false;
        const [ a, b, c ] = targets;

        if (a === b && b === c)
        {
            const sym = this.symbols[a];
            const win = this.bet * sym.mult;
            this.credits += win;
            this.creditsText.setText(`${this.credits} G`);
            this.statusText.setText(`JACKPOT! 3x ${sym.key}  +${win} G!`).setFill('#facc15');
            this.sparks.explode(26, 256, 255);
            this.spawnCoins(12);
        }
        else if (a === b || b === c || a === c)
        {
            const win = Math.round(this.bet * 1.5);
            this.credits += win;
            this.creditsText.setText(`${this.credits} G`);
            this.statusText.setText(`PAIR MATCH!  +${win} G`).setFill('#4ade80');
            this.sparks.explode(12, 256, 255);
            this.spawnCoins(5);
        }
        else
        {
            this.statusText.setText('NO MATCH — SPIN AGAIN!').setFill('#94a3b8');
        }
    }

    spawnCoins (count)
    {
        for (let i = 0; i < count; i++)
        {
            const coin = this.add.image(
                Phaser.Math.RND.between(130, 380),
                466,
                'match3',
                'Match3_Icon_28'
            ).setDisplaySize(28, 28);

            this.coins.push({
                sprite: coin,
                vx: Phaser.Math.RND.between(-90, 90),
                vy: Phaser.Math.RND.between(-230, -140),
                life: 1.4
            });
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Blink marquee lights
        this.bulbTick += dt;
        if (this.bulbTick > 0.25)
        {
            this.bulbTick = 0;
            const phase = Math.floor(time / 250) % 2;
            this.bulbs.forEach((b, i) => b.setFillStyle((i + phase) % 2 === 0 ? 0xfef08a : 0xd97706));
        }

        //  Cycle spinning reels rapidly
        for (const reel of this.reels)
        {
            if (reel.spinning)
            {
                this.setReelSymbol(reel, (reel.index + 1) % this.symbols.length);
            }
        }

        //  Animate bouncing win coins
        for (let i = this.coins.length - 1; i >= 0; i--)
        {
            const c = this.coins[i];
            c.vy += 560 * dt;
            c.sprite.x += c.vx * dt;
            c.sprite.y += c.vy * dt;
            if (c.sprite.y > 474)
            {
                c.sprite.y = 474;
                c.vy *= -0.5;
            }
            c.life -= dt;
            if (c.life <= 0)
            {
                c.sprite.destroy();
                this.coins.splice(i, 1);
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
