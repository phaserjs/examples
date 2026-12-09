//  Thunderbird
//  Inspired by "Thunderbird" by Dave Sanders (translated for Atari by Charles Brannon),
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 5, pp. 191-199.
//  Reimagined in Phaser 4 with Sky + SkyStars, an inverted top-flying Thunderbird, and Zeus lightning deflector tiles.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.arena = { left: 36, right: 764, top: 68, bottom: 542 };
        this.birdY = 104;
        this.tileRowY = 292;
        this.wallTopY = 330;
        this.brickRows = 8;
        this.brickCols = 16;
        this.diffConfigs = [
            { name: 'GOLD (WIDE)', w: 120, color: 0xfacc15, trim: 0xfef08a },
            { name: 'EMERALD (MED)', w: 94, color: 0x34d399, trim: 0xa7f3d0 },
            { name: 'VIOLET (NARROW)', w: 72, color: 0xc084fc, trim: 0xf5d0fe }
        ];
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.diffIdx = 0;
        this.highScore = 0;

        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            this.sky = this.add.sky([ 0x060a1f, 0x101c42, 0x1e1b4b, 0x090b1a ]).setBandHeight(150).setDepth(0);
            this.sky.addStars({ count: 150, is3D: false });
        }

        this.wallGraphics = this.add.graphics().setDepth(6);
        this.actorGraphics = this.add.graphics().setDepth(12);
        this.fxGraphics = this.add.graphics().setDepth(16);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'red', 'white' ],
            lifespan: { min: 260, max: 650 },
            speed: { min: 65, max: 220 },
            scale: { start: 0.42, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(20);

        this.buildHud();
        this.setupInput();
        this.startNewGame(true);
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(22);
        bar.fillStyle(0x060918, 0.82);
        bar.fillRect(0, 0, 800, 58);
        bar.fillRect(0, 548, 800, 52);
        bar.lineStyle(1.5, 0xfacc15, 0.6);
        bar.lineBetween(0, 58, 800, 58);
        bar.lineBetween(0, 548, 800, 548);

        this.add.text(400, 22, 'THUNDERBIRD', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5).setDepth(25);

        this.scoreText = this.add.text(24, 15, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#f8fafc'
        }).setDepth(25);

        this.livesText = this.add.text(24, 37, 'BIRDS: 4', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#7dd3fc'
        }).setDepth(25);

        this.diffBtn = this.add.text(776, 14, 'TIER: GOLD (WIDE) [T]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#1e293bcc',
            padding: { x: 8, y: 3 }
        }).setOrigin(1, 0).setInteractive({ useHandCursor: true }).setDepth(25);

        this.diffBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.diffIdx = (this.diffIdx + 1) % this.diffConfigs.length;
            this.startNewGame(false);
        });

        this.modeBadge = this.add.text(776, 37, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#f472b6'
        }).setOrigin(1, 0).setDepth(25);

        this.bannerText = this.add.text(400, 224, '', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#090d1dee',
            padding: { x: 16, y: 10 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 574, 'Mouse or Left/Right soar at TOP  •  SPACE / Click Zeus Lightning (-20pt tile bounce)  •  T tier  •  R reset', {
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
            if (!this.demoMode && pointer.y > 58 && pointer.y < 548)
            {
                const hw = this.diffConfigs[this.diffIdx].w * 0.5;
                this.birdX = Phaser.Math.Clamp(pointer.x, this.arena.left + hw, this.arena.right - hw);
            }
        });

        this.input.on('pointerdown', () =>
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
            else
            {
                this.castLightning();
            }
        });

        this.input.keyboard.addKey('SPACE').on('down', () =>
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
            else
            {
                this.castLightning();
            }
        });

        this.input.keyboard.addKey('T').on('down', () =>
        {
            this.demoMode = false;
            this.diffIdx = (this.diffIdx + 1) % this.diffConfigs.length;
            this.startNewGame(false);
        });

        this.input.keyboard.addKey('R').on('down', () => this.startNewGame(false));
    }

    startNewGame (asDemo)
    {
        this.demoMode = asDemo;
        this.score = 0;
        this.lives = 4;
        this.gameOver = false;
        this.breakthroughAwarded = false;
        this.birdX = 400;
        this.lightningCooldown = 0;
        this.lightningBolt = null;
        this.deflectorTiles = [];
        this.bannerTimer = 0;
        this.demoBoltTimer = 2600;
        this.bannerText.setVisible(false);

        this.buildBrickWall();
        this.launchBall();
        this.refreshHud();
    }

    buildBrickWall ()
    {
        this.bricks = [];
        const bw = (this.arena.right - this.arena.left) / this.brickCols;
        const bh = 22;
        const rowColors = [
            0x38bdf8, 0x22d3ee, 0x34d399, 0xa3e635,
            0xfacc15, 0xfb923c, 0xf43f5e, 0xe879f9
        ];

        for (let r = 0; r < this.brickRows; r++)
        {
            for (let c = 0; c < this.brickCols; c++)
            {
                this.bricks.push({
                    x: this.arena.left + c * bw,
                    y: this.wallTopY + r * bh,
                    w: bw,
                    h: bh,
                    color: rowColors[r],
                    pts: (r + 1) * 10,
                    alive: true
                });
            }
        }
    }

    launchBall ()
    {
        const ang = Phaser.Math.FloatBetween(Math.PI * 0.3, Math.PI * 0.7);
        const spd = 330 + this.diffIdx * 32;
        this.ball = {
            x: this.birdX,
            y: this.birdY + 28,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            r: 8,
            trail: []
        };
    }

    castLightning ()
    {
        if (this.gameOver || this.lightningCooldown > 0)
        {
            return;
        }

        this.lightningCooldown = 900;

        //  Procedural zig-zag Zeus lightning bolt from Thunderbird down to deflector tile row!
        const pts = [ { x: this.birdX, y: this.birdY + 14 } ];
        const segs = 7;
        for (let i = 1; i < segs; i++)
        {
            const frac = i / segs;
            pts.push({
                x: this.birdX + (i % 2 === 0 ? -14 : 14),
                y: this.birdY + 14 + (this.tileRowY - this.birdY - 14) * frac
            });
        }
        pts.push({ x: this.birdX, y: this.tileRowY });
        this.lightningBolt = { pts, timer: 240 };

        //  Beam down 3 luminous deflector tiles hovering over the brick wall (exact lines 860!)
        const tileW = 28;
        const baseX = Phaser.Math.Clamp(this.birdX, this.arena.left + 46, this.arena.right - 46);

        for (let offset = -1; offset <= 1; offset++)
        {
            const tx = baseX + offset * (tileW + 4);
            //  Replace overlapping tile if already present
            const existing = this.deflectorTiles.find(t => Math.abs(t.x - tx) < 16);
            if (!existing)
            {
                this.deflectorTiles.push({ x: tx, y: this.tileRowY, w: tileW, h: 12, life: 1 });
            }
        }

        //  Cap total floating tiles neatly
        while (this.deflectorTiles.length > 15)
        {
            this.deflectorTiles.shift();
        }

        this.particles.explode(16, baseX, this.tileRowY);
    }

    showBanner (msg, duration)
    {
        this.bannerText.setText(msg).setVisible(true);
        this.bannerTimer = duration;
    }

    refreshHud ()
    {
        const cfg = this.diffConfigs[this.diffIdx];
        this.scoreText.setText('SCORE: ' + this.score + (this.highScore > 0 ? '  HI: ' + this.highScore : ''));
        this.livesText.setText('BIRDS LEFT: ' + this.lives);
        this.diffBtn.setText('TIER: ' + cfg.name + ' [T]');
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (MOVE/SPACE TO PLAY)' : 'INV. BREAKOUT');
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 33) / 1000;
        const cfg = this.diffConfigs[this.diffIdx];
        const hw = cfg.w * 0.5;

        if (this.lightningCooldown > 0)
        {
            this.lightningCooldown -= delta;
        }
        if (this.lightningBolt)
        {
            this.lightningBolt.timer -= delta;
            if (this.lightningBolt.timer <= 0)
            {
                this.lightningBolt = null;
            }
        }
        if (this.bannerTimer > 0)
        {
            this.bannerTimer -= delta;
            if (this.bannerTimer <= 0 && !this.gameOver)
            {
                this.bannerText.setVisible(false);
            }
        }

        const left = this.cursors.left.isDown || this.keysAD.A.isDown;
        const right = this.cursors.right.isDown || this.keysAD.D.isDown;

        if ((left || right) && this.demoMode)
        {
            this.startNewGame(false);
            return;
        }

        if (!this.gameOver)
        {
            if (this.demoMode)
            {
                const aimX = Phaser.Math.Clamp(this.ball.x + Math.sin(time * 0.0025) * 26, this.arena.left + hw, this.arena.right - hw);
                this.birdX = Phaser.Math.Linear(this.birdX, aimX, 0.14);
                this.demoBoltTimer -= delta;
                if (this.demoBoltTimer <= 0)
                {
                    this.demoBoltTimer = 3100;
                    this.castLightning();
                }
            }
            else
            {
                const dir = (right ? 1 : 0) - (left ? 1 : 0);
                if (dir !== 0)
                {
                    this.birdX = Phaser.Math.Clamp(this.birdX + dir * 480 * dt, this.arena.left + hw, this.arena.right - hw);
                }
            }

            const b = this.ball;
            b.trail.push({ x: b.x, y: b.y });
            if (b.trail.length > 10)
            {
                b.trail.shift();
            }

            b.x += b.vx * dt;
            b.y += b.vy * dt;

            //  Left & right walls
            if (b.x - b.r < this.arena.left)
            {
                b.x = this.arena.left + b.r;
                b.vx = Math.abs(b.vx);
            }
            else if (b.x + b.r > this.arena.right)
            {
                b.x = this.arena.right - b.r;
                b.vx = -Math.abs(b.vx);
            }

            //  Bottom chasm floor -> 1,000 pt BREAKTHROUGH bonus! (p. 191!)
            if (b.y + b.r >= this.arena.bottom)
            {
                b.y = this.arena.bottom - b.r;
                b.vy = -Math.abs(b.vy);
                if (!this.breakthroughAwarded)
                {
                    this.breakthroughAwarded = true;
                    this.score += 1000;
                    if (this.score > this.highScore && !this.demoMode)
                    {
                        this.highScore = this.score;
                    }
                    this.particles.explode(42, b.x, this.arena.bottom - 6);
                    this.showBanner('BREAKTHROUGH!!  +1,000 BONUS POINTS!', 2200);
                    this.refreshHud();
                }
            }

            //  Top Thunderbird bounce!
            if (b.vy < 0 && b.y - b.r <= this.birdY + 14 && b.y + b.r >= this.birdY - 12)
            {
                if (Math.abs(b.x - this.birdX) <= hw + b.r)
                {
                    const rel = Phaser.Math.Clamp((b.x - this.birdX) / hw, -0.92, 0.92);
                    const ang = Math.PI / 2 - rel * 1.0;
                    const spd = Math.hypot(b.vx, b.vy);
                    b.vx = Math.cos(ang) * spd;
                    b.vy = Math.abs(Math.sin(ang) * spd);
                    b.y = this.birdY + 14 + b.r;
                    this.particles.explode(8, b.x, this.birdY + 12);
                }
            }

            //  Ball escaped past Thunderbird out the top of the sky!
            if (b.y < this.arena.top - 10)
            {
                this.lives--;
                if (this.lives <= 0)
                {
                    if (this.demoMode)
                    {
                        this.startNewGame(true);
                        return;
                    }
                    this.gameOver = true;
                    this.showBanner('THUNDERBIRD GROUNDED!\nFINAL SCORE: ' + this.score + '\nPRESS SPACE OR R TO FLY AGAIN', 99999);
                }
                else
                {
                    this.launchBall();
                }
                this.refreshHud();
            }

            //  Zeus lightning deflector tiles: swoop rising orb back downward (-20 pts, exact line 520!)
            for (let i = this.deflectorTiles.length - 1; i >= 0; i--)
            {
                const t = this.deflectorTiles[i];
                if (b.vy < 0 && b.x + b.r > t.x - t.w * 0.5 && b.x - b.r < t.x + t.w * 0.5 && b.y - b.r < t.y + t.h * 0.5 && b.y + b.r > t.y - t.h * 0.5)
                {
                    b.vy = Math.abs(b.vy);
                    b.y = t.y + t.h * 0.5 + b.r + 1;
                    this.score = Math.max(0, this.score - 20);
                    this.deflectorTiles.splice(i, 1);
                    this.particles.explode(14, t.x, t.y);
                    this.refreshHud();
                    break;
                }
            }

            //  Brick wall hits
            let aliveBricks = 0;
            let hitBrick = false;

            for (let i = 0; i < this.bricks.length; i++)
            {
                const br = this.bricks[i];
                if (!br.alive)
                {
                    continue;
                }
                aliveBricks++;

                if (!hitBrick && b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h)
                {
                    br.alive = false;
                    aliveBricks--;
                    hitBrick = true;
                    this.score += br.pts;
                    if (this.score > this.highScore && !this.demoMode)
                    {
                        this.highScore = this.score;
                    }

                    const ox = Math.min(b.x + b.r - br.x, br.x + br.w - (b.x - b.r));
                    const oy = Math.min(b.y + b.r - br.y, br.y + br.h - (b.y - b.r));
                    if (ox < oy)
                    {
                        b.vx = -b.vx;
                    }
                    else
                    {
                        b.vy = -b.vy;
                    }

                    this.particles.explode(10, br.x + br.w * 0.5, br.y + br.h * 0.5);
                    this.refreshHud();
                }
            }

            //  Cleared all bricks -> +10,000 bonus & advance Thunderbird tier!
            if (aliveBricks === 0)
            {
                this.score += 10000;
                if (this.score > this.highScore && !this.demoMode)
                {
                    this.highScore = this.score;
                }
                this.diffIdx = Math.min(this.diffConfigs.length - 1, this.diffIdx + 1);
                this.breakthroughAwarded = false;
                this.buildBrickWall();
                this.launchBall();
                this.showBanner('ALL BRICKS CLEARED! +10,000 BONUS!', 2400);
                this.refreshHud();
            }
        }

        this.renderScene(time);
    }

    renderScene (time)
    {
        const wg = this.wallGraphics;
        const ag = this.actorGraphics;
        const fg = this.fxGraphics;
        wg.clear();
        ag.clear();
        fg.clear();

        //  Arena boundaries
        wg.lineStyle(2, 0x38bdf8, 0.45);
        wg.lineBetween(this.arena.left, this.arena.top, this.arena.left, this.arena.bottom);
        wg.lineBetween(this.arena.right, this.arena.top, this.arena.right, this.arena.bottom);
        wg.lineStyle(2, this.breakthroughAwarded ? 0xfacc15 : 0x334155, 0.7);
        wg.lineBetween(this.arena.left, this.arena.bottom, this.arena.right, this.arena.bottom);

        //  Multicolored jewel brick wall across the bottom half
        for (let i = 0; i < this.bricks.length; i++)
        {
            const br = this.bricks[i];
            if (!br.alive)
            {
                continue;
            }
            wg.fillStyle(br.color, 0.92);
            wg.fillRoundedRect(br.x + 1.5, br.y + 1.5, br.w - 3, br.h - 3, 4);
            wg.fillStyle(0xffffff, 0.25);
            wg.fillRect(br.x + 3, br.y + 3, br.w - 6, 4);
        }

        //  Luminous Zeus deflector rune tiles
        const tilePulse = 0.75 + 0.25 * Math.sin(time * 0.012);
        for (let i = 0; i < this.deflectorTiles.length; i++)
        {
            const t = this.deflectorTiles[i];
            wg.fillStyle(0x22d3ee, tilePulse);
            wg.fillRoundedRect(t.x - t.w * 0.5, t.y - t.h * 0.5, t.w, t.h, 4);
            wg.lineStyle(1.5, 0xfef08a, 0.95);
            wg.strokeRoundedRect(t.x - t.w * 0.5, t.y - t.h * 0.5, t.w, t.h, 4);
        }

        //  Animated Thunderbird soaring along the top sky!
        const cfg = this.diffConfigs[this.diffIdx];
        const hw = cfg.w * 0.5;
        const flap = Math.sin(time * 0.014) * 7;
        const bx = this.birdX;
        const by = this.birdY;

        ag.fillStyle(cfg.color, 1);
        ag.fillPoints([
            { x: bx - hw, y: by - 4 + flap },
            { x: bx - hw * 0.45, y: by - 14 },
            { x: bx, y: by - 8 },
            { x: bx + hw * 0.45, y: by - 14 },
            { x: bx + hw, y: by - 4 + flap },
            { x: bx + hw * 0.55, y: by + 11 },
            { x: bx, y: by + 15 },
            { x: bx - hw * 0.55, y: by + 11 }
        ], true);
        ag.lineStyle(2, cfg.trim, 0.95);
        ag.strokePoints([
            { x: bx - hw, y: by - 4 + flap },
            { x: bx - hw * 0.45, y: by - 14 },
            { x: bx, y: by - 8 },
            { x: bx + hw * 0.45, y: by - 14 },
            { x: bx + hw, y: by - 4 + flap },
            { x: bx + hw * 0.55, y: by + 11 },
            { x: bx, y: by + 15 },
            { x: bx - hw * 0.55, y: by + 11 }
        ], true);

        //  Bird crest head
        ag.fillStyle(0xffffff, 1);
        ag.fillCircle(bx, by - 4, 6);

        //  Glowing solar ball & trail
        const b = this.ball;
        for (let t = 0; t < b.trail.length; t++)
        {
            const pt = b.trail[t];
            const frac = (t + 1) / b.trail.length;
            ag.fillStyle(0xfef08a, frac * 0.32);
            ag.fillCircle(pt.x, pt.y, b.r * frac);
        }
        ag.fillRadialGradient(b.x - 2, b.y - 2, 1, b.r + 2, [ 0xffffff, 0xfacc15, 0xf97316 ]);
        ag.fillCircle(b.x, b.y, b.r);

        //  Crackling Zeus lightning bolt visual
        if (this.lightningBolt)
        {
            const pts = this.lightningBolt.pts;
            fg.lineStyle(7, 0x38bdf8, 0.55);
            fg.beginPath();
            fg.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++)
            {
                fg.lineTo(pts[i].x, pts[i].y);
            }
            fg.strokePath();

            fg.lineStyle(3, 0xfef08a, 1);
            fg.beginPath();
            fg.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++)
            {
                fg.lineTo(pts[i].x, pts[i].y);
            }
            fg.strokePath();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a1f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
