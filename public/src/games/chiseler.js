//  Chiseler
//  Inspired by "Chiseler" by John Scarborough,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 5, pp. 129-169.
//  Reimagined in Phaser 4 with destructible layered wood-grain boards, 4-chisel multiball, and speed ramps.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.arena = { left: 56, right: 744, top: 76, bottom: 546 };
        this.boardConfigs = [
            { y: 112, pts: 4, topCol: 0x92400e, botCol: 0x451a03, trim: 0xfde68a, name: 'EBONY' },
            { y: 178, pts: 3, topCol: 0xb91c1c, botCol: 0x7f1d1d, trim: 0xfca5a5, name: 'MAHOGANY' },
            { y: 244, pts: 2, topCol: 0xd97706, botCol: 0x92400e, trim: 0xfcd34d, name: 'CEDAR' },
            { y: 310, pts: 1, topCol: 0xca8a04, botCol: 0x713f12, trim: 0xfef08a, name: 'PINE' }
        ];
        this.cols = 24;
        this.layersPerBoard = 3;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.highScore = 0;

        this.bgGraphics = this.add.graphics().setDepth(0);
        this.boardGraphics = this.add.graphics().setDepth(6);
        this.entityGraphics = this.add.graphics().setDepth(12);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: { min: 220, max: 520 },
            speed: { min: 55, max: 190 },
            gravityY: 280,
            scale: { start: 0.34, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        this.drawWorkshopFrame();
        this.buildHud();
        this.setupInput();
        this.startNewGame(true);
    }

    drawWorkshopFrame ()
    {
        const g = this.bgGraphics;

        g.fillLinearGradient(0, 0, 0, 600, [ 0x16121c, 0x0b0912 ]);
        g.fillRect(0, 0, 800, 600);

        //  Arena recessed bench
        g.fillRadialGradient(400, 290, 40, 420, [ 0x2a2238, 0x120e1a ]);
        g.fillRect(this.arena.left, this.arena.top, this.arena.right - this.arena.left, this.arena.bottom - this.arena.top);

        //  Side and top steel walls
        g.fillLinearGradient(42, 64, 56, 546, [ 0x94a3b8, 0x475569 ]);
        g.fillRect(42, 64, 14, 482);
        g.fillRect(744, 64, 14, 482);
        g.fillRect(42, 64, 716, 12);
        g.lineStyle(1.5, 0xe2e8f0, 0.55);
        g.strokeRect(42, 64, 716, 12);
    }

    buildHud ()
    {
        this.add.text(400, 22, 'CHISELER', {
            fontFamily: 'monospace',
            fontSize: '25px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5).setDepth(25);

        this.scoreText = this.add.text(44, 16, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setDepth(25);

        this.speedText = this.add.text(44, 38, 'SPEED: 1.0x', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fb923c'
        }).setDepth(25);

        this.turnsText = this.add.text(756, 16, 'TURNS: 5 / 5', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#7dd3fc'
        }).setOrigin(1, 0).setDepth(25);

        this.modeBadge = this.add.text(756, 38, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a7f3d0'
        }).setOrigin(1, 0).setDepth(25);

        this.bannerText = this.add.text(400, 415, '', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#120e1add',
            padding: { x: 16, y: 8 }
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 572, 'Mouse or Left/Right (A/D) move paddle  •  SPACE / Click launch turn  •  Trap chisels behind new boards!  •  R reset', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(25);
    }

    setupInput ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keysAD = this.input.keyboard.addKeys('A,D');

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.x > 0 && pointer.y > 60 && pointer.y < 560)
            {
                if (!this.demoMode)
                {
                    this.paddle.x = Phaser.Math.Clamp(pointer.x, this.arena.left + this.paddle.w * 0.5, this.arena.right - this.paddle.w * 0.5);
                }
            }
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.demoMode)
            {
                this.startNewGame(false);
                this.paddle.x = Phaser.Math.Clamp(pointer.x, this.arena.left + this.paddle.w * 0.5, this.arena.right - this.paddle.w * 0.5);
                return;
            }
            if (this.gameOver)
            {
                this.startNewGame(false);
            }
            else if (this.waitingForLaunch)
            {
                this.launchTurn();
            }
        });

        const onFire = () =>
        {
            if (this.demoMode)
            {
                this.startNewGame(false);
                return;
            }
            if (this.gameOver)
            {
                this.startNewGame(false);
            }
            else if (this.waitingForLaunch)
            {
                this.launchTurn();
            }
        };

        this.input.keyboard.addKey('SPACE').on('down', onFire);
        this.input.keyboard.addKey('ENTER').on('down', onFire);
        this.input.keyboard.addKey('R').on('down', () => this.startNewGame(false));
    }

    buildBoard (cfgIndex)
    {
        const cfg = this.boardConfigs[cfgIndex];
        const segW = (this.arena.right - this.arena.left) / this.cols;
        const stripH = 10;
        const strips = [];

        for (let row = 0; row < this.layersPerBoard; row++)
        {
            for (let col = 0; col < this.cols; col++)
            {
                strips.push({
                    x: this.arena.left + col * segW,
                    y: cfg.y + row * stripH,
                    w: segW,
                    h: stripH,
                    alive: true
                });
            }
        }

        return { cfgIndex, cfg, strips, flashTimer: 350 };
    }

    startNewGame (asDemo)
    {
        this.demoMode = asDemo;
        this.score = 0;
        this.turnsLeft = 5;
        this.boardsRebuilt = 0;
        this.baseSpeed = 290;
        this.gameOver = false;
        this.waitingForLaunch = false;
        this.paddle = { x: 400, y: 522, w: 108, h: 15 };
        this.chisels = [];

        this.boards = [];
        for (let i = 0; i < this.boardConfigs.length; i++)
        {
            this.boards.push(this.buildBoard(i));
        }

        this.bannerText.setVisible(false);
        this.launchTurn();
    }

    launchTurn ()
    {
        if (this.turnsLeft <= 0)
        {
            return;
        }

        this.waitingForLaunch = false;
        this.bannerText.setVisible(false);
        this.chiselsQueued = 4;
        this.missedInTurn = false;
        this.nextSpawnTimer = 0;
        this.spawnChisel();
        this.refreshHud();
    }

    spawnChisel ()
    {
        if (this.chiselsQueued <= 0 || this.missedInTurn || this.chisels.length >= 4)
        {
            return;
        }

        this.chiselsQueued--;
        const angle = Phaser.Math.FloatBetween(Math.PI * 0.32, Math.PI * 0.68);
        const speed = this.baseSpeed;
        this.chisels.push({
            x: Phaser.Math.Between(180, 620),
            y: 358,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: 7,
            spin: 0,
            trail: []
        });
        this.nextSpawnTimer = 2100;
    }

    refreshHud ()
    {
        this.scoreText.setText('SCORE: ' + this.score + (this.highScore > 0 ? '  HI: ' + this.highScore : ''));
        this.speedText.setText('SPEED: ' + (this.baseSpeed / 290).toFixed(2) + 'x  BOARDS: ' + this.boardsRebuilt);
        this.turnsText.setText('TURNS: ' + this.turnsLeft + ' / 5');
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (CLICK/MOVE TO PLAY)' : 'CHISELS ACTIVE: ' + this.chisels.length);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 33) / 1000;

        //  Exit demo cleanly on keyboard movement
        if (this.demoMode && (this.cursors.left.isDown || this.cursors.right.isDown || this.keysAD.A.isDown || this.keysAD.D.isDown))
        {
            this.startNewGame(false);
            return;
        }

        //  Move paddle
        if (this.demoMode)
        {
            //  Aim for the lowest descending chisel
            let targetX = 400;
            let bestUrgency = -1;
            for (let i = 0; i < this.chisels.length; i++)
            {
                const c = this.chisels[i];
                const urgency = c.y + (c.vy > 0 ? 220 : 0);
                if (urgency > bestUrgency)
                {
                    bestUrgency = urgency;
                    targetX = c.x + Math.sin(time * 0.002 + i) * 18;
                }
            }
            this.paddle.x = Phaser.Math.Linear(this.paddle.x, Phaser.Math.Clamp(targetX, this.arena.left + 58, this.arena.right - 58), 0.16);
        }
        else
        {
            const dir = ((this.cursors.right.isDown || this.keysAD.D.isDown) ? 1 : 0) - ((this.cursors.left.isDown || this.keysAD.A.isDown) ? 1 : 0);
            if (dir !== 0)
            {
                this.paddle.x = Phaser.Math.Clamp(this.paddle.x + dir * 480 * dt, this.arena.left + this.paddle.w * 0.5, this.arena.right - this.paddle.w * 0.5);
            }
        }

        //  Spawn remaining chisels in this 4-chisel set until player misses one
        if (!this.gameOver && !this.waitingForLaunch && this.chiselsQueued > 0 && !this.missedInTurn)
        {
            this.nextSpawnTimer -= delta;
            if (this.nextSpawnTimer <= 0)
            {
                this.spawnChisel();
                this.refreshHud();
            }
        }

        //  Decay board rebuild flash
        for (let b = 0; b < this.boards.length; b++)
        {
            if (this.boards[b].flashTimer > 0)
            {
                this.boards[b].flashTimer -= delta;
            }
        }

        //  Step chisels in small substeps to prevent tunneling through thin wood strips
        const substeps = 2;
        const subDt = dt / substeps;

        for (let i = this.chisels.length - 1; i >= 0; i--)
        {
            const c = this.chisels[i];
            c.spin += delta * 0.015;
            c.trail.push({ x: c.x, y: c.y });
            if (c.trail.length > 8)
            {
                c.trail.shift();
            }

            let lost = false;

            for (let s = 0; s < substeps; s++)
            {
                c.x += c.vx * subDt;
                c.y += c.vy * subDt;

                //  Side & top steel walls
                if (c.x - c.r < this.arena.left)
                {
                    c.x = this.arena.left + c.r;
                    c.vx = Math.abs(c.vx);
                }
                else if (c.x + c.r > this.arena.right)
                {
                    c.x = this.arena.right - c.r;
                    c.vx = -Math.abs(c.vx);
                }

                if (c.y - c.r < this.arena.top)
                {
                    c.y = this.arena.top + c.r;
                    c.vy = Math.abs(c.vy);
                }

                //  Paddle bounce with left/right angle control (p. 131)
                if (c.vy > 0 && c.y + c.r >= this.paddle.y - this.paddle.h * 0.5 && c.y - c.r <= this.paddle.y + this.paddle.h * 0.5)
                {
                    if (Math.abs(c.x - this.paddle.x) <= this.paddle.w * 0.5 + c.r)
                    {
                        const rel = Phaser.Math.Clamp((c.x - this.paddle.x) / (this.paddle.w * 0.5), -0.95, 0.95);
                        const bounceAngle = -Math.PI / 2 + rel * 1.05;
                        const spd = this.baseSpeed;
                        c.vx = Math.cos(bounceAngle) * spd;
                        c.vy = Math.sin(bounceAngle) * spd;
                        c.y = this.paddle.y - this.paddle.h * 0.5 - c.r - 1;
                    }
                }

                //  Check wood strip hits across all 4 boards
                let hitStrip = false;
                for (let b = 0; b < this.boards.length && !hitStrip; b++)
                {
                    const board = this.boards[b];
                    const topY = board.cfg.y;
                    const botY = topY + this.layersPerBoard * 10;

                    if (c.y + c.r < topY || c.y - c.r > botY)
                    {
                        continue;
                    }

                    for (let k = 0; k < board.strips.length; k++)
                    {
                        const st = board.strips[k];
                        if (!st.alive)
                        {
                            continue;
                        }

                        if (c.x + c.r > st.x && c.x - c.r < st.x + st.w && c.y + c.r > st.y && c.y - c.r < st.y + st.h)
                        {
                            st.alive = false;
                            hitStrip = true;
                            this.score += board.cfg.pts;
                            if (this.score > this.highScore && !this.demoMode)
                            {
                                this.highScore = this.score;
                            }

                            //  Determine horizontal vs vertical bounce
                            const overlapX = Math.min(c.x + c.r - st.x, st.x + st.w - (c.x - c.r));
                            const overlapY = Math.min(c.y + c.r - st.y, st.y + st.h - (c.y - c.r));
                            if (overlapX < overlapY)
                            {
                                c.vx = -c.vx;
                            }
                            else
                            {
                                c.vy = -c.vy;
                            }

                            this.particles.explode(6, st.x + st.w * 0.5, st.y + st.h * 0.5);
                            this.checkBoardDestroyed(b);
                            this.refreshHud();
                            break;
                        }
                    }
                }

                if (c.y > this.arena.bottom + 14)
                {
                    lost = true;
                    break;
                }
            }

            if (lost)
            {
                this.chisels.splice(i, 1);
                //  Exact original rule: missing one chisel stops new launches for this turn!
                this.missedInTurn = true;
                this.refreshHud();
            }
        }

        //  Turn ended when all active chisels have escaped
        if (!this.gameOver && !this.waitingForLaunch && this.chisels.length === 0)
        {
            this.turnsLeft--;
            if (this.turnsLeft <= 0)
            {
                if (this.demoMode)
                {
                    this.startNewGame(true);
                }
                else
                {
                    this.gameOver = true;
                    this.bannerText.setText('ALL 5 TURNS FINISHED! FINAL SCORE: ' + this.score + '  •  PRESS SPACE OR R').setVisible(true);
                }
            }
            else
            {
                this.waitingForLaunch = true;
                if (this.demoMode)
                {
                    this.time.delayedCall(600, () =>
                    {
                        if (this.demoMode && this.waitingForLaunch)
                        {
                            this.launchTurn();
                        }
                    });
                }
                else
                {
                    this.bannerText.setText('TURN OVER!  ' + this.turnsLeft + ' LEFT  —  PRESS SPACE OR CLICK').setVisible(true);
                }
            }
            this.refreshHud();
        }

        this.renderScene();
    }

    checkBoardDestroyed (boardIdx)
    {
        const board = this.boards[boardIdx];
        const anyAlive = board.strips.some(s => s.alive);
        if (!anyAlive)
        {
            //  Exact original rule: rebuild the board AND permanently boost chisel speed!
            this.boards[boardIdx] = this.buildBoard(boardIdx);
            this.boardsRebuilt++;
            this.baseSpeed = Math.min(540, this.baseSpeed + 22);

            for (let i = 0; i < this.chisels.length; i++)
            {
                const c = this.chisels[i];
                const mag = Math.hypot(c.vx, c.vy) || 1;
                c.vx = (c.vx / mag) * this.baseSpeed;
                c.vy = (c.vy / mag) * this.baseSpeed;
            }
        }
    }

    renderScene ()
    {
        const bg = this.boardGraphics;
        const eg = this.entityGraphics;
        bg.clear();
        eg.clear();

        //  Render all 4 layered wood boards
        for (let b = 0; b < this.boards.length; b++)
        {
            const board = this.boards[b];
            const cfg = board.cfg;
            const glow = board.flashTimer > 0 ? 0.5 : 0;

            for (let k = 0; k < board.strips.length; k++)
            {
                const st = board.strips[k];
                if (!st.alive)
                {
                    continue;
                }

                bg.fillLinearGradient(st.x, st.y, st.x, st.y + st.h, [ glow > 0 ? 0xfef08a : cfg.topCol, cfg.botCol ]);
                bg.fillRect(st.x + 0.5, st.y + 0.5, st.w - 1, st.h - 1);
                bg.lineStyle(1, cfg.trim, 0.25);
                bg.lineBetween(st.x + 1, st.y + 1.5, st.x + st.w - 1, st.y + 1.5);
            }
        }

        //  Draw paddle
        const px = this.paddle.x - this.paddle.w * 0.5;
        const py = this.paddle.y - this.paddle.h * 0.5;
        eg.fillLinearGradient(px, py, px, py + this.paddle.h, [ 0x38bdf8, 0x1d4ed8 ]);
        eg.fillRoundedRect(px, py, this.paddle.w, this.paddle.h, 7);
        eg.lineStyle(2, 0xe0f2fe, 0.9);
        eg.strokeRoundedRect(px, py, this.paddle.w, this.paddle.h, 7);

        //  Draw spinning steel-tipped chisels with energy trails
        for (let i = 0; i < this.chisels.length; i++)
        {
            const c = this.chisels[i];

            for (let t = 0; t < c.trail.length; t++)
            {
                const pt = c.trail[t];
                const frac = (t + 1) / c.trail.length;
                eg.fillStyle(0xfacc15, frac * 0.3);
                eg.fillCircle(pt.x, pt.y, c.r * frac * 0.85);
            }

            //  Rotating diamond chisel head
            const a = c.spin;
            const pts = [
                { x: c.x + Math.cos(a) * 10, y: c.y + Math.sin(a) * 10 },
                { x: c.x + Math.cos(a + Math.PI * 0.5) * 6, y: c.y + Math.sin(a + Math.PI * 0.5) * 6 },
                { x: c.x + Math.cos(a + Math.PI) * 10, y: c.y + Math.sin(a + Math.PI) * 10 },
                { x: c.x + Math.cos(a + Math.PI * 1.5) * 6, y: c.y + Math.sin(a + Math.PI * 1.5) * 6 }
            ];
            eg.fillStyle(0xfef08a, 1);
            eg.fillPoints(pts, true);
            eg.lineStyle(1.5, 0xffffff, 0.95);
            eg.strokePoints(pts, true);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120e1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
