class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.atlas('gems', 'assets/atlas/match3.png', 'assets/atlas/match3.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x272348);

        this.add.text(400, 28, 'Pattern Memory', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0c0a20', strokeThickness: 5
        }).setOrigin(0.5);

        this.phaseBadge = this.add.text(400, 74, 'WATCH THE SEQUENCE', {
            fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold',
            color: '#fde047', backgroundColor: '#0f172add', padding: { x: 14, y: 5 }
        }).setOrigin(0.5);

        this.roundText = this.add.text(120, 74, 'ROUND 1', {
            fontFamily: 'monospace', fontSize: '16px', fontStyle: 'bold', color: '#38bdf8'
        }).setOrigin(0.5);

        const replayBtn = this.add.text(725, 28, 'New Pattern', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#6366f1', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        replayBtn.on('pointerdown', () => { this.manual = true; this.startNewGame(); });

        this.add.text(400, 568, 'Watch the glowing pads, then click them in the exact same order to advance rounds', {
            fontFamily: 'Arial', fontSize: '14px', color: '#e2e8f0', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.burst = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'blue', 'green', 'yellow', 'white' ],
            speed: { min: 50, max: 160 },
            scale: { start: 0.45, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        //  Console bezel
        this.add.circle(400, 316, 198, 0x0b1021, 0.94).setStrokeStyle(4, 0x475569);

        const padDefs = [
            { x: 312, y: 228, dim: 0x7f1d1d, lit: 0xf43f5e, frame: 'Match3_Icon_17', flare: 'red', label: '1' },
            { x: 488, y: 228, dim: 0x1e3a8a, lit: 0x38bdf8, frame: 'Match3_Icon_23', flare: 'blue', label: '2' },
            { x: 312, y: 404, dim: 0x14532d, lit: 0x4ade80, frame: 'Match3_Icon_18', flare: 'green', label: '3' },
            { x: 488, y: 404, dim: 0x78350f, lit: 0xfacc15, frame: 'Match3_Icon_21', flare: 'yellow', label: '4' }
        ];

        this.pads = padDefs.map((d, idx) =>
        {
            const bg = this.add.rectangle(0, 0, 152, 152, d.dim)
                .setStrokeStyle(4, d.lit, 0.75);
            const glow = this.add.rectangle(0, 0, 152, 152, d.lit, 0);
            const icon = this.add.image(0, -10, 'gems', d.frame).setDisplaySize(68, 68).setAlpha(0.75);
            const num = this.add.text(0, 48, d.label, {
                fontFamily: 'monospace', fontSize: '18px', fontStyle: 'bold', color: '#e2e8f0'
            }).setOrigin(0.5);

            const cont = this.add.container(d.x, d.y, [ bg, glow, icon, num ])
                .setSize(152, 152)
                .setInteractive({ useHandCursor: true })
                .setDepth(6);

            cont.on('pointerdown', () =>
            {
                this.manual = true;
                this.handlePlayerInput(idx);
            });

            return { ...d, bg, glow, icon, cont };
        });

        this.dotsGfx = this.add.graphics().setDepth(10);
        this.manual = false;
        this.sequence = [ 0, 2, 1, 3 ];
        this.playerIdx = 0;
        this.state = 'WATCH';
        this.playSequence();
    }

    startNewGame ()
    {
        this.sequence = [ Phaser.Math.Between(0, 3), Phaser.Math.Between(0, 3), Phaser.Math.Between(0, 3) ];
        this.playSequence();
    }

    flashPad (idx, duration = 360)
    {
        const p = this.pads[idx];
        p.glow.setAlpha(0.85);
        p.icon.setAlpha(1);
        this.burst.explode(14, p.x, p.y);
        this.tweens.killTweensOf(p.cont);
        this.tweens.add({ targets: p.cont, scale: { from: 1.09, to: 1 }, duration: 220, ease: 'Back.easeOut' });
        this.tweens.killTweensOf(p.glow);
        this.tweens.add({
            targets: p.glow, alpha: 0, duration, ease: 'Quad.easeOut',
            onComplete: () => p.icon.setAlpha(0.75)
        });
    }

    playSequence ()
    {
        this.time.removeAllEvents();
        this.state = 'WATCH';
        this.playerIdx = 0;
        this.roundText.setText(`ROUND ${this.sequence.length - 2}`);
        this.phaseBadge.setText('WATCH SEQUENCE').setColor('#fde047');
        this.drawProgress(0);

        this.sequence.forEach((padIdx, step) =>
        {
            this.time.delayedCall(200 + step * 520, () =>
            {
                this.flashPad(padIdx, 420);
                this.drawProgress(step + 1, 0xfacc15);
            });
        });

        this.time.delayedCall(300 + this.sequence.length * 520, () =>
        {
            this.state = 'REPEAT';
            this.phaseBadge.setText('YOUR TURN — REPEAT!').setColor('#4ade80');
            this.drawProgress(0);

            //  If still in auto-demo mode, demonstrate repeating the sequence too!
            if (!this.manual)
            {
                this.sequence.forEach((padIdx, step) =>
                {
                    this.time.delayedCall(450 + step * 480, () =>
                    {
                        if (!this.manual && this.state === 'REPEAT')
                        {
                            this.flashPad(padIdx, 360);
                            this.drawProgress(step + 1, 0x4ade80);
                            if (step === this.sequence.length - 1)
                            {
                                this.time.delayedCall(750, () => { if (!this.manual) this.playSequence(); });
                            }
                        }
                    });
                });
            }
        });
    }

    handlePlayerInput (idx)
    {
        if (this.state !== 'REPEAT') return;
        this.flashPad(idx, 320);

        if (idx === this.sequence[this.playerIdx])
        {
            this.playerIdx++;
            this.drawProgress(this.playerIdx, 0x4ade80);
            if (this.playerIdx === this.sequence.length)
            {
                this.state = 'WAIT';
                this.phaseBadge.setText('PERFECT! NEXT ROUND...').setColor('#38bdf8');
                this.sequence.push(Phaser.Math.Between(0, 3));
                this.time.delayedCall(900, () => this.playSequence());
            }
        }
        else
        {
            this.state = 'WAIT';
            this.phaseBadge.setText('WRONG PAD — REPLAYING!').setColor('#fb7185');
            this.cameras.main.shake(180, 0.008);
            this.time.delayedCall(900, () => this.playSequence());
        }
    }

    drawProgress (filled, activeColor = 0x4ade80)
    {
        const g = this.dotsGfx;
        g.clear();
        const total = this.sequence.length;
        const startX = 400 - ((total - 1) * 26) / 2;
        for (let i = 0; i < total; i++)
        {
            const x = startX + i * 26;
            g.fillStyle(i < filled ? activeColor : 0x334155, 1);
            g.fillCircle(x, 534, 7);
            g.lineStyle(2, 0x94a3b8, 0.8);
            g.strokeCircle(x, 534, 7);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c0b1d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
