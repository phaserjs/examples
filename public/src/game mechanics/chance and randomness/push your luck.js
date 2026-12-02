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
        this.createRiskDiceTextures();

        this.add.text(400, 26, 'Push Your Luck', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top score cards: Safe Banked Score vs At-Risk Pot
        this.add.rectangle(210, 102, 316, 76, 0x0f172a, 0.9).setStrokeStyle(2, 0x22c55e);
        this.add.image(88, 102, 'match3', 'Match3_Icon_28').setDisplaySize(42, 42);
        this.add.text(122, 84, 'SAFE BANKED SCORE', { font: 'bold 12px Arial', fill: '#86efac' }).setOrigin(0, 0.5);
        this.banked = 120;
        this.bankText = this.add.text(122, 112, '120 G', { font: 'bold 28px Arial', fill: '#ffffff' }).setOrigin(0, 0.5);

        this.potBox = this.add.rectangle(590, 102, 316, 76, 0x1e1b4b, 0.92).setStrokeStyle(3, 0xfacc15);
        this.add.image(468, 102, 'match3', 'Match3_Icon_24').setDisplaySize(42, 42);
        this.add.text(502, 84, 'AT-RISK POT (LOSE ON 1!)', { font: 'bold 12px Arial', fill: '#fde047' }).setOrigin(0, 0.5);
        this.pot = 0;
        this.potText = this.add.text(502, 112, '+0 G  (1x)', { font: 'bold 26px Arial', fill: '#facc15' }).setOrigin(0, 0.5);

        //  Center streak tray
        const tray = this.add.graphics();
        tray.fillStyle(0x0f172a, 0.88);
        tray.fillRoundedRect(52, 162, 696, 264, 14);
        tray.lineStyle(2, 0x6366f1, 0.85);
        tray.strokeRoundedRect(52, 162, 696, 264, 14);

        this.streakHeader = this.add.text(400, 188, 'ROLL 2–6 TO GROW YOUR POT  |  ROLL RED 1 = BUST!', {
            font: 'bold 15px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Bust danger reference card on right edge of tray
        this.add.rectangle(664, 278, 118, 134, 0x450a0a, 0.65).setStrokeStyle(2, 0xef4444, 0.85);
        this.add.image(664, 260, 'riskDie1').setScale(0.76);
        this.add.text(664, 316, 'BUST: 1 in 6\n(16.7% risk)', {
            font: 'bold 12px Arial',
            fill: '#fca5a5',
            align: 'center'
        }).setOrigin(0.5);

        this.bannerText = this.add.text(400, 386, 'Keep pushing for a higher multiplier, or bank safely!', {
            font: 'bold 18px Arial',
            fill: '#fde047'
        }).setOrigin(0.5);

        this.diceLayer = this.add.container(0, 0);
        this.streak = [];
        this.busted = false;
        this.autoDemo = true;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 460,
            speed: { min: 70, max: 200 },
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Interactive Risk / Bank buttons
        this.pushBtn = this.makeButton(256, 484, 264, 48, 'PUSH LUCK — ROLL (SPACE)', 0xd97706, () =>
        {
            this.autoDemo = false;
            this.rollRiskDie();
        });

        this.bankBtn = this.makeButton(556, 484, 240, 48, 'BANK POT SAFELY (ENTER)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.bankPot();
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.rollRiskDie();
        });
        this.input.keyboard.on('keydown-ENTER', () =>
        {
            this.autoDemo = false;
            this.bankPot();
        });

        this.add.text(400, 566, 'SPACE to roll another die and boost multiplier  |  ENTER to bank your pot before rolling a red 1!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Pre-roll 4 safe dice right away so the escalating streak looks bold immediately!
        this.rollRiskDie(4, true);
        this.rollRiskDie(6, true);
        this.rollRiskDie(5, true);
        this.rollRiskDie(3, true);

        this.time.addEvent({
            delay: 1800,
            loop: true,
            callback: () =>
            {
                if (!this.autoDemo)
                {
                    return;
                }
                if (this.busted)
                {
                    this.resetRound();
                    this.rollRiskDie(Phaser.Math.RND.between(2, 6), false);
                }
                else if (this.streak.length >= 4)
                {
                    //  Demonstrate a dramatic bust on step 5 of auto-demo
                    this.rollRiskDie(1, false);
                }
                else
                {
                    this.rollRiskDie(undefined, false);
                }
            }
        });
    }

    createRiskDiceTextures ()
    {
        const pips = {
            1: [ [ 44, 44 ] ],
            2: [ [ 24, 24 ], [ 64, 64 ] ],
            3: [ [ 24, 24 ], [ 44, 44 ], [ 64, 64 ] ],
            4: [ [ 24, 24 ], [ 64, 24 ], [ 24, 64 ], [ 64, 64 ] ],
            5: [ [ 24, 24 ], [ 64, 24 ], [ 44, 44 ], [ 24, 64 ], [ 64, 64 ] ],
            6: [ [ 24, 20 ], [ 64, 20 ], [ 24, 44 ], [ 64, 44 ], [ 24, 68 ], [ 64, 68 ] ]
        };

        for (let n = 1; n <= 6; n++)
        {
            const g = this.make.graphics({ x: 0, y: 0, add: false });
            const isBust = n === 1;
            g.fillStyle(isBust ? 0x7f1d1d : 0xfef9ef, 1);
            g.fillRoundedRect(4, 4, 80, 80, 14);
            g.lineStyle(3, isBust ? 0xef4444 : 0xf59e0b, 1);
            g.strokeRoundedRect(4, 4, 80, 80, 14);

            g.fillStyle(isBust ? 0xfca5a5 : 0x1e293b, 1);
            for (const [ px, py ] of pips[n])
            {
                g.fillCircle(px, py, isBust ? 14 : 7.5);
            }

            g.generateTexture(`riskDie${n}`, 88, 88);
            g.destroy();
        }
    }

    makeButton (x, y, w, h, label, color, onClick)
    {
        const btn = this.add.rectangle(x, y, w, h, color)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });
        const txt = this.add.text(x, y, label, { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0.5);
        btn.on('pointerover', () => btn.setScale(1.04));
        btn.on('pointerout', () => btn.setScale(1));
        btn.on('pointerdown', onClick);
        return { btn, txt };
    }

    resetRound ()
    {
        this.diceLayer.removeAll(true);
        this.streak = [];
        this.pot = 0;
        this.busted = false;
        this.potBox.setStrokeStyle(3, 0xfacc15);
        this.updateHUD();
    }

    rollRiskDie (forcedVal, instant)
    {
        if (this.busted || this.streak.length >= 5)
        {
            this.resetRound();
        }

        const val = forcedVal || Phaser.Math.RND.between(1, 6);
        const idx = this.streak.length;
        const x = 122 + idx * 102;
        const y = 278;

        const die = this.add.image(x, y, `riskDie${val}`);
        const mult = 1 + idx * 0.5;
        const gain = val === 1 ? 0 : Math.round(val * 5 * mult);

        const tag = this.add.text(x, y + 60, val === 1 ? 'BUST!' : `+${gain} G`, {
            font: 'bold 15px Arial',
            fill: val === 1 ? '#f87171' : '#4ade80'
        }).setOrigin(0.5);

        this.diceLayer.add([ die, tag ]);
        this.streak.push(val);

        if (!instant)
        {
            die.setScale(0.2).setAngle(-25);
            this.tweens.add({
                targets: die,
                scale: 1,
                angle: 0,
                duration: 240,
                ease: 'Back.easeOut'
            });
        }

        if (val === 1)
        {
            this.busted = true;
            this.pot = 0;
            this.potBox.setStrokeStyle(3, 0xef4444);
            this.cameras.main.shake(180, 0.009);
            this.bannerText.setText('BUST! Rolled a 1 — entire unbanked pot lost!').setFill('#f87171');
        }
        else
        {
            this.pot += gain;
            if (!instant)
            {
                this.sparks.explode(10, x, y);
            }
            const nextMult = (1 + this.streak.length * 0.5).toFixed(1);
            this.bannerText.setText(`Streak ${this.streak.length}! Next roll pays ${nextMult}x — Push or Bank?`).setFill('#fde047');
        }

        this.updateHUD();
    }

    bankPot ()
    {
        if (this.pot <= 0 || this.busted)
        {
            return;
        }

        const saved = this.pot;
        this.banked += saved;
        this.sparks.explode(22, 210, 102);
        this.bannerText.setText(`BANKED +${saved} G SAFELY! Roll again to start a new streak.`).setFill('#4ade80');
        this.resetRound();
    }

    updateHUD ()
    {
        const mult = (1 + Math.max(0, this.streak.length - 1) * 0.5).toFixed(1);
        this.bankText.setText(`${this.banked} G`);
        this.potText.setText(this.busted ? 'BUST! (+0 G)' : `+${this.pot} G (${mult}x)`);
        this.potText.setFill(this.busted ? '#f87171' : '#facc15');
        this.bankBtn.txt.setText(this.pot > 0 ? `BANK +${this.pot} G (ENTER)` : 'BANK POT (ENTER)');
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
