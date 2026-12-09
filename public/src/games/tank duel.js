//  Tank Duel
//  Inspired by "Tank Duel" by Tom R. Halfhill,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 3, pp. 51-77.
//  Reimagined in Phaser 4 as a tactical woodland artillery skirmish with river bridges, independent
//  mouse-aimed turrets, forest stealth canopies, destructible cottages, and sonar mine-sweeping.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.arena = { x: 30, y: 74, w: 740, h: 454 };
        this.maxShellRange = 360;
        this.riverX = 400;
        this.riverHalfW = 24;
        this.bridges = [
            { y: 174, h: 64 },
            { y: 424, h: 64 }
        ];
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
        this.roundResetTimer = 0;
        this.mousePos = { x: 580, y: 300 };

        this.terrainGraphics = this.add.graphics().setDepth(0);
        this.treadGraphics = this.add.graphics().setDepth(3);
        this.unitGraphics = this.add.graphics().setDepth(7);
        this.canopyGraphics = this.add.graphics().setDepth(13);
        this.fxGraphics = this.add.graphics().setDepth(17);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            lifespan: { min: 280, max: 720 },
            speed: { min: 65, max: 230 },
            scale: { start: 0.48, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(21);

        this.buildHud();
        this.setupInput();
        this.startNewMatch();
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(24);
        bar.fillStyle(0x111f16, 0.95);
        bar.fillRect(0, 0, 800, 66);
        bar.fillRect(0, 536, 800, 64);
        bar.lineStyle(2, 0x4d7c49, 0.85);
        bar.lineBetween(0, 66, 800, 66);
        bar.lineBetween(0, 536, 800, 536);

        this.add.text(400, 18, 'TANK DUEL  •  WOODLAND ARTILLERY', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#d9f99d'
        }).setOrigin(0.5).setDepth(26);

        this.radarStatusText = this.add.text(400, 44, 'SONAR PING [E]: READY', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#6ee7b7'
        }).setOrigin(0.5).setDepth(26);

        this.p1Label = this.add.text(28, 14, 'P1 ARMOR: 3', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#60a5fa'
        }).setDepth(26);

        this.p2Label = this.add.text(772, 14, 'CPU ARMOR: 3', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#fb923c'
        }).setOrigin(1, 0).setDepth(26);

        this.modeBtn = this.add.text(28, 38, 'MODE: 1P vs CPU [M]', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#fde047',
            backgroundColor: '#1f2937cc',
            padding: { x: 6, y: 2 }
        }).setInteractive({ useHandCursor: true }).setDepth(26);

        this.modeBtn.on('pointerdown', () =>
        {
            this.demoMode = false;
            this.twoPlayer = !this.twoPlayer;
            this.startNewMatch();
        });

        this.demoBadge = this.add.text(772, 38, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#93c5fd'
        }).setOrigin(1, 0).setDepth(26);

        this.reserveGraphics = this.add.graphics().setDepth(26);

        this.bannerText = this.add.text(400, 300, '', {
            fontFamily: 'monospace',
            fontSize: '21px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#0e1b13ee',
            padding: { x: 18, y: 10 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 574, 'WASD/Arrows drive hull  •  Mouse aims turret, Click/SPACE fires artillery  •  E sonar minesweep  •  M 1P/2P  •  R reset', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#d1fae5'
        }).setOrigin(0.5).setDepth(26);
    }

    setupInput ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D,E,F');
        this.keySpace = this.input.keyboard.addKey('SPACE');
        this.keyEnter = this.input.keyboard.addKey('ENTER');

        this.input.on('pointermove', (pointer) =>
        {
            this.mousePos.x = pointer.x;
            this.mousePos.y = pointer.y;
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (pointer.y < 66 || pointer.y > 536)
            {
                return;
            }
            this.claimControl();
            if (pointer.rightButtonDown())
            {
                this.triggerSonarPing(0);
            }
            else
            {
                this.tryFire(0);
            }
        });

        this.keySpace.on('down', () =>
        {
            this.claimControl();
            this.tryFire(0);
        });

        this.wasd.F.on('down', () =>
        {
            this.claimControl();
            this.tryFire(0);
        });

        this.wasd.E.on('down', () =>
        {
            this.claimControl();
            this.triggerSonarPing(0);
        });

        this.keyEnter.on('down', () =>
        {
            this.claimControl();
            this.tryFire(this.twoPlayer ? 1 : 0);
        });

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

    claimControl ()
    {
        if (this.demoMode)
        {
            this.demoMode = false;
            this.startNewMatch();
        }
    }

    startNewMatch ()
    {
        this.matchOver = false;
        this.bannerText.setVisible(false);
        this.lives = [ 3, 3 ];
        this.shells = [];
        this.blasts = [];
        this.craters = [];
        this.treadMarks = [];
        this.sonarWaves = [];
        this.sonarCooldown = 0;
        this.roundResetTimer = 0;

        this.buildBattlefield();
        this.spawnTanks();
        this.refreshHud();
    }

    buildBattlefield ()
    {
        //  Destructible timber cottages (2 hits turns a cottage into passable rubble!)
        this.buildings = [
            { x: 215, y: 158, w: 60, h: 46, roof: 0xb45309, hp: 2 },
            { x: 525, y: 158, w: 60, h: 46, roof: 0x9a3412, hp: 2 },
            { x: 215, y: 392, w: 60, h: 46, roof: 0x92400e, hp: 2 },
            { x: 525, y: 392, w: 60, h: 46, roof: 0xb45309, hp: 2 }
        ];

        //  Dense woodland camouflage groves on both banks of the river
        this.trees = [];
        const groves = [
            { cx: 150, cy: 298 },
            { cx: 300, cy: 288 },
            { cx: 500, cy: 288 },
            { cx: 650, cy: 298 },
            { cx: 295, cy: 128 },
            { cx: 505, cy: 472 }
        ];

        for (let i = 0; i < groves.length; i++)
        {
            const g = groves[i];
            for (let t = 0; t < 4; t++)
            {
                const ang = (t / 4) * Math.PI * 2 + i * 0.5;
                const dist = t === 0 ? 0 : Phaser.Math.Between(18, 26);
                this.trees.push({
                    x: g.cx + Math.cos(ang) * dist,
                    y: g.cy + Math.sin(ang) * dist,
                    r: Phaser.Math.Between(22, 28),
                    shade: Phaser.Utils.Array.GetRandom([ 0x15803d, 0x166534, 0x1e7e34 ])
                });
            }
        }

        //  4 hidden open-grass mines (never under trees, cottages, or in the river!)
        this.mines = [];
        let tries = 0;
        while (this.mines.length < 4 && tries < 240)
        {
            tries++;
            const mx = Phaser.Math.Between(this.arena.x + 115, this.arena.x + this.arena.w - 115);
            const my = Phaser.Math.Between(this.arena.y + 60, this.arena.y + this.arena.h - 60);

            if (Math.abs(mx - this.riverX) < this.riverHalfW + 34)
            {
                continue;
            }
            if (this.isPointInBuilding(mx, my, 24) || this.isPointUnderTree(mx, my, 16))
            {
                continue;
            }

            let tooClose = false;
            for (let i = 0; i < this.mines.length; i++)
            {
                if (Phaser.Math.Distance.Between(mx, my, this.mines[i].x, this.mines[i].y) < 88)
                {
                    tooClose = true;
                    break;
                }
            }

            if (!tooClose)
            {
                this.mines.push({ x: mx, y: my, armed: true, revealedTimer: 0 });
            }
        }
    }

    isPointInRiver (x, y, pad)
    {
        if (Math.abs(x - this.riverX) > this.riverHalfW + pad)
        {
            return false;
        }
        //  Wooden plank bridges allow crossing over the river!
        for (let i = 0; i < this.bridges.length; i++)
        {
            const br = this.bridges[i];
            if (y >= br.y - br.h * 0.5 + pad * 0.4 && y <= br.y + br.h * 0.5 - pad * 0.4)
            {
                return false;
            }
        }
        return true;
    }

    isPointInBuilding (x, y, pad)
    {
        for (let i = 0; i < this.buildings.length; i++)
        {
            const b = this.buildings[i];
            if (b.hp <= 0)
            {
                continue;
            }
            if (x > b.x - pad && x < b.x + b.w + pad && y > b.y - pad && y < b.y + b.h + pad)
            {
                return true;
            }
        }
        return false;
    }

    isPointUnderTree (x, y, pad)
    {
        for (let i = 0; i < this.trees.length; i++)
        {
            const t = this.trees[i];
            if (Phaser.Math.Distance.Between(x, y, t.x, t.y) < t.r + pad)
            {
                return true;
            }
        }
        return false;
    }

    spawnTanks ()
    {
        this.tanks = [
            {
                id: 0,
                x: this.arena.x + 62,
                y: 298,
                hullAngle: 0,
                turretAngle: 0,
                speed: 0,
                radius: 15,
                alive: true,
                cooldown: 0,
                telegraph: 0,
                concealed: false,
                bodyColor: 0x2563eb,
                trimColor: 0xbfdbfe,
                aiStateTimer: 0,
                aiGoal: { x: 280, y: 174 },
                lastSeenEnemy: null
            },
            {
                id: 1,
                x: this.arena.x + this.arena.w - 62,
                y: 298,
                hullAngle: Math.PI,
                turretAngle: Math.PI,
                speed: 0,
                radius: 15,
                alive: true,
                cooldown: 1100,
                telegraph: 0,
                concealed: false,
                bodyColor: 0xea580c,
                trimColor: 0xfed7aa,
                aiStateTimer: 0,
                aiGoal: { x: 520, y: 424 },
                lastSeenEnemy: null
            }
        ];
    }

    triggerSonarPing (tankIdx)
    {
        if (this.matchOver || this.roundResetTimer > 0)
        {
            return;
        }
        if (tankIdx === 0 && this.sonarCooldown > 0)
        {
            return;
        }
        const t = this.tanks[tankIdx];
        if (!t.alive)
        {
            return;
        }

        if (tankIdx === 0)
        {
            this.sonarCooldown = 4800;
        }

        this.sonarWaves.push({ x: t.x, y: t.y, r: 10, maxR: 290, alpha: 0.9 });

        //  Reveal any hidden mines within sonar radius for 4 seconds!
        for (let i = 0; i < this.mines.length; i++)
        {
            const m = this.mines[i];
            if (m.armed && Phaser.Math.Distance.Between(t.x, t.y, m.x, m.y) < 290)
            {
                m.revealedTimer = 4200;
            }
        }
        this.refreshHud();
    }

    tryFire (idx)
    {
        if (this.matchOver || this.roundResetTimer > 0)
        {
            return;
        }

        const t = this.tanks[idx];
        if (!t.alive || t.cooldown > 0)
        {
            return;
        }

        t.cooldown = (idx === 0 && !this.demoMode) ? 620 : 1650;
        const barrelLen = 21;
        const sx = t.x + Math.cos(t.turretAngle) * barrelLen;
        const sy = t.y + Math.sin(t.turretAngle) * barrelLen;

        //  Determine ballistic target distance (clamped to Halfhill's limited cannon range!)
        let targetDist = this.maxShellRange;
        if (idx === 0 && !this.demoMode && !this.twoPlayer)
        {
            targetDist = Phaser.Math.Clamp(Phaser.Math.Distance.Between(t.x, t.y, this.mousePos.x, this.mousePos.y), 75, this.maxShellRange);
        }
        else
        {
            const foe = this.tanks[1 - idx];
            targetDist = Phaser.Math.Clamp(Phaser.Math.Distance.Between(t.x, t.y, foe.x, foe.y), 95, this.maxShellRange);
        }

        this.shells.push({
            owner: idx,
            startX: sx,
            startY: sy,
            x: sx,
            y: sy,
            vx: Math.cos(t.turretAngle) * 330,
            vy: Math.sin(t.turretAngle) * 330,
            traveled: 0,
            maxDist: targetDist,
            color: idx === 0 ? 0x7dd3fc : 0xfdba74
        });

        this.particles.explode(7, sx, sy);
    }

    explodeShell (x, y, owner)
    {
        this.particles.explode(18, x, y);
        this.blasts.push({ x, y, r: 6, maxR: 34, alpha: 0.9 });
        this.craters.push({ x, y, r: 12 });
        if (this.craters.length > 18)
        {
            this.craters.shift();
        }

        //  Splash damage can detonate nearby hidden mines!
        for (let i = 0; i < this.mines.length; i++)
        {
            const m = this.mines[i];
            if (m.armed && Phaser.Math.Distance.Between(x, y, m.x, m.y) < 34)
            {
                m.armed = false;
                this.particles.explode(30, m.x, m.y);
                this.blasts.push({ x: m.x, y: m.y, r: 10, maxR: 54, alpha: 1 });
                this.craters.push({ x: m.x, y: m.y, r: 19 });
            }
        }

        //  Check enemy tank hit inside artillery blast radius
        const foeIdx = 1 - owner;
        const foe = this.tanks[foeIdx];
        if (foe.alive && Phaser.Math.Distance.Between(x, y, foe.x, foe.y) < foe.radius + 18)
        {
            const hitter = owner === 0 ? 'P1' : (this.twoPlayer ? 'P2' : 'CPU');
            this.destroyTank(foeIdx, hitter + ' ARTILLERY DIRECT HIT!');
        }
    }

    destroyTank (victimIdx, reason)
    {
        const victim = this.tanks[victimIdx];
        if (!victim.alive)
        {
            return;
        }

        victim.alive = false;
        this.lives[victimIdx] = Math.max(0, this.lives[victimIdx] - 1);
        this.particles.explode(38, victim.x, victim.y);
        this.blasts.push({ x: victim.x, y: victim.y, r: 10, maxR: 60, alpha: 1 });
        this.craters.push({ x: victim.x, y: victim.y, r: 18 });
        this.refreshHud();

        if (this.lives[victimIdx] <= 0)
        {
            if (this.demoMode)
            {
                this.roundResetTimer = 1400;
                this.time.delayedCall(1350, () =>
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
                const winner = victimIdx === 0 ? (this.twoPlayer ? 'PLAYER 2' : 'CPU') : 'PLAYER 1';
                this.bannerText.setText(reason + '\n' + winner + ' WINS THE SKIRMISH! PRESS R').setVisible(true);
            }
        }
        else
        {
            this.bannerText.setText(reason).setVisible(true);
            this.roundResetTimer = 1450;
            this.time.delayedCall(1400, () =>
            {
                if (!this.matchOver)
                {
                    this.shells = [];
                    this.bannerText.setVisible(false);
                    this.spawnTanks();
                }
            });
        }
    }

    refreshHud ()
    {
        this.p1Label.setText('P1 ARMOR: ' + this.lives[0]);
        this.p2Label.setText((this.twoPlayer ? 'P2' : 'CPU') + ' ARMOR: ' + this.lives[1]);
        this.modeBtn.setText('MODE: ' + (this.twoPlayer ? '2P LOCAL [M]' : '1P vs CPU [M]'));
        this.demoBadge.setText(this.demoMode ? 'AUTO DEMO' : (this.tanks[0] && this.tanks[0].concealed ? 'STEALTH COVER' : 'IN THE OPEN'));

        if (this.sonarCooldown > 0)
        {
            this.radarStatusText.setText('SONAR PING [E]: ' + (this.sonarCooldown / 1000).toFixed(1) + 's').setColor('#94a3b8');
        }
        else
        {
            this.radarStatusText.setText('SONAR PING [E]: READY').setColor('#6ee7b7');
        }

        const rg = this.reserveGraphics;
        rg.clear();

        for (let side = 0; side < 2; side++)
        {
            const baseX = side === 0 ? 44 : 756;
            const dir = side === 0 ? 1 : -1;
            const color = side === 0 ? 0x60a5fa : 0xfb923c;

            for (let slot = 0; slot < 3; slot++)
            {
                const sx = baseX + dir * slot * 30;
                const sy = 550;

                if (slot < this.lives[side])
                {
                    rg.fillStyle(color, 0.95);
                    rg.fillRoundedRect(sx - 9, sy - 6, 18, 12, 3);
                    rg.fillStyle(0xffffff, 0.9);
                    rg.fillRect(sx - 2, sy - 2, 10 * dir, 4);
                }
                else
                {
                    rg.lineStyle(2.5, 0xe2e8f0, 0.85);
                    rg.lineBetween(sx, sy - 7, sx, sy + 7);
                    rg.lineBetween(sx - 5, sy - 2, sx + 5, sy - 2);
                }
            }
        }
    }

    driveHull (tank, moveX, moveY, dt)
    {
        const mag = Math.hypot(moveX, moveY);
        if (mag > 0.05)
        {
            const targetAngle = Math.atan2(moveY, moveX);
            const diff = Phaser.Math.Angle.Wrap(targetAngle - tank.hullAngle);
            tank.hullAngle += Phaser.Math.Clamp(diff, -5.2 * dt, 5.2 * dt);

            const spd = 114;
            tank.speed = spd;
            const nx = Phaser.Math.Clamp(tank.x + (moveX / mag) * spd * dt, this.arena.x + tank.radius + 4, this.arena.x + this.arena.w - tank.radius - 4);
            const ny = Phaser.Math.Clamp(tank.y + (moveY / mag) * spd * dt, this.arena.y + tank.radius + 4, this.arena.y + this.arena.h - tank.radius - 4);

            if (!this.isPointInBuilding(nx, tank.y, tank.radius) && !this.isPointInRiver(nx, tank.y, tank.radius))
            {
                tank.x = nx;
            }
            if (!this.isPointInBuilding(tank.x, ny, tank.radius) && !this.isPointInRiver(tank.x, ny, tank.radius))
            {
                tank.y = ny;
            }

            if (Math.random() < 0.35)
            {
                this.treadMarks.push({ x: tank.x, y: tank.y });
                if (this.treadMarks.length > 85)
                {
                    this.treadMarks.shift();
                }
            }
        }
        else
        {
            tank.speed = 0;
        }

        tank.concealed = this.isPointUnderTree(tank.x, tank.y, -4);

        //  Hidden mine check (mines are only placed in open grass!)
        for (let i = 0; i < this.mines.length; i++)
        {
            const m = this.mines[i];
            if (m.armed && Phaser.Math.Distance.Between(tank.x, tank.y, m.x, m.y) < tank.radius + 7)
            {
                m.armed = false;
                this.craters.push({ x: m.x, y: m.y, r: 20 });
                const label = tank.id === 0 ? 'P1' : (this.twoPlayer ? 'P2' : 'CPU');
                this.destroyTank(tank.id, label + ' TRIGGERED A HIDDEN MINE!');
                return;
            }
        }
    }

    updateAiTank (idx, dt, delta)
    {
        const me = this.tanks[idx];
        const foe = this.tanks[1 - idx];
        if (!me.alive || !foe.alive)
        {
            return;
        }

        //  AI only knows exact enemy location when enemy is NOT cloaked under forest cover!
        if (!foe.concealed)
        {
            me.lastSeenEnemy = { x: foe.x, y: foe.y };
        }

        me.aiStateTimer -= delta;
        if (me.aiStateTimer <= 0 || Phaser.Math.Distance.Between(me.x, me.y, me.aiGoal.x, me.aiGoal.y) < 32)
        {
            me.aiStateTimer = Phaser.Math.Between(1800, 3200);
            const bankSide = idx === 0 ? (Math.random() < 0.7 ? -1 : 1) : (Math.random() < 0.7 ? 1 : -1);
            me.aiGoal = {
                x: this.riverX + bankSide * Phaser.Math.Between(90, 290),
                y: Phaser.Math.Between(this.arena.y + 60, this.arena.y + this.arena.h - 60)
            };
        }

        //  If crossing the river, steer toward the nearest wooden plank bridge!
        let steerTarget = me.aiGoal;
        const needCross = (me.x < this.riverX && me.aiGoal.x > this.riverX) || (me.x > this.riverX && me.aiGoal.x < this.riverX);
        if (needCross && Math.abs(me.x - this.riverX) > 20)
        {
            const br = Math.abs(me.y - this.bridges[0].y) < Math.abs(me.y - this.bridges[1].y) ? this.bridges[0] : this.bridges[1];
            steerTarget = { x: this.riverX, y: br.y };
        }

        const dx = steerTarget.x - me.x;
        const dy = steerTarget.y - me.y;
        this.driveHull(me, dx, dy, dt);

        //  Independent turret tracking & fair firing telegraph
        const aimPt = me.lastSeenEnemy || { x: this.riverX, y: 298 };
        const desiredTurret = Math.atan2(aimPt.y - me.y, aimPt.x - me.x);
        const tDiff = Phaser.Math.Angle.Wrap(desiredTurret - me.turretAngle);
        me.turretAngle += Phaser.Math.Clamp(tDiff, -2.6 * dt, 2.6 * dt);

        const dist = Phaser.Math.Distance.Between(me.x, me.y, foe.x, foe.y);
        const canEngage = !foe.concealed && dist <= this.maxShellRange - 12 && Math.abs(tDiff) < 0.16;

        if (canEngage && me.cooldown <= 0)
        {
            me.telegraph += delta;
            if (me.telegraph >= 420)
            {
                me.telegraph = 0;
                this.tryFire(idx);
            }
        }
        else
        {
            me.telegraph = Math.max(0, me.telegraph - delta * 2);
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 40) / 1000;

        if (this.roundResetTimer > 0)
        {
            this.roundResetTimer -= delta;
        }
        if (this.sonarCooldown > 0)
        {
            this.sonarCooldown = Math.max(0, this.sonarCooldown - delta);
            this.refreshHud();
        }

        for (let i = this.sonarWaves.length - 1; i >= 0; i--)
        {
            const sw = this.sonarWaves[i];
            sw.r += 340 * dt;
            sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
            if (sw.r >= sw.maxR)
            {
                this.sonarWaves.splice(i, 1);
            }
        }

        for (let i = this.blasts.length - 1; i >= 0; i--)
        {
            const bl = this.blasts[i];
            bl.r += 160 * dt;
            bl.alpha = Math.max(0, 1 - bl.r / bl.maxR);
            if (bl.r >= bl.maxR)
            {
                this.blasts.splice(i, 1);
            }
        }

        for (let i = 0; i < this.mines.length; i++)
        {
            if (this.mines[i].revealedTimer > 0)
            {
                this.mines[i].revealedTimer -= delta;
            }
        }

        if (!this.matchOver && this.roundResetTimer <= 0)
        {
            const anyKey = this.wasd.W.isDown || this.wasd.A.isDown || this.wasd.S.isDown || this.wasd.D.isDown ||
                this.cursors.up.isDown || this.cursors.down.isDown || this.cursors.left.isDown || this.cursors.right.isDown;

            if (anyKey && this.demoMode)
            {
                this.claimControl();
                return;
            }

            for (let i = 0; i < 2; i++)
            {
                if (this.tanks[i].cooldown > 0)
                {
                    this.tanks[i].cooldown -= delta;
                }
            }

            if (this.demoMode)
            {
                this.updateAiTank(0, dt, delta);
                this.updateAiTank(1, dt, delta);
                if (Math.random() < 0.008 && this.sonarWaves.length === 0)
                {
                    this.triggerSonarPing(0);
                }
            }
            else
            {
                const p1 = this.tanks[0];
                if (p1.alive)
                {
                    const mx = ((this.wasd.D.isDown || (!this.twoPlayer && this.cursors.right.isDown)) ? 1 : 0) -
                        ((this.wasd.A.isDown || (!this.twoPlayer && this.cursors.left.isDown)) ? 1 : 0);
                    const my = ((this.wasd.S.isDown || (!this.twoPlayer && this.cursors.down.isDown)) ? 1 : 0) -
                        ((this.wasd.W.isDown || (!this.twoPlayer && this.cursors.up.isDown)) ? 1 : 0);
                    this.driveHull(p1, mx, my, dt);

                    if (this.twoPlayer)
                    {
                        p1.turretAngle = p1.hullAngle;
                    }
                    else
                    {
                        const aim = Math.atan2(this.mousePos.y - p1.y, this.mousePos.x - p1.x);
                        const diff = Phaser.Math.Angle.Wrap(aim - p1.turretAngle);
                        p1.turretAngle += Phaser.Math.Clamp(diff, -7.5 * dt, 7.5 * dt);
                    }
                }

                if (this.twoPlayer)
                {
                    const p2 = this.tanks[1];
                    if (p2.alive)
                    {
                        const mx = (this.cursors.right.isDown ? 1 : 0) - (this.cursors.left.isDown ? 1 : 0);
                        const my = (this.cursors.down.isDown ? 1 : 0) - (this.cursors.up.isDown ? 1 : 0);
                        this.driveHull(p2, mx, my, dt);
                        p2.turretAngle = p2.hullAngle;
                    }
                }
                else
                {
                    this.updateAiTank(1, dt, delta);
                }
            }

            //  Ramming collision destroys the charging rammer (exact Halfhill rule!)
            const t0 = this.tanks[0];
            const t1 = this.tanks[1];
            if (t0.alive && t1.alive && Phaser.Math.Distance.Between(t0.x, t0.y, t1.x, t1.y) < t0.radius + t1.radius - 2)
            {
                const rammer = t0.speed >= t1.speed ? 0 : 1;
                const name = rammer === 0 ? 'P1' : (this.twoPlayer ? 'P2' : 'CPU');
                this.destroyTank(rammer, name + ' RAMMED ENEMY ARMOR!');
            }

            //  Update parabolic artillery shells
            for (let i = this.shells.length - 1; i >= 0; i--)
            {
                const s = this.shells[i];
                const stepX = s.vx * dt;
                const stepY = s.vy * dt;
                s.x += stepX;
                s.y += stepY;
                s.traveled += Math.hypot(stepX, stepY);

                //  Check destructible cottage collision
                let hitCottage = false;
                for (let b = 0; b < this.buildings.length; b++)
                {
                    const c = this.buildings[b];
                    if (c.hp > 0 && s.x > c.x && s.x < c.x + c.w && s.y > c.y && s.y < c.y + c.h)
                    {
                        c.hp--;
                        hitCottage = true;
                        break;
                    }
                }

                const foe = this.tanks[1 - s.owner];
                const directHit = foe.alive && Phaser.Math.Distance.Between(s.x, s.y, foe.x, foe.y) < foe.radius + 5;
                const out = s.x < this.arena.x || s.x > this.arena.x + this.arena.w || s.y < this.arena.y || s.y > this.arena.y + this.arena.h;

                if (hitCottage || directHit || out || s.traveled >= s.maxDist)
                {
                    this.explodeShell(s.x, s.y, s.owner);
                    this.shells.splice(i, 1);
                }
            }
        }

        this.renderBattlefield(time);
    }

    renderBattlefield (time)
    {
        //  Dynamic terrain: woodland meadow, shimmering blue river, wooden plank bridges, and cottages
        const bg = this.terrainGraphics;
        bg.clear();

        bg.fillRadialGradient(400, 300, 60, 460, [ 0x477738, 0x244221 ]);
        bg.fillRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h);

        //  Shimmering river bisecting the valley
        bg.fillStyle(0x785a3a, 0.85);
        bg.fillRect(this.riverX - this.riverHalfW - 5, this.arena.y, (this.riverHalfW + 5) * 2, this.arena.h);
        bg.fillLinearGradient(this.riverX - this.riverHalfW, 0, this.riverX + this.riverHalfW, 0, [ 0x0369a1, 0x38bdf8, 0x0369a1 ]);
        bg.fillRect(this.riverX - this.riverHalfW, this.arena.y, this.riverHalfW * 2, this.arena.h);

        //  Animated river water ripples
        bg.lineStyle(1.5, 0xe0f2fe, 0.35);
        const rippleShift = (time * 0.04) % 36;
        for (let ry = this.arena.y + rippleShift; ry < this.arena.y + this.arena.h; ry += 36)
        {
            bg.lineBetween(this.riverX - 10, ry, this.riverX + 10, ry + 6);
        }

        //  Two wooden plank bridges spanning the river
        for (let i = 0; i < this.bridges.length; i++)
        {
            const br = this.bridges[i];
            const bx = this.riverX - this.riverHalfW - 10;
            const bw = (this.riverHalfW + 10) * 2;
            const by = br.y - br.h * 0.5;

            bg.fillStyle(0x5c361a, 1);
            bg.fillRoundedRect(bx, by, bw, br.h, 4);
            bg.lineStyle(2, 0x92400e, 0.9);
            for (let px = bx + 8; px < bx + bw; px += 10)
            {
                bg.lineBetween(px, by + 2, px, by + br.h - 2);
            }
            bg.lineStyle(3, 0xd6b07c, 0.85);
            bg.lineBetween(bx, by, bx + bw, by);
            bg.lineBetween(bx, by + br.h, bx + bw, by + br.h);
        }

        //  Arena border
        bg.lineStyle(3, 0x86efac, 0.45);
        bg.strokeRect(this.arena.x, this.arena.y, this.arena.w, this.arena.h);

        //  Destructible cottages & scorched rubble
        for (let i = 0; i < this.buildings.length; i++)
        {
            const b = this.buildings[i];
            if (b.hp <= 0)
            {
                bg.fillStyle(0x292524, 0.72);
                bg.fillRoundedRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8, 6);
                bg.fillStyle(0x78716c, 0.65);
                bg.fillRect(b.x + 10, b.y + 12, 14, 8);
                bg.fillRect(b.x + 32, b.y + 24, 16, 9);
                continue;
            }

            bg.fillStyle(0x0b170c, 0.42);
            bg.fillRoundedRect(b.x + 6, b.y + 7, b.w, b.h, 5);
            bg.fillStyle(0xd6d3d1, 1);
            bg.fillRoundedRect(b.x, b.y, b.w, b.h, 4);
            bg.fillLinearGradient(b.x, b.y, b.x, b.y + b.h, [ b.roof, 0x5c200b ]);
            bg.fillRoundedRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6, 3);
            bg.lineStyle(2, 0xfde68a, 0.5);
            bg.lineBetween(b.x + 6, b.y + b.h * 0.5, b.x + b.w - 6, b.y + b.h * 0.5);

            if (b.hp === 1)
            {
                //  Damage scorch crack after 1 artillery hit!
                bg.lineStyle(2.5, 0x1c1917, 0.9);
                bg.lineBetween(b.x + 12, b.y + 8, b.x + b.w - 14, b.y + b.h - 10);
                bg.fillStyle(0x1c1917, 0.55);
                bg.fillCircle(b.x + b.w * 0.5, b.y + b.h * 0.5, 9);
            }
        }

        //  Tread tracks and craters
        const tg = this.treadGraphics;
        tg.clear();
        for (let i = 0; i < this.treadMarks.length; i++)
        {
            tg.fillStyle(0x1b2e17, 0.34);
            tg.fillCircle(this.treadMarks[i].x, this.treadMarks[i].y, 4);
        }
        for (let i = 0; i < this.craters.length; i++)
        {
            const c = this.craters[i];
            tg.fillRadialGradient(c.x, c.y, 2, c.r, [ { color: 0x1c1917, alpha: 0.9 }, { color: 0x443225, alpha: 0.15 } ]);
            tg.fillCircle(c.x, c.y, c.r);
        }

        //  Draw tanks (with independent hull & turret) + parabolic artillery shells
        const ug = this.unitGraphics;
        ug.clear();

        //  Draw player cannon-range aiming reticle in 1P live mode
        const p1 = this.tanks[0];
        if (!this.demoMode && !this.twoPlayer && p1.alive)
        {
            const dist = Phaser.Math.Clamp(Phaser.Math.Distance.Between(p1.x, p1.y, this.mousePos.x, this.mousePos.y), 75, this.maxShellRange);
            const rx = p1.x + Math.cos(p1.turretAngle) * dist;
            const ry = p1.y + Math.sin(p1.turretAngle) * dist;
            ug.lineStyle(1.5, 0x7dd3fc, 0.32);
            ug.strokeCircle(p1.x, p1.y, this.maxShellRange);
            ug.lineStyle(2, 0xfef08a, 0.78);
            ug.strokeCircle(rx, ry, 11);
            ug.lineBetween(rx - 15, ry, rx + 15, ry);
            ug.lineBetween(rx, ry - 15, rx, ry + 15);
        }

        for (let i = 0; i < 2; i++)
        {
            const t = this.tanks[i];
            if (!t.alive)
            {
                continue;
            }

            const alpha = t.concealed ? 0.46 : 1.0;
            const hCos = Math.cos(t.hullAngle);
            const hSin = Math.sin(t.hullAngle);
            const tCos = Math.cos(t.turretAngle);
            const tSin = Math.sin(t.turretAngle);

            const drawHullRect = (ox, oy, w, h, fill) =>
            {
                const hw = w * 0.5;
                const hh = h * 0.5;
                const pts = [
                    { x: ox - hw, y: oy - hh },
                    { x: ox + hw, y: oy - hh },
                    { x: ox + hw, y: oy + hh },
                    { x: ox - hw, y: oy + hh }
                ].map(p => ({
                    x: t.x + p.x * hCos - p.y * hSin,
                    y: t.y + p.x * hSin + p.y * hCos
                }));
                ug.fillStyle(fill, alpha);
                ug.fillPoints(pts, true);
            };

            drawHullRect(0, -11, 29, 6, 0x1e293b);
            drawHullRect(0, 11, 29, 6, 0x1e293b);
            drawHullRect(0, 0, 27, 18, t.bodyColor);

            //  Independent rotating turret & long artillery barrel
            ug.fillStyle(t.trimColor, alpha);
            ug.fillCircle(t.x, t.y, 7.5);
            ug.lineStyle(4.5, t.trimColor, alpha);
            ug.lineBetween(t.x, t.y, t.x + tCos * 22, t.y + tSin * 22);

            if (t.telegraph > 40)
            {
                ug.lineStyle(2, 0xfef08a, 0.9);
                ug.strokeCircle(t.x + tCos * 22, t.y + tSin * 22, 6);
            }
        }

        //  Artillery shells with parabolic loft height & ground shadow
        for (let i = 0; i < this.shells.length; i++)
        {
            const s = this.shells[i];
            const frac = Phaser.Math.Clamp(s.traveled / s.maxDist, 0, 1);
            const arcLift = Math.sin(frac * Math.PI) * 22;

            ug.fillStyle(0x091209, 0.45);
            ug.fillEllipse(s.x, s.y + 3, 9, 5);

            ug.fillStyle(s.color, 1);
            ug.fillCircle(s.x, s.y - arcLift, 4.5 + arcLift * 0.08);
            ug.fillStyle(0xffffff, 0.9);
            ug.fillCircle(s.x, s.y - arcLift, 2.2);
        }

        //  Translucent woodland canopies rendered above tanks for true forest stealth!
        const cg = this.canopyGraphics;
        cg.clear();

        for (let i = 0; i < this.trees.length; i++)
        {
            const tr = this.trees[i];
            cg.fillStyle(0x0b1a0c, 0.3);
            cg.fillCircle(tr.x + 5, tr.y + 6, tr.r);
            cg.fillRadialGradient(tr.x - 6, tr.y - 6, 3, tr.r + 2, [ { color: 0x4ade80, alpha: 0.76 }, { color: tr.shade, alpha: 0.88 } ]);
            cg.fillCircle(tr.x, tr.y, tr.r);
            cg.lineStyle(1.5, 0x86efac, 0.35);
            cg.strokeCircle(tr.x, tr.y, tr.r);
        }

        //  Sonar waves, revealed hidden mines, and blast rings
        const fg = this.fxGraphics;
        fg.clear();

        for (let i = 0; i < this.sonarWaves.length; i++)
        {
            const sw = this.sonarWaves[i];
            fg.lineStyle(3, 0x4ade80, sw.alpha);
            fg.strokeCircle(sw.x, sw.y, sw.r);
        }

        for (let i = 0; i < this.blasts.length; i++)
        {
            const bl = this.blasts[i];
            fg.lineStyle(3.5, 0xfef08a, bl.alpha);
            fg.strokeCircle(bl.x, bl.y, bl.r);
        }

        for (let i = 0; i < this.mines.length; i++)
        {
            const m = this.mines[i];
            if (!m.armed)
            {
                continue;
            }
            const near = (this.tanks[0].alive && Phaser.Math.Distance.Between(this.tanks[0].x, this.tanks[0].y, m.x, m.y) < 52);
            if (m.revealedTimer > 0 || near)
            {
                const pulse = 0.55 + 0.45 * Math.sin(time * 0.018);
                fg.fillStyle(0xef4444, pulse * 0.9);
                fg.fillCircle(m.x, m.y, 7);
                fg.lineStyle(2, 0xfef08a, pulse);
                fg.strokeCircle(m.x, m.y, 11);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#111f16',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
