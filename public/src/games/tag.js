//  Tag
//  Inspired by "Tag" by Ed Davis (translated for Atari by Charles Brannon),
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 2, pp. 33-40.
//  Reimagined in Phaser 4 with SDF sculpted living rocks, 15-second IT reversals, and 1P/2P chase action.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.arena = { x: 40, y: 78, w: 720, h: 452 };
        this.targetScore = 5;
        this.reversalInterval = 15000;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.twoPlayer = false;
        this.demoMode = true;
        this.scores = [ 0, 0 ];
        this.itIndex = 0;
        this.itTimer = this.reversalInterval;
        this.wakeTimer = 2800;
        this.roundPause = 0;
        this.matchOver = false;
        this.shockwaves = [];

        this.bgGraphics = this.add.graphics().setDepth(0);
        this.arenaGraphics = this.add.graphics().setDepth(5);
        this.entityGraphics = this.add.graphics().setDepth(10);
        this.hudGraphics = this.add.graphics().setDepth(20);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white', 'blue' ],
            lifespan: { min: 300, max: 650 },
            speed: { min: 60, max: 220 },
            scale: { start: 0.4, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        this.drawBackdrop();
        this.buildHud();
        this.setupInput();
        this.buildArena();
        this.resetRound(false);
    }

    drawBackdrop ()
    {
        const g = this.bgGraphics;
        g.fillLinearGradient(0, 0, 0, 600, [ 0x161926, 0x0d1018 ]);
        g.fillRect(0, 0, 800, 600);

        //  Arena sand-slate court
        g.fillRadialGradient(400, 304, 40, 420, [ 0x2c2f47, 0x171928 ]);
        g.fillRoundedRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h, 14);
        g.lineStyle(3, 0xf472b6, 0.7);
        g.strokeRoundedRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h, 14);

        //  Subtle grid lines
        g.lineStyle(1, 0xffffff, 0.04);
        for (let x = this.arena.x + 36; x < this.arena.x + this.arena.w; x += 36)
        {
            g.lineBetween(x, this.arena.y + 4, x, this.arena.y + this.arena.h - 4);
        }
        for (let y = this.arena.y + 38; y < this.arena.y + this.arena.h; y += 38)
        {
            g.lineBetween(this.arena.x + 4, y, this.arena.x + this.arena.w - 4, y);
        }
    }

    buildHud ()
    {
        this.p1ScoreText = this.add.text(40, 16, 'P1: 0', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#38bdf8'
        }).setDepth(25);

        this.p2ScoreText = this.add.text(760, 16, 'CPU: 0', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#fbbf24'
        }).setOrigin(1, 0).setDepth(25);

        this.add.text(400, 18, 'TAG  •  LIVING ROCKS', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#f9a8d4'
        }).setOrigin(0.5, 0).setDepth(25);

        this.itStatusText = this.add.text(400, 42, '', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#fde047'
        }).setOrigin(0.5, 0).setDepth(25);

        this.modeBtn = this.add.text(40, 44, 'MODE: 1P vs CPU [M]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#a5f3fc',
            backgroundColor: '#1e293bcc',
            padding: { x: 8, y: 3 }
        }).setInteractive({ useHandCursor: true }).setDepth(25);

        this.modeBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.twoPlayer = !this.twoPlayer;
            this.scores = [ 0, 0 ];
            this.matchOver = false;
            this.buildArena();
            this.resetRound(false);
        });

        this.demoBadge = this.add.text(760, 44, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#f472b6'
        }).setOrigin(1, 0).setDepth(25);

        this.bannerText = this.add.text(400, 304, '', {
            fontFamily: 'monospace',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: '#0f172add',
            padding: { x: 18, y: 10 }
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 566, 'WASD / Arrows move (2P: P1 WASD, P2 Arrows)  •  M switch 1P/2P  •  Avoid Living Rocks!  •  R restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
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
            this.scores = [ 0, 0 ];
            this.matchOver = false;
            this.buildArena();
            this.resetRound(false);
        });

        this.input.keyboard.addKey('R').on('down', () =>
        {
            this.demoMode = false;
            this.scores = [ 0, 0 ];
            this.matchOver = false;
            this.buildArena();
            this.resetRound(false);
        });
    }

    buildArena ()
    {
        //  Scatter pink/coral rocks like the original Atari screen while leaving corners open
        this.rocks = [];
        const cols = 15;
        const rows = 9;
        const cellW = this.arena.w / cols;
        const cellH = this.arena.h / rows;

        for (let r = 0; r < rows; r++)
        {
            for (let c = 0; c < cols; c++)
            {
                //  Keep player spawn zones clear
                if ((r <= 1 && c <= 1) || (r >= rows - 2 && c >= cols - 2))
                {
                    continue;
                }

                if (Math.random() < 0.24)
                {
                    const rx = this.arena.x + (c + 0.5) * cellW + Phaser.Math.Between(-5, 5);
                    const ry = this.arena.y + (r + 0.5) * cellH + Phaser.Math.Between(-4, 4);
                    this.rocks.push({
                        x: rx,
                        y: ry,
                        radius: Phaser.Math.Between(14, 17),
                        state: 'stone',
                        wobble: 0,
                        energy: 0,
                        vx: 0,
                        vy: 0,
                        dirTimer: 0
                    });
                }
            }
        }
    }

    resetRound (switchIt)
    {
        if (switchIt)
        {
            this.itIndex = 1 - this.itIndex;
        }

        this.players = [
            { x: this.arena.x + 38, y: this.arena.y + 38, vx: 0, vy: 0, radius: 13, color: 0x38bdf8, trail: [] },
            { x: this.arena.x + this.arena.w - 38, y: this.arena.y + this.arena.h - 38, vx: 0, vy: 0, radius: 13, color: 0xfbbf24, trail: [] }
        ];

        //  Put all monsters back to stone for the new round
        for (let i = 0; i < this.rocks.length; i++)
        {
            this.rocks[i].state = 'stone';
            this.rocks[i].wobble = 0;
            this.rocks[i].energy = 0;
        }

        this.itTimer = this.reversalInterval;
        this.wakeTimer = 2600;
        this.roundPause = 650;
        this.bannerText.setVisible(false);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.p1ScoreText.setText((this.itIndex === 0 ? '[IT] ' : '') + 'P1: ' + this.scores[0] + '/' + this.targetScore);
        const p2Label = this.twoPlayer ? 'P2' : 'CPU';
        this.p2ScoreText.setText(p2Label + ': ' + this.scores[1] + '/' + this.targetScore + (this.itIndex === 1 ? ' [IT]' : ''));
        this.modeBtn.setText('MODE: ' + (this.twoPlayer ? '2P LOCAL [M]' : '1P vs CPU [M]'));
        this.demoBadge.setText(this.demoMode ? 'AUTO DEMO (MOVE TO PLAY)' : 'FIRST TO ' + this.targetScore);
    }

    getPlayerInput ()
    {
        const p1 = { x: 0, y: 0 };
        const p2 = { x: 0, y: 0 };

        const wLeft = this.wasd.A.isDown;
        const wRight = this.wasd.D.isDown;
        const wUp = this.wasd.W.isDown;
        const wDown = this.wasd.S.isDown;

        const cLeft = this.cursors.left.isDown;
        const cRight = this.cursors.right.isDown;
        const cUp = this.cursors.up.isDown;
        const cDown = this.cursors.down.isDown;

        const anyHuman = wLeft || wRight || wUp || wDown || cLeft || cRight || cUp || cDown;
        if (anyHuman && this.demoMode)
        {
            this.demoMode = false;
            this.scores = [ 0, 0 ];
            this.refreshHud();
        }

        if (this.twoPlayer)
        {
            p1.x = (wRight ? 1 : 0) - (wLeft ? 1 : 0);
            p1.y = (wDown ? 1 : 0) - (wUp ? 1 : 0);
            p2.x = (cRight ? 1 : 0) - (cLeft ? 1 : 0);
            p2.y = (cDown ? 1 : 0) - (cUp ? 1 : 0);
        }
        else if (!this.demoMode)
        {
            p1.x = (wRight || cRight ? 1 : 0) - (wLeft || cLeft ? 1 : 0);
            p1.y = (wDown || cDown ? 1 : 0) - (wUp || cUp ? 1 : 0);
        }

        return { p1, p2 };
    }

    computeAiVector (idx)
    {
        const me = this.players[idx];
        const other = this.players[1 - idx];
        const isIt = idx === this.itIndex;

        let dx = other.x - me.x;
        let dy = other.y - me.y;
        const dist = Math.hypot(dx, dy) || 1;
        dx /= dist;
        dy /= dist;

        //  Chase when IT, flee when runner
        let vx = isIt ? dx : -dx;
        let vy = isIt ? dy : -dy;

        //  Steer away from walls when fleeing
        const margin = 52;
        if (me.x < this.arena.x + margin)
        {
            vx += 1.3;
        }
        if (me.x > this.arena.x + this.arena.w - margin)
        {
            vx -= 1.3;
        }
        if (me.y < this.arena.y + margin)
        {
            vy += 1.3;
        }
        if (me.y > this.arena.y + this.arena.h - margin)
        {
            vy -= 1.3;
        }

        //  Avoid rocks and especially Living Rocks
        for (let i = 0; i < this.rocks.length; i++)
        {
            const r = this.rocks[i];
            const rx = me.x - r.x;
            const ry = me.y - r.y;
            const d = Math.hypot(rx, ry) || 1;
            const danger = r.state === 'monster' ? 95 : 44;

            if (d < danger)
            {
                const weight = (r.state === 'monster' ? 2.6 : 1.1) * (1 - d / danger);
                vx += (rx / d) * weight;
                vy += (ry / d) * weight;
            }
        }

        const mag = Math.hypot(vx, vy) || 1;
        return { x: vx / mag, y: vy / mag };
    }

    moveEntityWithRocks (ent, vx, vy, dt, ignoreRock)
    {
        ent.x += vx * dt;
        ent.y += vy * dt;

        //  Keep inside arena walls
        ent.x = Phaser.Math.Clamp(ent.x, this.arena.x + ent.radius + 3, this.arena.x + this.arena.w - ent.radius - 3);
        ent.y = Phaser.Math.Clamp(ent.y, this.arena.y + ent.radius + 3, this.arena.y + this.arena.h - ent.radius - 3);

        //  Smooth circle-circle sliding against stationary rocks
        for (let i = 0; i < this.rocks.length; i++)
        {
            const rock = this.rocks[i];
            if (rock === ignoreRock || rock.state === 'monster')
            {
                continue;
            }

            const dx = ent.x - rock.x;
            const dy = ent.y - rock.y;
            const minDist = ent.radius + rock.radius;
            const d = Math.hypot(dx, dy);

            if (d < minDist && d > 0.001)
            {
                const push = minDist - d;
                ent.x += (dx / d) * push;
                ent.y += (dy / d) * push;
            }
        }
    }

    wakeRandomRock ()
    {
        let activeCount = 0;
        const sleepers = [];

        for (let i = 0; i < this.rocks.length; i++)
        {
            const r = this.rocks[i];
            if (r.state === 'monster' || r.state === 'waking')
            {
                activeCount++;
            }
            else
            {
                //  Do not wake a rock right on top of a player
                const d0 = Phaser.Math.Distance.Between(r.x, r.y, this.players[0].x, this.players[0].y);
                const d1 = Phaser.Math.Distance.Between(r.x, r.y, this.players[1].x, this.players[1].y);
                if (d0 > 80 && d1 > 80)
                {
                    sleepers.push(r);
                }
            }
        }

        //  Up to 8 active living rocks just like the book!
        if (activeCount >= 8 || sleepers.length === 0)
        {
            return;
        }

        const chosen = Phaser.Utils.Array.GetRandom(sleepers);
        chosen.state = 'waking';
        chosen.wobble = 950;
        chosen.energy = Phaser.Math.Between(9000, 14000);
    }

    awardPoint (winnerIdx, reason, px, py)
    {
        this.scores[winnerIdx]++;
        this.particles.explode(30, px, py);
        this.shockwaves.push({ x: px, y: py, r: 8, maxR: 120, color: this.players[winnerIdx].color, alpha: 0.9 });
        this.refreshHud();

        if (this.scores[winnerIdx] >= this.targetScore)
        {
            if (this.demoMode)
            {
                this.scores = [ 0, 0 ];
                this.resetRound(true);
            }
            else
            {
                this.matchOver = true;
                const name = winnerIdx === 0 ? 'PLAYER 1' : (this.twoPlayer ? 'PLAYER 2' : 'CPU');
                this.bannerText.setText(name + ' WINS!  PRESS R TO PLAY AGAIN').setVisible(true);
            }
        }
        else
        {
            this.bannerText.setText(reason).setVisible(true);
            this.roundPause = 1250;
            this.time.delayedCall(1200, () =>
            {
                if (!this.matchOver)
                {
                    this.resetRound(true);
                }
            });
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 40) / 1000;

        //  Update shockwaves even during round pause
        for (let i = this.shockwaves.length - 1; i >= 0; i--)
        {
            const sw = this.shockwaves[i];
            sw.r += 240 * dt;
            sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
            if (sw.r >= sw.maxR)
            {
                this.shockwaves.splice(i, 1);
            }
        }

        if (!this.matchOver && this.roundPause <= 0)
        {
            //  15-second IT reversal clock
            this.itTimer -= delta;
            if (this.itTimer <= 0)
            {
                this.itTimer = this.reversalInterval;
                this.itIndex = 1 - this.itIndex;
                const newIt = this.players[this.itIndex];
                this.shockwaves.push({ x: newIt.x, y: newIt.y, r: 10, maxR: 150, color: 0xf43f5e, alpha: 0.95 });
                this.refreshHud();
            }

            //  Wake living rocks as the round drags on
            this.wakeTimer -= delta;
            if (this.wakeTimer <= 0)
            {
                this.wakeRandomRock();
                this.wakeTimer = 3000;
            }

            const inp = this.getPlayerInput();
            const move0 = this.demoMode ? this.computeAiVector(0) : inp.p1;
            const move1 = (this.demoMode || !this.twoPlayer) ? this.computeAiVector(1) : inp.p2;
            const inputs = [ move0, move1 ];

            for (let i = 0; i < 2; i++)
            {
                const p = this.players[i];
                const v = inputs[i];
                const len = Math.hypot(v.x, v.y);
                const speed = i === this.itIndex ? 215 : 200;

                if (len > 0.05)
                {
                    this.moveEntityWithRocks(p, (v.x / len) * speed, (v.y / len) * speed, dt, null);
                }

                p.trail.push({ x: p.x, y: p.y });
                if (p.trail.length > 10)
                {
                    p.trail.shift();
                }
            }

            //  Update Living Rocks
            for (let i = 0; i < this.rocks.length; i++)
            {
                const rock = this.rocks[i];

                if (rock.state === 'waking')
                {
                    rock.wobble -= delta;
                    if (rock.wobble <= 0)
                    {
                        rock.state = 'monster';
                        rock.dirTimer = 0;
                    }
                }
                else if (rock.state === 'monster')
                {
                    rock.energy -= delta;
                    rock.dirTimer -= delta;

                    if (rock.dirTimer <= 0)
                    {
                        //  Steer toward nearest player with slight unpredictable scatter
                        const d0 = Phaser.Math.Distance.Between(rock.x, rock.y, this.players[0].x, this.players[0].y);
                        const d1 = Phaser.Math.Distance.Between(rock.x, rock.y, this.players[1].x, this.players[1].y);
                        const target = d0 < d1 ? this.players[0] : this.players[1];
                        const ang = Math.atan2(target.y - rock.y, target.x - rock.x) + Phaser.Math.FloatBetween(-0.55, 0.55);
                        rock.vx = Math.cos(ang) * 92;
                        rock.vy = Math.sin(ang) * 92;
                        rock.dirTimer = Phaser.Math.Between(450, 900);
                    }

                    this.moveEntityWithRocks(rock, rock.vx, rock.vy, dt, rock);

                    //  Did a Living Rock catch a player? Opponent scores!
                    for (let pIdx = 0; pIdx < 2; pIdx++)
                    {
                        const p = this.players[pIdx];
                        if (Phaser.Math.Distance.Between(rock.x, rock.y, p.x, p.y) < rock.radius + p.radius - 3)
                        {
                            const victim = pIdx === 0 ? 'P1' : (this.twoPlayer ? 'P2' : 'CPU');
                            this.awardPoint(1 - pIdx, 'LIVING ROCK GOT ' + victim + '!', p.x, p.y);
                            break;
                        }
                    }

                    if (rock.energy <= 0)
                    {
                        rock.state = 'stone';
                    }
                }
            }

            //  Check player-to-player tag!
            if (this.roundPause <= 0 && !this.matchOver)
            {
                const p0 = this.players[0];
                const p1 = this.players[1];
                if (Phaser.Math.Distance.Between(p0.x, p0.y, p1.x, p1.y) < p0.radius + p1.radius)
                {
                    const tagger = this.itIndex === 0 ? 'P1' : (this.twoPlayer ? 'P2' : 'CPU');
                    this.awardPoint(this.itIndex, tagger + ' TAGGED!', (p0.x + p1.x) * 0.5, (p0.y + p1.y) * 0.5);
                }
            }
        }
        else if (this.roundPause > 0)
        {
            this.roundPause -= delta;
        }

        this.renderScene(time);
    }

    renderScene (time)
    {
        const g = this.entityGraphics;
        g.clear();

        //  Draw rocks and Living Rock Monsters
        for (let i = 0; i < this.rocks.length; i++)
        {
            const r = this.rocks[i];
            let rx = r.x;
            let ry = r.y;

            if (r.state === 'waking')
            {
                rx += Math.sin(time * 0.06) * 3;
                ry += Math.cos(time * 0.07) * 2;
            }

            //  Drop shadow
            g.fillStyle(0x090b12, 0.45);
            g.fillEllipse(rx, ry + r.radius * 0.72, r.radius * 2.0, r.radius * 0.85);

            if (r.state === 'monster')
            {
                //  Awakened glowing crimson-coral Living Rock
                g.fillRadialGradient(rx - 4, ry - 4, 2, r.radius + 3, [ 0xffa8c2, 0xe11d48, 0x881337 ]);
                g.fillCircle(rx, ry, r.radius + 1);
                g.lineStyle(2, 0xfef08a, 0.9);
                g.strokeCircle(rx, ry, r.radius + 1);

                //  Glowing chasing eyes
                g.fillStyle(0xfef08a, 1);
                g.fillCircle(rx - 5, ry - 2, 3.3);
                g.fillCircle(rx + 5, ry - 2, 3.3);
                g.fillStyle(0x1f0a12, 1);
                g.fillCircle(rx - 5 + Math.sign(r.vx), ry - 2 + Math.sign(r.vy), 1.6);
                g.fillCircle(rx + 5 + Math.sign(r.vx), ry - 2 + Math.sign(r.vy), 1.6);
            }
            else
            {
                const topCol = r.state === 'waking' ? 0xfda4af : 0xf4a0be;
                const botCol = r.state === 'waking' ? 0xbe123c : 0x833857;
                g.fillRadialGradient(rx - 4, ry - 4, 2, r.radius + 2, [ topCol, botCol ]);
                g.fillCircle(rx, ry, r.radius);
                g.lineStyle(1.5, 0xfbcfe8, 0.5);
                g.strokeCircle(rx, ry, r.radius);

                if (r.state === 'waking')
                {
                    g.fillStyle(0xfde047, 0.9);
                    g.fillRect(rx - 7, ry - 3, 5, 2);
                    g.fillRect(rx + 2, ry - 3, 5, 2);
                }
            }
        }

        //  Draw player trails & glowing avatars
        for (let i = 0; i < 2; i++)
        {
            const p = this.players[i];
            const isIt = i === this.itIndex;

            for (let t = 0; t < p.trail.length; t++)
            {
                const pt = p.trail[t];
                const frac = (t + 1) / p.trail.length;
                g.fillStyle(p.color, frac * 0.25);
                g.fillCircle(pt.x, pt.y, p.radius * frac * 0.8);
            }

            if (isIt)
            {
                //  Flashing IT halo
                const pulse = 18 + Math.sin(time * 0.015) * 4;
                g.lineStyle(3, 0xf43f5e, 0.9);
                g.strokeCircle(p.x, p.y, pulse);
                g.lineStyle(1.5, 0xfde047, 0.75);
                g.strokeCircle(p.x, p.y, pulse + 5);
            }

            g.fillRadialGradient(p.x - 3, p.y - 3, 2, p.radius + 2, [ 0xffffff, p.color ]);
            g.fillCircle(p.x, p.y, p.radius);
            g.lineStyle(2, 0xffffff, 0.9);
            g.strokeCircle(p.x, p.y, p.radius);
        }

        //  Draw shockwave rings
        for (let i = 0; i < this.shockwaves.length; i++)
        {
            const sw = this.shockwaves[i];
            g.lineStyle(3, sw.color, sw.alpha);
            g.strokeCircle(sw.x, sw.y, sw.r);
        }

        //  Draw IT reversal countdown bar in top HUD
        const hg = this.hudGraphics;
        hg.clear();
        const pct = Phaser.Math.Clamp(this.itTimer / this.reversalInterval, 0, 1);
        const barW = 240;
        const bx = 400 - barW / 2;
        hg.fillStyle(0x1e293b, 0.9);
        hg.fillRoundedRect(bx, 60, barW, 8, 4);
        const barCol = pct < 0.25 ? 0xf43f5e : 0xfbbf24;
        hg.fillStyle(barCol, 0.95);
        hg.fillRoundedRect(bx, 60, Math.max(4, barW * pct), 8, 4);

        const itName = this.itIndex === 0 ? 'P1' : (this.twoPlayer ? 'P2' : 'CPU');
        this.itStatusText.setText(itName + ' IS IT  •  SWAP IN ' + Math.ceil(this.itTimer / 1000) + 's');
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121420',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
