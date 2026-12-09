//  MathMan
//  Inspired by "MathMan" by Andy Hayes (translated for Atari by Charles Brannon),
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 4, pp. 105-108.
//  Reimagined in Phaser 4 with SDF chalkboard, clickable keypad, and 6 cheering/fleeing mascot friends.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.friendColors = [ 0x38bdf8, 0x4ade80, 0xfacc15, 0xf472b6, 0xa78bfa, 0xfb923c ];
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.demoTimer = 700;

        this.bgGraphics = this.add.graphics().setDepth(0);
        this.stageGraphics = this.add.graphics().setDepth(6);
        this.fxGraphics = this.add.graphics().setDepth(16);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'blue', 'white' ],
            lifespan: { min: 450, max: 900 },
            speed: { min: 70, max: 240 },
            gravityY: 220,
            scale: { start: 0.42, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(22);

        this.drawBackdrop();
        this.buildHudAndKeypad();
        this.setupInput();
        this.resetGame(true);
    }

    drawBackdrop ()
    {
        const g = this.bgGraphics;

        //  Game-show studio gradient
        g.fillLinearGradient(0, 0, 0, 600, [ 0x171b36, 0x0b0e1f ]);
        g.fillRect(0, 0, 800, 600);

        //  Slate chalkboard frame (left)
        g.fillLinearGradient(52, 76, 52, 336, [ 0x164234, 0x0b241c ]);
        g.fillRoundedRect(52, 76, 424, 260, 14);
        g.lineStyle(5, 0xb47b44, 1);
        g.strokeRoundedRect(52, 76, 424, 260, 14);
        g.lineStyle(1.5, 0xfde68a, 0.35);
        g.strokeRoundedRect(60, 84, 408, 244, 10);

        //  Keypad console housing (right)
        g.fillLinearGradient(504, 76, 504, 336, [ 0x1e293b, 0x0f172a ]);
        g.fillRoundedRect(504, 76, 244, 260, 14);
        g.lineStyle(2, 0x38bdf8, 0.65);
        g.strokeRoundedRect(504, 76, 244, 260, 14);

        //  Spotlight stage below for the 6 friends
        g.fillRadialGradient(400, 448, 30, 360, [ 0x31366e, 0x131732 ]);
        g.fillRoundedRect(52, 358, 696, 176, 16);
        g.lineStyle(2, 0x6366f1, 0.6);
        g.strokeRoundedRect(52, 358, 696, 176, 16);

        //  Wooden stage floor deck
        g.fillLinearGradient(52, 486, 52, 534, [ 0x5c3723, 0x2a180f ]);
        g.fillRoundedRect(54, 486, 692, 46, { tl: 0, tr: 0, bl: 14, br: 14 });
        g.lineStyle(2, 0xf59e0b, 0.5);
        g.lineBetween(54, 486, 746, 486);
    }

    buildHudAndKeypad ()
    {
        this.add.text(400, 24, 'MATHMAN', {
            fontFamily: 'monospace',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5).setDepth(20);

        this.levelText = this.add.text(52, 22, 'LEVEL 1  (1/10)', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setDepth(20);

        this.scoreText = this.add.text(748, 22, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#6ee7b7'
        }).setOrigin(1, 0).setDepth(20);

        this.modeBadge = this.add.text(400, 50, 'AUTO DEMO (TYPE OR CLICK KEYS TO PLAY)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a5b4fc'
        }).setOrigin(0.5).setDepth(20);

        //  Chalkboard equation texts
        this.topNumText = this.add.text(295, 112, '6', {
            fontFamily: 'monospace',
            fontSize: '42px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(1, 0).setDepth(15);

        this.botNumText = this.add.text(295, 162, '×  4', {
            fontFamily: 'monospace',
            fontSize: '42px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(1, 0).setDepth(15);

        const chalkLine = this.add.graphics().setDepth(15);
        chalkLine.lineStyle(4, 0xf8fafc, 0.9);
        chalkLine.lineBetween(176, 214, 306, 214);

        this.answerText = this.add.text(295, 226, '_', {
            fontFamily: 'monospace',
            fontSize: '44px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(1, 0).setDepth(15);

        this.feedbackText = this.add.text(264, 294, 'SOLVE TO MAKE YOUR FRIENDS CHEER!', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#a7f3d0'
        }).setOrigin(0.5).setDepth(15);

        this.friendsCountText = this.add.text(400, 374, 'FRIENDS CHEERING: 6 / 6', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(15);

        //  Clickable numeric keypad (0-9, CLR, GO)
        const keys = [
            '7', '8', '9',
            '4', '5', '6',
            '1', '2', '3',
            'CLR', '0', 'GO'
        ];

        const btnW = 68;
        const btnH = 52;
        const gap = 8;
        const startX = 522;
        const startY = 92;

        for (let i = 0; i < keys.length; i++)
        {
            const col = i % 3;
            const row = Math.floor(i / 3);
            const bx = startX + col * (btnW + gap);
            const by = startY + row * (btnH + gap);
            const label = keys[i];

            const bg = this.add.graphics().setDepth(12);
            const c1 = label === 'GO' ? 0x16a34a : (label === 'CLR' ? 0xdc2626 : 0x334155);
            const c2 = label === 'GO' ? 0x15803d : (label === 'CLR' ? 0x991b1b : 0x1e293b);

            const drawBtn = (lit) =>
            {
                bg.clear();
                bg.fillLinearGradient(bx, by, bx, by + btnH, [ lit ? 0x64748b : c1, c2 ]);
                bg.fillRoundedRect(bx, by, btnW, btnH, 9);
                bg.lineStyle(1.5, 0xffffff, lit ? 0.85 : 0.35);
                bg.strokeRoundedRect(bx, by, btnW, btnH, 9);
            };
            drawBtn(false);

            this.add.text(bx + btnW * 0.5, by + btnH * 0.5, label, {
                fontFamily: 'monospace',
                fontSize: label.length > 1 ? '16px' : '22px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5).setDepth(14);

            const hit = this.add.rectangle(bx + btnW * 0.5, by + btnH * 0.5, btnW, btnH, 0x000000, 0)
                .setInteractive({ useHandCursor: true })
                .setDepth(16);

            hit.on('pointerover', () => drawBtn(true));
            hit.on('pointerout', () => drawBtn(false));
            hit.on('pointerdown', () =>
            {
                this.claimControl();
                if (label === 'CLR')
                {
                    this.clearInput();
                }
                else if (label === 'GO')
                {
                    this.submitAnswer();
                }
                else
                {
                    this.appendDigit(label);
                }
            });
        }

        this.add.text(400, 568, 'Type answer with 0-9 (or click keypad)  •  ENTER / GO to submit  •  10 right = Level Up  •  R restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(20);
    }

    setupInput ()
    {
        const digitNames = [ 'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE' ];
        const padNames = [ 'NUMPAD_ZERO', 'NUMPAD_ONE', 'NUMPAD_TWO', 'NUMPAD_THREE', 'NUMPAD_FOUR', 'NUMPAD_FIVE', 'NUMPAD_SIX', 'NUMPAD_SEVEN', 'NUMPAD_EIGHT', 'NUMPAD_NINE' ];

        for (let d = 0; d < 10; d++)
        {
            const digitStr = String(d);
            this.input.keyboard.addKey(digitNames[d]).on('down', () =>
            {
                this.claimControl();
                this.appendDigit(digitStr);
            });
            this.input.keyboard.addKey(padNames[d]).on('down', () =>
            {
                this.claimControl();
                this.appendDigit(digitStr);
            });
        }

        this.input.keyboard.addKey('BACKSPACE').on('down', () =>
        {
            this.claimControl();
            if (!this.busy && !this.gameOver)
            {
                this.typed = this.typed.slice(0, -1);
                this.refreshBoard();
            }
        });

        this.input.keyboard.addKey('ENTER').on('down', () =>
        {
            this.claimControl();
            if (this.gameOver)
            {
                this.resetGame(false);
            }
            else
            {
                this.submitAnswer();
            }
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            this.claimControl();
            if (this.gameOver)
            {
                this.resetGame(false);
            }
            else
            {
                this.submitAnswer();
            }
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.resetGame(false);
        });
    }

    claimControl ()
    {
        if (this.demoMode)
        {
            this.resetGame(false);
        }
    }

    resetGame (asDemo)
    {
        this.demoMode = asDemo;
        this.level = 1;
        this.turn = 0;
        this.score = 0;
        this.typed = '';
        this.busy = false;
        this.gameOver = false;
        this.cheerTimer = 0;
        this.zapTimer = 0;

        //  Initialize the 6 little mascot friends on the stage
        this.friends = [];
        for (let i = 0; i < 6; i++)
        {
            this.friends.push({
                id: i,
                x: 165 + i * 94,
                y: 478,
                color: this.friendColors[i],
                state: 'idle',
                phase: i * 0.7,
                jumpY: 0
            });
        }

        this.nextProblem();
    }

    nextProblem ()
    {
        const remaining = this.friends.filter(f => f.state === 'idle' || f.state === 'cheer').length;
        if (remaining <= 0)
        {
            this.gameOver = true;
            this.feedbackText.setText('ALL 6 FRIENDS FLED! SCORE: ' + this.score + ' — PRESS R').setColor('#f87171');
            this.refreshBoard();
            return;
        }

        if (this.turn >= 10)
        {
            this.level++;
            this.turn = 0;
            this.particles.explode(40, 400, 400);
            this.feedbackText.setText('LEVEL UP! WELCOME TO LEVEL ' + this.level + '!').setColor('#fde047');
        }
        else
        {
            this.feedbackText.setText('SOLVE TO MAKE YOUR FRIENDS CHEER!').setColor('#a7f3d0');
        }

        this.turn++;
        //  Exact original difficulty ramp: B = 1..LV*2, C = 1..9
        this.numB = Phaser.Math.Between(1, this.level * 2 + 2);
        this.numC = Phaser.Math.Between(1, 9);
        this.typed = '';
        this.busy = false;
        this.demoTargetStr = String(this.numB * this.numC);
        this.demoCharIdx = 0;
        this.demoTimer = 520;
        this.refreshBoard();
    }

    appendDigit (d)
    {
        if (this.busy || this.gameOver || this.typed.length >= 4)
        {
            return;
        }
        this.typed += d;
        this.refreshBoard();
    }

    clearInput ()
    {
        if (this.busy || this.gameOver)
        {
            return;
        }
        this.typed = '';
        this.refreshBoard();
    }

    submitAnswer ()
    {
        if (this.busy || this.gameOver || this.typed.length === 0)
        {
            return;
        }

        this.busy = true;
        const guess = parseInt(this.typed, 10);
        const answer = this.numB * this.numC;

        if (guess === answer)
        {
            const pts = 5 * this.level;
            this.score += pts;
            this.cheerTimer = 1100;
            this.feedbackText.setText('CORRECT! +' + pts + ' PTS — HOORAY!').setColor('#4ade80');

            for (let i = 0; i < this.friends.length; i++)
            {
                if (this.friends[i].state === 'idle')
                {
                    this.friends[i].state = 'cheer';
                }
            }

            this.particles.explode(26, 264, 240);
            this.particles.explode(22, 400, 420);
            this.refreshBoard();

            this.time.delayedCall(1100, () =>
            {
                for (let i = 0; i < this.friends.length; i++)
                {
                    if (this.friends[i].state === 'cheer')
                    {
                        this.friends[i].state = 'idle';
                    }
                }
                this.nextProblem();
            });
        }
        else
        {
            //  Faithful wrong-answer zap + rightmost friend panicking and sprinting away in shame!
            this.zapTimer = 550;
            this.feedbackText.setText('OOPS! ' + this.numB + ' × ' + this.numC + ' = ' + answer + ' — A FRIEND FLEES!').setColor('#fb7185');
            this.particles.explode(20, 264, 245);

            //  Find rightmost active friend to flee
            let runner = null;
            for (let i = this.friends.length - 1; i >= 0; i--)
            {
                if (this.friends[i].state === 'idle')
                {
                    runner = this.friends[i];
                    break;
                }
            }

            if (runner)
            {
                runner.state = 'flee';
            }

            this.refreshBoard();

            this.time.delayedCall(1650, () =>
            {
                if (runner)
                {
                    runner.state = 'gone';
                }
                this.nextProblem();
            });
        }
    }

    refreshBoard ()
    {
        const activeFriends = this.friends.filter(f => f.state === 'idle' || f.state === 'cheer').length;
        this.levelText.setText('LEVEL ' + this.level + '  (' + this.turn + '/10)');
        this.scoreText.setText('SCORE: ' + this.score);
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (TYPE OR CLICK KEYS TO PLAY)' : 'MULTIPLICATION CHALLENGE');
        this.topNumText.setText(String(this.numB));
        this.botNumText.setText('×  ' + this.numC);
        this.answerText.setText(this.typed.length > 0 ? this.typed : '_');
        this.friendsCountText.setText('FRIENDS ON STAGE: ' + activeFriends + ' / 6');
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 40) / 1000;

        if (this.zapTimer > 0)
        {
            this.zapTimer -= delta;
        }

        //  Auto-demo smoothly types each digit and submits
        if (this.demoMode && !this.busy && !this.gameOver)
        {
            this.demoTimer -= delta;
            if (this.demoTimer <= 0)
            {
                if (this.demoCharIdx < this.demoTargetStr.length)
                {
                    this.typed += this.demoTargetStr[this.demoCharIdx];
                    this.demoCharIdx++;
                    this.refreshBoard();
                    this.demoTimer = 340;
                }
                else
                {
                    this.submitAnswer();
                }
            }
        }

        //  Animate all mascot friends
        for (let i = 0; i < this.friends.length; i++)
        {
            const f = this.friends[i];
            if (f.state === 'flee')
            {
                f.x += 270 * dt;
                f.jumpY = Math.abs(Math.sin(time * 0.028)) * 12;
            }
            else if (f.state === 'cheer')
            {
                f.jumpY = Math.abs(Math.sin(time * 0.018 + f.phase)) * 32;
            }
            else if (f.state === 'idle')
            {
                f.jumpY = Math.sin(time * 0.004 + f.phase) * 3;
            }
        }

        this.renderFriends(time);
    }

    renderFriends (time)
    {
        const g = this.stageGraphics;
        const fx = this.fxGraphics;
        g.clear();
        fx.clear();

        for (let i = 0; i < this.friends.length; i++)
        {
            const f = this.friends[i];
            if (f.state === 'gone' || f.x > 765)
            {
                continue;
            }

            const cx = f.x;
            const cy = f.y - f.jumpY;

            //  Ground shadow
            g.fillStyle(0x090b16, 0.45);
            g.fillEllipse(cx, 488, 36 - f.jumpY * 0.35, 10);

            //  Legs
            const legSwing = f.state === 'flee' ? Math.sin(time * 0.032) * 11 : 0;
            g.lineStyle(4, 0xf8fafc, 1);
            g.lineBetween(cx - 6, cy - 12, cx - 8 - legSwing, cy + 8);
            g.lineBetween(cx + 6, cy - 12, cx + 8 + legSwing, cy + 8);

            //  Arms (raised high when cheering or panicking!)
            const armUp = f.state === 'cheer' || f.state === 'flee';
            const armWave = armUp ? Math.sin(time * 0.025 + f.phase) * 8 : 0;
            g.lineStyle(4, f.color, 1);
            g.lineBetween(cx - 13, cy - 28, cx - 24, armUp ? cy - 50 + armWave : cy - 18);
            g.lineBetween(cx + 13, cy - 28, cx + 24, armUp ? cy - 50 - armWave : cy - 18);

            //  Body capsule
            g.fillRadialGradient(cx - 4, cy - 30, 3, 20, [ 0xffffff, f.color ]);
            g.fillRoundedRect(cx - 14, cy - 40, 28, 30, 10);

            //  Head
            g.fillRadialGradient(cx - 3, cy - 55, 2, 15, [ 0xfffbeb, 0xfde68a ]);
            g.fillCircle(cx, cy - 52, 13);

            //  Expressive face
            g.fillStyle(0x0f172a, 1);
            g.fillCircle(cx - 4, cy - 54, 2.2);
            g.fillCircle(cx + 4, cy - 54, 2.2);

            if (f.state === 'flee')
            {
                //  Panicked O-mouth & sweat drop
                g.fillCircle(cx, cy - 46, 3.5);
                g.fillStyle(0x38bdf8, 0.9);
                g.fillCircle(cx - 16, cy - 60, 3);
            }
            else if (f.state === 'cheer')
            {
                //  Big happy smile
                g.lineStyle(2.5, 0x0f172a, 1);
                g.beginPath();
                g.arc(cx, cy - 49, 5.5, 0.15, Math.PI - 0.15);
                g.strokePath();
            }
            else
            {
                g.lineStyle(2, 0x0f172a, 1);
                g.beginPath();
                g.arc(cx, cy - 49, 4, 0.25, Math.PI - 0.25);
                g.strokePath();
            }
        }

        //  Wrong-answer zap beam (homage to lines 1000-1060 of the Atari listing!)
        if (this.zapTimer > 0)
        {
            fx.lineStyle(5, 0xf43f5e, 0.9);
            fx.beginPath();
            fx.moveTo(264, 82);
            fx.lineTo(246, 135);
            fx.lineTo(282, 185);
            fx.lineTo(264, 245);
            fx.strokePath();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1226',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
