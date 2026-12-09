//  Total Recall
//  Inspired by "Total Recall" by Tina Halcomb,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 4, pp. 120-126.
//  Reimagined in Phaser 4 with Sky + SkyStars, 4 glowing SDF neon monolith bars (V B N M), and classic sassy ranks.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.maxSteps = 32;
        this.bars = [
            { key: 'V', alt: 'ONE', label: 'V', x: 175, baseCol: 0x92400e, litCol: 0xfacc15, freq: 523.25 },
            { key: 'B', alt: 'TWO', label: 'B', x: 325, baseCol: 0x065f46, litCol: 0x34d399, freq: 440.00 },
            { key: 'N', alt: 'THREE', label: 'N', x: 475, baseCol: 0x831843, litCol: 0xf472b6, freq: 329.63 },
            { key: 'M', alt: 'FOUR', label: 'M', x: 625, baseCol: 0x164e63, litCol: 0x38bdf8, freq: 261.63 }
        ];
    }

    create ()
    {
        this.audioEnabled = false;
        this.audioCtx = null;
        this.demoMode = true;
        this.bestScore = 0;
        this.barGlow = [ 0, 0, 0, 0 ];
        this.ripples = [];

        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            this.sky = this.add.sky([ 0x070815, 0x111530, 0x191d42, 0x0b0d1c ]).setBandHeight(160).setDepth(0);
            this.sky.addStars({ count: 140, is3D: false });
        }

        this.barGraphics = this.add.graphics().setDepth(8);
        this.fxGraphics = this.add.graphics().setDepth(14);
        this.progressGraphics = this.add.graphics().setDepth(18);

        this.buildHudAndHits();
        this.setupInput();
        this.startNewRun(true);
    }

    buildHudAndHits ()
    {
        this.add.text(400, 24, 'TOTAL RECALL', {
            fontFamily: 'monospace',
            fontSize: '26px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5).setDepth(25);

        this.roundText = this.add.text(30, 18, 'ROUND: 1 / 32', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setDepth(25);

        this.bestText = this.add.text(30, 40, 'BEST: 0', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#cbd5e1'
        }).setDepth(25);

        this.audioBtn = this.add.text(770, 18, 'SOUND: OFF [S]', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#1e293bcc',
            padding: { x: 8, y: 4 }
        }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(25);

        this.audioBtn.on('pointerdown', () => this.toggleAudio());

        this.modeBadge = this.add.text(770, 45, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#f472b6'
        }).setOrigin(1, 0).setDepth(25);

        this.statusText = this.add.text(400, 56, 'WATCH THE SEQUENCE...', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5, 0).setDepth(25);

        //  Interactive click hitboxes and keycap badges for all 4 monolith bars
        for (let i = 0; i < 4; i++)
        {
            const b = this.bars[i];
            this.add.text(b.x, 476, b.label, {
                fontFamily: 'monospace',
                fontSize: '26px',
                fontStyle: 'bold',
                color: '#ffffff'
            }).setOrigin(0.5).setDepth(22);

            const hit = this.add.rectangle(b.x, 305, 118, 370, 0x000000, 0)
                .setInteractive({ useHandCursor: true })
                .setDepth(24);

            hit.on('pointerdown', () =>
            {
                if (this.demoMode)
                {
                    this.startNewRun(false);
                    return;
                }
                if (this.phase === 'gameover')
                {
                    this.startNewRun(false);
                    return;
                }
                this.handlePlayerPress(i);
            });
        }

        this.quipBanner = this.add.text(400, 295, '', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#090d1dee',
            padding: { x: 20, y: 14 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 570, 'Keys V, B, N, M (or 1-4 / Click bars) to repeat sequence  •  S toggle sound  •  R restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(25);
    }

    setupInput ()
    {
        for (let i = 0; i < 4; i++)
        {
            const idx = i;
            const onPress = () =>
            {
                if (this.demoMode)
                {
                    this.startNewRun(false);
                    return;
                }
                if (this.phase === 'gameover')
                {
                    this.startNewRun(false);
                    return;
                }
                this.handlePlayerPress(idx);
            };

            this.input.keyboard.addKey(this.bars[i].key).on('down', onPress);
            this.input.keyboard.addKey(this.bars[i].alt).on('down', onPress);
        }

        this.input.keyboard.addKey('S').on('down', () => this.toggleAudio());

        this.input.keyboard.addKey('R').on('down', () => this.startNewRun(false));

        this.input.keyboard.addKey('SPACE').on('down', () =>
        {
            if (this.demoMode || this.phase === 'gameover')
            {
                this.startNewRun(false);
            }
        });
    }

    toggleAudio ()
    {
        this.audioEnabled = !this.audioEnabled;
        this.audioBtn.setText('SOUND: ' + (this.audioEnabled ? 'ON [S]' : 'OFF [S]'));

        if (this.audioEnabled && !this.audioCtx && window.AudioContext)
        {
            this.audioCtx = new window.AudioContext();
        }
        if (this.audioEnabled && this.audioCtx && this.audioCtx.state === 'suspended')
        {
            this.audioCtx.resume();
        }
    }

    playTone (barIdx, durationSec)
    {
        if (!this.audioEnabled || !this.audioCtx)
        {
            return;
        }
        const now = this.audioCtx.currentTime;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(this.bars[barIdx].freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.16, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(now);
        osc.stop(now + durationSec + 0.02);
    }

    startNewRun (asDemo)
    {
        this.demoMode = asDemo;
        this.sequence = [];
        for (let i = 0; i < this.maxSteps; i++)
        {
            this.sequence.push(Phaser.Math.Between(0, 3));
        }

        this.currentLen = asDemo ? 3 : 1;
        this.playIdx = 0;
        this.inputIdx = 0;
        this.phase = 'showing';
        this.phaseTimer = 450;
        this.moveTimeoutMax = 3800;
        this.moveTimeout = this.moveTimeoutMax;
        this.quipBanner.setVisible(false);
        this.refreshHud();
    }

    getStepDuration ()
    {
        //  Faithful to line 2050: speeds up progressively after move 8!
        const extra = Math.max(0, this.currentLen - 8);
        return Math.max(200, 440 - extra * 11);
    }

    flashBar (idx, duration)
    {
        this.barGlow[idx] = 1.0;
        this.ripples.push({ x: this.bars[idx].x, y: 290, r: 22, maxR: 130, color: this.bars[idx].litCol, alpha: 0.9 });
        this.playTone(idx, (duration || 300) / 1000);
    }

    handlePlayerPress (idx)
    {
        if (this.phase !== 'waiting')
        {
            return;
        }

        this.flashBar(idx, 260);
        this.moveTimeout = this.moveTimeoutMax;

        if (idx !== this.sequence[this.inputIdx])
        {
            this.triggerGameOver(false);
            return;
        }

        this.inputIdx++;

        if (this.inputIdx >= this.currentLen)
        {
            if (this.currentLen > this.bestScore && !this.demoMode)
            {
                this.bestScore = this.currentLen;
            }

            if (this.currentLen >= this.maxSteps)
            {
                this.triggerGameOver(true);
                return;
            }

            this.currentLen++;
            this.phase = 'between';
            this.phaseTimer = 650;
            this.statusText.setText('EXCELLENT! NEXT SEQUENCE...').setColor('#4ade80');
            this.refreshHud();
        }
        else
        {
            this.refreshHud();
        }
    }

    getClassicQuip (correctCount, won)
    {
        //  Tina Halcomb's original Atari quips from pp. 124-125!
        if (won)
        {
            return 'TILT!! YOU CONQUERED ALL 32 STEPS!';
        }
        if (correctCount <= 5)
        {
            return 'NOW TRY IT WITH YOUR T.V. ON!';
        }
        if (correctCount <= 11)
        {
            return 'THIS TIME USE *KEYS* V B N M';
        }
        if (correctCount <= 23)
        {
            return 'YOU THOUGHT YOU WERE DOING\nPRETTY WELL... DIDN\'T YOU?';
        }
        if (correctCount <= 27)
        {
            return 'HOW MANY PEOPLE ARE PLAYING\nTHIS GAME??';
        }
        return 'IF YOU\'RE SO SMART WHY DIDN\'T\nYOU WRITE THIS GAME?';
    }

    triggerGameOver (won)
    {
        this.phase = 'gameover';
        const correct = won ? 32 : this.currentLen - 1;
        const quip = this.getClassicQuip(correct, won);
        this.statusText.setText(won ? 'PERFECT MEMORY!' : 'SEQUENCE BROKEN!').setColor(won ? '#4ade80' : '#f87171');
        this.quipBanner.setText('YOU GOT ' + correct + ' CORRECT\n\n"' + quip + '"\n\nCLICK OR PRESS SPACE / R TO PLAY AGAIN').setVisible(true);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.roundText.setText('SEQUENCE: ' + this.currentLen + ' / ' + this.maxSteps);
        this.bestText.setText('BEST: ' + this.bestScore);
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (CLICK OR V B N M)' : 'MEMORY TEST');
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 40) / 1000;

        for (let i = 0; i < 4; i++)
        {
            this.barGlow[i] = Math.max(0, this.barGlow[i] - dt * 2.8);
        }

        for (let i = this.ripples.length - 1; i >= 0; i--)
        {
            const rp = this.ripples[i];
            rp.r += 220 * dt;
            rp.alpha = Math.max(0, 1 - rp.r / rp.maxR);
            if (rp.r >= rp.maxR)
            {
                this.ripples.splice(i, 1);
            }
        }

        if (this.phase === 'showing')
        {
            this.phaseTimer -= delta;
            if (this.phaseTimer <= 0)
            {
                if (this.playIdx < this.currentLen)
                {
                    const dur = this.getStepDuration();
                    this.flashBar(this.sequence[this.playIdx], dur * 0.72);
                    this.playIdx++;
                    this.phaseTimer = dur;
                    this.statusText.setText('WATCH THE LIGHTS (' + this.playIdx + '/' + this.currentLen + ')').setColor('#fde047');
                }
                else
                {
                    this.phase = 'waiting';
                    this.inputIdx = 0;
                    this.moveTimeout = this.moveTimeoutMax;
                    this.demoInputTimer = 460;
                    this.statusText.setText(this.demoMode ? 'DEMO REPEATING SEQUENCE...' : 'YOUR TURN! REPEAT ' + this.currentLen).setColor('#38bdf8');
                }
            }
        }
        else if (this.phase === 'between')
        {
            this.phaseTimer -= delta;
            if (this.phaseTimer <= 0)
            {
                this.phase = 'showing';
                this.playIdx = 0;
                this.phaseTimer = 320;
            }
        }
        else if (this.phase === 'waiting')
        {
            if (this.demoMode)
            {
                this.demoInputTimer -= delta;
                if (this.demoInputTimer <= 0)
                {
                    this.demoInputTimer = 380;
                    if (this.currentLen > 7)
                    {
                        this.startNewRun(true);
                    }
                    else
                    {
                        this.handlePlayerPress(this.sequence[this.inputIdx]);
                    }
                }
            }
            else
            {
                this.moveTimeout -= delta;
                if (this.moveTimeout <= 0)
                {
                    this.triggerGameOver(false);
                }
            }
        }

        this.renderBars();
    }

    renderBars ()
    {
        const g = this.barGraphics;
        const fx = this.fxGraphics;
        const pg = this.progressGraphics;
        g.clear();
        fx.clear();
        pg.clear();

        //  Draw 4 glowing vertical neon monolith columns
        for (let i = 0; i < 4; i++)
        {
            const b = this.bars[i];
            const glow = this.barGlow[i];
            const x = b.x - 54;
            const y = 122;
            const w = 108;
            const h = 382;

            if (glow > 0.02)
            {
                fx.fillRadialGradient(b.x, y + h * 0.45, 16, 138, [ { color: b.litCol, alpha: glow * 0.6 }, { color: b.baseCol, alpha: 0 } ]);
                fx.fillCircle(b.x, y + h * 0.45, 138);
            }

            const topCol = glow > 0.15 ? b.litCol : b.baseCol;
            const botCol = glow > 0.15 ? b.baseCol : 0x0b1020;

            g.fillLinearGradient(x, y, x, y + h, [ { color: topCol, alpha: 0.96 }, { color: botCol, alpha: 0.98 } ]);
            g.fillRoundedRect(x, y, w, h, 18);

            //  Glass specular highlight strip
            g.fillStyle(0xffffff, 0.1 + glow * 0.35);
            g.fillRoundedRect(x + 12, y + 14, 18, h - 28, 9);

            //  Neon rim
            g.lineStyle(glow > 0.15 ? 4 : 2, b.litCol, 0.45 + glow * 0.55);
            g.strokeRoundedRect(x, y, w, h, 18);

            //  Keycap badge
            g.fillStyle(0x090d1a, 0.72);
            g.fillRoundedRect(b.x - 26, 454, 52, 44, 10);
            g.lineStyle(1.5, b.litCol, 0.75);
            g.strokeRoundedRect(b.x - 26, 454, 52, 44, 10);
        }

        //  Draw pulse ripples
        for (let i = 0; i < this.ripples.length; i++)
        {
            const rp = this.ripples[i];
            fx.lineStyle(3, rp.color, rp.alpha);
            fx.strokeCircle(rp.x, rp.y, rp.r);
        }

        //  32-step progress bar + response timeout strip
        const pipStartX = 122;
        const pipW = 14;
        const pipGap = 3.5;

        for (let i = 0; i < this.maxSteps; i++)
        {
            const px = pipStartX + i * (pipW + pipGap);
            let col = 0x1e293b;
            if (i < this.currentLen - 1)
            {
                col = 0x34d399;
            }
            else if (i === this.currentLen - 1)
            {
                col = 0xfacc15;
            }
            pg.fillStyle(col, 0.95);
            pg.fillRoundedRect(px, 90, pipW, 10, 3);
        }

        if (this.phase === 'waiting' && !this.demoMode)
        {
            const frac = Phaser.Math.Clamp(this.moveTimeout / this.moveTimeoutMax, 0, 1);
            pg.fillStyle(0x1e293b, 0.9);
            pg.fillRoundedRect(240, 522, 320, 8, 4);
            pg.fillStyle(frac < 0.3 ? 0xf43f5e : 0x38bdf8, 0.95);
            pg.fillRoundedRect(240, 522, Math.max(4, 320 * frac), 8, 4);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#070815',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
