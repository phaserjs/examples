//  Pick-up Sticks
//  Inspired by "Pick-up Sticks" by Jason Lex Thomas,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 3, pp. 78-83.
//  Reimagined in Phaser 4 with glowing SDF ribbon trails, side-by-side sprint duels, and tie-void scoring.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.arena = { x: 46, y: 78, w: 708, h: 350 };
        this.stickCount = 15;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.twoPlayer = false;
        this.demoMode = true;
        this.matchOver = false;
        this.roundPause = 0;

        this.bgGraphics = this.add.graphics().setDepth(0);
        this.trailGraphics = this.add.graphics().setDepth(5);
        this.stickGraphics = this.add.graphics().setDepth(8);
        this.racerGraphics = this.add.graphics().setDepth(12);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            lifespan: { min: 300, max: 650 },
            speed: { min: 60, max: 210 },
            scale: { start: 0.42, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        this.drawBackdrop();
        this.buildHud();
        this.setupInput();
        this.startNewMatch();
    }

    drawBackdrop ()
    {
        const g = this.bgGraphics;
        g.fillLinearGradient(0, 0, 0, 600, [ 0x101324, 0x090b16 ]);
        g.fillRect(0, 0, 800, 600);

        //  Upper drawing/racing canvas
        g.fillRadialGradient(400, 250, 30, 430, [ 0x20274a, 0x0e1226 ]);
        g.fillRoundedRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h, 14);
        g.lineStyle(2.5, 0x6366f1, 0.75);
        g.strokeRoundedRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h, 14);

        //  Lower stick rack bay
        g.fillStyle(0x0b0f1f, 0.92);
        g.fillRoundedRect(this.arena.x, 434, this.arena.w, 102, 12);
        g.lineStyle(2, 0x475569, 0.7);
        g.strokeRoundedRect(this.arena.x, 434, this.arena.w, 102, 12);
    }

    buildHud ()
    {
        this.add.text(400, 22, 'PICK-UP STICKS', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setOrigin(0.5).setDepth(25);

        this.p1ScoreText = this.add.text(46, 18, 'P1: 0', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#22d3ee'
        }).setDepth(25);

        this.p2ScoreText = this.add.text(754, 18, 'CPU: 0', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fbbf24'
        }).setOrigin(1, 0).setDepth(25);

        this.remainingText = this.add.text(400, 48, 'STICKS LEFT: 15', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#a5b4fc'
        }).setOrigin(0.5).setDepth(25);

        this.modeBtn = this.add.text(46, 46, 'MODE: 1P vs CPU [M]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#bae6fd',
            backgroundColor: '#1e293bcc',
            padding: { x: 6, y: 2 }
        }).setInteractive({ useHandCursor: true }).setDepth(25);

        this.modeBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.twoPlayer = !this.twoPlayer;
            this.startNewMatch();
        });

        this.demoBadge = this.add.text(754, 46, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fde047'
        }).setOrigin(1, 0).setDepth(25);

        this.bannerText = this.add.text(400, 240, '', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#0f172add',
            padding: { x: 16, y: 9 }
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 568, 'Race to the flashing stick!  •  1P: WASD/Arrows  •  2P: P1 WASD, P2 Arrows  •  Tie = No point!  •  M 1P/2P  •  R reset', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(25);
    }

    setupInput ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.keyboard.addKey('M').on('down', () =>
        {
            this.demoMode = false;
            this.twoPlayer = !this.twoPlayer;
            this.startNewMatch();
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.startNewMatch();
        });
    }

    startNewMatch ()
    {
        this.scores = [ 0, 0 ];
        this.ties = 0;
        this.matchOver = false;
        this.bannerText.setVisible(false);

        //  Initialize 15 sticks evenly spaced along the bottom rack
        this.sticks = [];
        const spacing = (this.arena.w - 64) / (this.stickCount - 1);
        for (let i = 0; i < this.stickCount; i++)
        {
            this.sticks.push({
                index: i,
                x: this.arena.x + 32 + i * spacing,
                owner: -1
            });
        }

        this.pickNextTargetStick();
        this.spawnRacersSideBySide();
        this.refreshHud();
    }

    pickNextTargetStick ()
    {
        const open = this.sticks.filter(s => s.owner === -1);

        if (open.length === 0)
        {
            this.targetStick = null;
            if (this.demoMode)
            {
                this.time.delayedCall(1500, () =>
                {
                    if (this.demoMode)
                    {
                        this.startNewMatch();
                    }
                });
            }
            else
            {
                this.matchOver = true;
                let msg = 'DRAW GAME!';
                if (this.scores[0] > this.scores[1])
                {
                    msg = 'PLAYER 1 WINS ' + this.scores[0] + ' TO ' + this.scores[1] + '!';
                }
                else if (this.scores[1] > this.scores[0])
                {
                    msg = (this.twoPlayer ? 'PLAYER 2' : 'CPU') + ' WINS ' + this.scores[1] + ' TO ' + this.scores[0] + '!';
                }
                this.bannerText.setText(msg + '  PRESS R TO PLAY AGAIN').setVisible(true);
            }
            return;
        }

        this.targetStick = Phaser.Utils.Array.GetRandom(open);
    }

    spawnRacersSideBySide ()
    {
        //  Faithful to Jason Lex Thomas's listing: players spawn randomly but immediately beside each other!
        this.trailGraphics.clear();
        const sx = Phaser.Math.Between(this.arena.x + 80, this.arena.x + this.arena.w - 110);
        const sy = Phaser.Math.Between(this.arena.y + 42, this.arena.y + 165);

        this.racers = [
            { x: sx, y: sy, prevX: sx, prevY: sy, color: 0x22d3ee, reachedAt: -1 },
            { x: sx + 26, y: sy, prevX: sx + 26, prevY: sy, color: 0xfbbf24, reachedAt: -1 }
        ];

        this.cpuReactDelay = Phaser.Math.Between(120, 260);
        this.roundPause = 280;
    }

    refreshHud ()
    {
        const left = this.sticks.filter(s => s.owner === -1).length;
        this.p1ScoreText.setText('P1: ' + this.scores[0]);
        this.p2ScoreText.setText((this.twoPlayer ? 'P2' : 'CPU') + ': ' + this.scores[1]);
        this.remainingText.setText('STICKS LEFT: ' + left + (this.ties > 0 ? '   TIES: ' + this.ties : ''));
        this.modeBtn.setText('MODE: ' + (this.twoPlayer ? '2P LOCAL [M]' : '1P vs CPU [M]'));
        this.demoBadge.setText(this.demoMode ? 'AUTO DEMO (MOVE TO PLAY)' : '15 STICK SPRINT');
    }

    computeAiStep (racer, idx, delta)
    {
        if (!this.targetStick)
        {
            return { x: 0, y: 0 };
        }

        if (idx === 1 && !this.demoMode && this.cpuReactDelay > 0)
        {
            this.cpuReactDelay -= delta;
            return { x: 0, y: 0 };
        }

        //  Slight artistic curve at start for pretty ribbon trails, then sharp dash to stick
        const dx = this.targetStick.x - racer.x;
        const dy = 422 - racer.y;
        const dist = Math.hypot(dx, dy) || 1;
        const sway = dist > 120 ? Math.sin(racer.y * 0.04 + idx * 2.2) * 0.25 : 0;

        return { x: dx / dist + sway, y: dy / dist };
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 40) / 1000;

        if (this.roundPause > 0)
        {
            this.roundPause -= delta;
            if (this.roundPause <= 0 && !this.matchOver)
            {
                this.bannerText.setVisible(false);
            }
        }

        if (!this.matchOver && this.roundPause <= 0 && this.targetStick)
        {
            const wL = this.wasd.A.isDown;
            const wR = this.wasd.D.isDown;
            const wU = this.wasd.W.isDown;
            const wD = this.wasd.S.isDown;
            const cL = this.cursors.left.isDown;
            const cR = this.cursors.right.isDown;
            const cU = this.cursors.up.isDown;
            const cD = this.cursors.down.isDown;

            if ((wL || wR || wU || wD || cL || cR || cU || cD) && this.demoMode)
            {
                this.demoMode = false;
                this.startNewMatch();
                return;
            }

            let v0;
            let v1;

            if (this.demoMode)
            {
                v0 = this.computeAiStep(this.racers[0], 0, delta);
                v1 = this.computeAiStep(this.racers[1], 1, delta);
            }
            else if (this.twoPlayer)
            {
                v0 = { x: (wR ? 1 : 0) - (wL ? 1 : 0), y: (wD ? 1 : 0) - (wU ? 1 : 0) };
                v1 = { x: (cR ? 1 : 0) - (cL ? 1 : 0), y: (cD ? 1 : 0) - (cU ? 1 : 0) };
            }
            else
            {
                v0 = { x: (wR || cR ? 1 : 0) - (wL || cL ? 1 : 0), y: (wD || cD ? 1 : 0) - (wU || cU ? 1 : 0) };
                v1 = this.computeAiStep(this.racers[1], 1, delta);
            }

            const vecs = [ v0, v1 ];
            const speeds = [
                265,
                this.twoPlayer ? 265 : (this.demoMode ? 264 : 254)
            ];

            for (let i = 0; i < 2; i++)
            {
                const r = this.racers[i];
                const v = vecs[i];
                const len = Math.hypot(v.x, v.y);

                r.prevX = r.x;
                r.prevY = r.y;

                if (len > 0.05)
                {
                    r.x = Phaser.Math.Clamp(r.x + (v.x / len) * speeds[i] * dt, this.arena.x + 12, this.arena.x + this.arena.w - 12);
                    r.y = Phaser.Math.Clamp(r.y + (v.y / len) * speeds[i] * dt, this.arena.y + 12, this.arena.y + this.arena.h - 6);

                    //  Paint glowing permanent ribbon trail across the round canvas
                    this.trailGraphics.lineStyle(7, r.color, 0.24);
                    this.trailGraphics.lineBetween(r.prevX, r.prevY, r.x, r.y);
                    this.trailGraphics.lineStyle(3, r.color, 0.9);
                    this.trailGraphics.lineBetween(r.prevX, r.prevY, r.x, r.y);
                }

                //  Check if touching the target stick entry zone at the bottom edge of the arena
                if (r.y >= this.arena.y + this.arena.h - 14 && Math.abs(r.x - this.targetStick.x) <= 20)
                {
                    if (r.reachedAt < 0)
                    {
                        r.reachedAt = time;
                    }
                }
            }

            //  Resolve pick-up (including simultaneous arrival = NO POINT!)
            const r0 = this.racers[0].reachedAt;
            const r1 = this.racers[1].reachedAt;

            if (r0 >= 0 || r1 >= 0)
            {
                const waitTie = (r0 >= 0 && r1 < 0 && time - r0 < 65) || (r1 >= 0 && r0 < 0 && time - r1 < 65);
                if (!waitTie)
                {
                    if (r0 >= 0 && r1 >= 0 && Math.abs(r0 - r1) <= 65)
                    {
                        this.targetStick.owner = 2;
                        this.ties++;
                        this.bannerText.setText('DEAD HEAT! NO POINT AWARDED').setVisible(true);
                    }
                    else if (r0 >= 0 && (r1 < 0 || r0 < r1))
                    {
                        this.targetStick.owner = 0;
                        this.scores[0]++;
                        this.bannerText.setText('P1 SNATCHED THE STICK!').setVisible(true);
                    }
                    else
                    {
                        this.targetStick.owner = 1;
                        this.scores[1]++;
                        this.bannerText.setText((this.twoPlayer ? 'P2' : 'CPU') + ' SNATCHED THE STICK!').setVisible(true);
                    }

                    this.particles.explode(24, this.targetStick.x, 444);
                    this.refreshHud();
                    this.pickNextTargetStick();

                    if (this.targetStick)
                    {
                        this.roundPause = 720;
                        this.time.delayedCall(680, () =>
                        {
                            if (!this.matchOver && this.targetStick)
                            {
                                this.spawnRacersSideBySide();
                            }
                        });
                    }
                }
            }
        }

        this.renderSticksAndRacers(time);
    }

    renderSticksAndRacers (time)
    {
        const sg = this.stickGraphics;
        sg.clear();

        const flashIdx = Math.floor(time / 95) % 4;
        const flashColors = [ 0xfef08a, 0x38bdf8, 0xf472b6, 0xffffff ];

        for (let i = 0; i < this.sticks.length; i++)
        {
            const s = this.sticks[i];
            const isTarget = this.targetStick && this.targetStick.index === s.index;

            //  Lower base marker (lights up in winner's color once claimed)
            let baseCol = 0x334155;
            if (s.owner === 0)
            {
                baseCol = 0x22d3ee;
            }
            else if (s.owner === 1)
            {
                baseCol = 0xfbbf24;
            }
            else if (s.owner === 2)
            {
                baseCol = 0x94a3b8;
            }

            sg.fillStyle(baseCol, 0.95);
            sg.fillRoundedRect(s.x - 6, 494, 12, 30, 4);

            //  Upper stick shaft (only drawn while still unclaimed)
            if (s.owner === -1)
            {
                if (isTarget)
                {
                    const fc = flashColors[flashIdx];
                    sg.fillStyle(fc, 0.25);
                    sg.fillRoundedRect(s.x - 14, 434, 28, 60, 8);
                    sg.fillStyle(fc, 1);
                    sg.fillRoundedRect(s.x - 6, 440, 12, 50, 4);
                    //  Glowing beacon triangle at arena bottom rim
                    sg.fillTriangle(s.x, 436, s.x - 9, 422, s.x + 9, 422);
                }
                else
                {
                    sg.fillLinearGradient(s.x - 5, 442, s.x + 5, 490, [ 0xf1f5f9, 0x94a3b8 ]);
                    sg.fillRoundedRect(s.x - 5, 442, 10, 48, 3);
                }
            }
        }

        //  Draw glowing player markers
        const rg = this.racerGraphics;
        rg.clear();

        for (let i = 0; i < 2; i++)
        {
            const r = this.racers[i];
            rg.fillRadialGradient(r.x - 2, r.y - 2, 2, 13, [ 0xffffff, r.color ]);
            rg.fillCircle(r.x, r.y, 11);
            rg.lineStyle(2.5, 0xffffff, 0.95);
            rg.strokeCircle(r.x, r.y, 11);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1120',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
