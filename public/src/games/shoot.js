//  Shoot
//  Inspired by "Shoot" by John H. Palevich,
//  COMPUTE!'s First Book of Atari Games (COMPUTE! Publications, 1983), Part 5, pp. 200-206.
//  Reimagined in Phaser 4 with Sky + SkyStars, 8 flying aircraft rows, mid-flight missile steering, and time bonuses.

class Example extends Phaser.Scene
{
    constructor ()
    {
        super();

        this.rowCount = 8;
        this.firstRowY = 104;
        this.rowGap = 44;
    }

    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.demoMode = true;
        this.highScore = 0;

        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            this.sky = this.add.sky([ 0x080c24, 0x172554, 0x312e81, 0x7c2d12 ]).setBandHeight(150).setDepth(0);
            this.sky.addStars({ count: 130, is3D: false });
        }

        this.bgGraphics = this.add.graphics().setDepth(4);
        this.entityGraphics = this.add.graphics().setDepth(10);

        this.particles = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white', 'blue' ],
            lifespan: { min: 260, max: 680 },
            speed: { min: 65, max: 240 },
            scale: { start: 0.45, end: 0 },
            alpha: { start: 1, end: 0 },
            blendMode: 'ADD',
            emitting: false
        }).setDepth(18);

        this.drawHorizon();
        this.buildHud();
        this.setupInput();
        this.startNewGame(true);
    }

    drawHorizon ()
    {
        const g = this.bgGraphics;

        //  Twilight ridge silhouette at bottom
        g.fillLinearGradient(0, 492, 0, 600, [ 0x1e1b2e, 0x090b14 ]);
        g.fillRect(0, 498, 800, 102);
        g.fillStyle(0x161428, 1);
        g.fillTriangle(0, 498, 110, 466, 230, 498);
        g.fillTriangle(560, 498, 690, 460, 800, 498);
        g.lineStyle(2, 0xf97316, 0.55);
        g.lineBetween(0, 498, 800, 498);
    }

    buildHud ()
    {
        const bar = this.add.graphics().setDepth(20);
        bar.fillStyle(0x070a18, 0.85);
        bar.fillRect(0, 0, 800, 64);
        bar.lineStyle(1.5, 0x38bdf8, 0.45);
        bar.lineBetween(0, 64, 800, 64);

        //  Faithful p. 201 Atari color-coded triplet: Green Score, Red High Score, Yellow Timer!
        this.scoreText = this.add.text(120, 16, 'SCORE\n0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#4ade80',
            align: 'center'
        }).setOrigin(0.5, 0).setDepth(24);

        this.highText = this.add.text(400, 16, 'HIGH\n0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#f87171',
            align: 'center'
        }).setOrigin(0.5, 0).setDepth(24);

        this.timeText = this.add.text(680, 16, 'TIME\n45', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#fde047',
            align: 'center'
        }).setOrigin(0.5, 0).setDepth(24);

        this.rackText = this.add.text(400, 72, 'RACK TIMER: 30s  •  CLEAR FOR +50 BONUS', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#bae6fd'
        }).setOrigin(0.5, 0).setDepth(24);

        this.modeBadge = this.add.text(780, 520, 'AUTO DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#fde047'
        }).setOrigin(1, 0).setDepth(24);

        this.legendText = this.add.text(20, 520, 'HELI: 5   JET: 10   SAUCER: 25   (+1s PER 15 PTS)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setDepth(24);

        this.popupText = this.add.text(400, 264, '', {
            fontFamily: 'monospace',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#fef08a',
            backgroundColor: '#070a18dd',
            padding: { x: 16, y: 10 },
            align: 'center'
        }).setOrigin(0.5).setDepth(30).setVisible(false);

        this.add.text(400, 574, 'Left/Right (A/D or Mouse) aim cannon & STEER missile in flight!  •  SPACE / Click fire  •  R restart', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#e2e8f0'
        }).setOrigin(0.5).setDepth(24);
    }

    setupInput ()
    {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keysAD = this.input.keyboard.addKeys('A,D');

        this.mouseSteerX = null;
        this.input.on('pointermove', (pointer) =>
        {
            if (!this.demoMode)
            {
                this.mouseSteerX = Phaser.Math.Clamp(pointer.x, 46, 754);
            }
        });

        this.input.on('pointerdown', (pointer) =>
        {
            if (this.demoMode)
            {
                this.startNewGame(false);
                this.mouseSteerX = Phaser.Math.Clamp(pointer.x, 46, 754);
                return;
            }
            if (this.gameOver)
            {
                this.startNewGame(false);
            }
            else
            {
                this.fireMissile();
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
                this.fireMissile();
            }
        });

        this.input.keyboard.addKey('R').on('down', () => this.startNewGame(false));
    }

    startNewGame (asDemo)
    {
        this.demoMode = asDemo;
        this.score = 0;
        this.nextTimePoint = 15;
        this.timeLeft = 45;
        this.gameOver = false;
        this.gunX = 400;
        this.missile = null;
        this.popupTimer = 0;
        this.demoTarget = null;
        this.popupText.setVisible(false);

        this.spawnRack();
        this.refreshHud();
    }

    spawnRack ()
    {
        //  8 rows of varied helicopters (5), planes (10), and fast saucers (25)!
        this.targets = [];
        this.rackTimer = 30;

        for (let r = 0; r < this.rowCount; r++)
        {
            let type;
            let pts;
            let speed;
            let color;
            let w;

            if (r < 2)
            {
                type = 'saucer';
                pts = 25;
                speed = Phaser.Math.Between(185, 250);
                color = r === 0 ? 0xe879f9 : 0x38bdf8;
                w = 34;
            }
            else if (r < 5)
            {
                type = 'plane';
                pts = 10;
                speed = Phaser.Math.Between(135, 190);
                color = r === 2 ? 0xf43f5e : (r === 3 ? 0xfb923c : 0x60a5fa);
                w = 40;
            }
            else
            {
                type = 'heli';
                pts = 5;
                speed = Phaser.Math.Between(90, 140);
                color = r === 5 ? 0x4ade80 : (r === 6 ? 0xfacc15 : 0x2dd4bf);
                w = 42;
            }

            const dir = r % 2 === 0 ? 1 : -1;
            this.targets.push({
                row: r,
                type,
                pts,
                color,
                w,
                dir,
                speed,
                x: Phaser.Math.Between(60, 740),
                y: this.firstRowY + r * this.rowGap,
                alive: true
            });
        }
    }

    fireMissile ()
    {
        if (this.gameOver || this.missile)
        {
            return;
        }

        this.missile = {
            x: this.gunX,
            y: 486,
            vx: 0,
            vy: -430,
            trail: []
        };
    }

    addScore (pts)
    {
        this.score += pts;
        if (this.score > this.highScore && !this.demoMode)
        {
            this.highScore = this.score;
        }

        //  Faithful p. 201 rule: every 15 points awards +1 second of play time!
        while (this.score >= this.nextTimePoint)
        {
            this.timeLeft += 1;
            this.nextTimePoint += 15;
        }
    }

    showPopup (msg, duration)
    {
        this.popupText.setText(msg).setVisible(true);
        this.popupTimer = duration;
    }

    refreshHud ()
    {
        this.scoreText.setText('SCORE\n' + this.score);
        this.highText.setText('HIGH\n' + this.highScore);
        this.timeText.setText('TIME\n' + Math.max(0, Math.ceil(this.timeLeft)));
        this.rackText.setText('RACK CLOCK: ' + Math.max(0, Math.ceil(this.rackTimer)) + 's  •  CLEAR ALL 8 FOR +50 BONUS');
        this.modeBadge.setText(this.demoMode ? 'AUTO DEMO (CLICK/SPACE TO PLAY)' : 'GUIDED MISSILE ACTIVE');
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 36) / 1000;

        if (this.popupTimer > 0)
        {
            this.popupTimer -= delta;
            if (this.popupTimer <= 0 && !this.gameOver)
            {
                this.popupText.setVisible(false);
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
            this.timeLeft -= dt;
            this.rackTimer -= dt;

            if (this.timeLeft <= 0)
            {
                this.timeLeft = 0;
                if (this.demoMode)
                {
                    this.startNewGame(true);
                    return;
                }
                this.gameOver = true;
                this.showPopup('TIME UP!\nFINAL SCORE: ' + this.score + '  (HIGH: ' + this.highScore + ')\nPRESS SPACE OR R TO PLAY AGAIN', 99999);
                this.refreshHud();
                return;
            }

            //  If 30s rack clock expires, immediately send in a fresh full rack (p. 201 rule!)
            if (this.rackTimer <= 0)
            {
                this.spawnRack();
            }

            //  Move all 8 flying target rows across the twilight sky
            let aliveTargets = 0;
            for (let i = 0; i < this.targets.length; i++)
            {
                const t = this.targets[i];
                if (!t.alive)
                {
                    continue;
                }
                aliveTargets++;
                t.x += t.dir * t.speed * dt;
                if (t.dir > 0 && t.x > 840)
                {
                    t.x = -40;
                }
                else if (t.dir < 0 && t.x < -40)
                {
                    t.x = 840;
                }
            }

            if (aliveTargets === 0)
            {
                this.addScore(50);
                this.showPopup('RACK CLEARED! +50 BONUS!', 1300);
                this.spawnRack();
            }

            //  Control gun or steer active missile mid-flight!
            let steer = 0;
            if (this.demoMode)
            {
                if (!this.demoTarget || !this.demoTarget.alive)
                {
                    const pool = this.targets.filter(t => t.alive);
                    this.demoTarget = pool.length > 0 ? Phaser.Utils.Array.GetRandom(pool) : null;
                }

                if (this.demoTarget)
                {
                    const leadX = this.demoTarget.x + this.demoTarget.dir * this.demoTarget.speed * 0.25;
                    const refX = this.missile ? this.missile.x : this.gunX;
                    steer = Phaser.Math.Clamp((leadX - refX) / 28, -1, 1);

                    if (!this.missile && Math.abs(leadX - this.gunX) < 120)
                    {
                        this.fireMissile();
                    }
                }
            }
            else if (left || right)
            {
                this.mouseSteerX = null;
                steer = (right ? 1 : 0) - (left ? 1 : 0);
            }
            else if (this.mouseSteerX !== null)
            {
                const refX = this.missile ? this.missile.x : this.gunX;
                const diff = this.mouseSteerX - refX;
                steer = Math.abs(diff) > 6 ? Phaser.Math.Clamp(diff / 36, -1, 1) : 0;
            }

            if (!this.missile)
            {
                this.gunX = Phaser.Math.Clamp(this.gunX + steer * 340 * dt, 46, 754);
            }
            else
            {
                const m = this.missile;
                //  Signature mechanic: guide missile left/right while climbing!
                m.vx = steer * 340;
                m.x = Phaser.Math.Clamp(m.x + m.vx * dt, 24, 776);
                m.y += m.vy * dt;
                m.trail.push({ x: m.x, y: m.y });
                if (m.trail.length > 14)
                {
                    m.trail.shift();
                }

                //  Check hits against all alive targets
                let hit = false;
                for (let i = 0; i < this.targets.length; i++)
                {
                    const t = this.targets[i];
                    if (!t.alive)
                    {
                        continue;
                    }
                    if (Math.abs(m.x - t.x) < t.w * 0.55 + 6 && Math.abs(m.y - t.y) < 16)
                    {
                        t.alive = false;
                        hit = true;
                        this.addScore(t.pts);
                        this.particles.explode(26, t.x, t.y);
                        break;
                    }
                }

                if (hit || m.y < 68)
                {
                    this.missile = null;
                }
            }

            this.refreshHud();
        }

        this.renderGallery(time);
    }

    renderGallery (time)
    {
        const g = this.entityGraphics;
        g.clear();

        //  Draw 8 sky lanes lightly
        g.lineStyle(1, 0x38bdf8, 0.08);
        for (let r = 0; r < this.rowCount; r++)
        {
            const y = this.firstRowY + r * this.rowGap;
            g.lineBetween(18, y, 782, y);
        }

        //  Draw flying targets (Helicopters, Swept-Wing Jets, Glowing Saucers)
        for (let i = 0; i < this.targets.length; i++)
        {
            const t = this.targets[i];
            if (!t.alive)
            {
                continue;
            }

            const x = t.x;
            const y = t.y;
            const d = t.dir;

            if (t.type === 'saucer')
            {
                g.fillStyle(t.color, 0.28);
                g.fillEllipse(x, y + 3, 44, 14);
                g.fillStyle(t.color, 1);
                g.fillEllipse(x, y + 1, 34, 11);
                g.fillStyle(0xffffff, 0.9);
                g.fillEllipse(x, y - 4, 16, 8);
                //  Running dome lights
                const blink = Math.floor(time / 120) % 3;
                for (let k = -1; k <= 1; k++)
                {
                    g.fillStyle(k + 1 === blink ? 0xfef08a : 0x0f172a, 1);
                    g.fillCircle(x + k * 9, y + 1, 2.2);
                }
            }
            else if (t.type === 'plane')
            {
                g.fillStyle(t.color, 1);
                g.fillPoints([
                    { x: x + d * 21, y: y },
                    { x: x - d * 17, y: y - 4 },
                    { x: x - d * 21, y: y - 12 },
                    { x: x - d * 11, y: y - 4 },
                    { x: x - d * 18, y: y + 4 }
                ], true);
                g.fillPoints([
                    { x: x + d * 4, y: y },
                    { x: x - d * 8, y: y - 13 },
                    { x: x - d * 2, y: y },
                    { x: x - d * 8, y: y + 11 }
                ], true);
                g.fillStyle(0xe0f2fe, 0.9);
                g.fillCircle(x + d * 8, y - 2, 3);
            }
            else
            {
                //  Helicopter body, tail boom, skids, and spinning rotor
                g.fillStyle(t.color, 1);
                g.fillEllipse(x + d * 4, y + 1, 24, 14);
                g.fillRect(d > 0 ? x - 20 : x + 4, y - 2, 16, 4);
                g.fillRect(x - d * 21, y - 7, 3, 10);
                g.fillStyle(0xe0f2fe, 0.85);
                g.fillCircle(x + d * 9, y - 1, 4.5);
                //  Spinning top rotor blur
                const rotorW = 14 + Math.abs(Math.sin(time * 0.04 + t.row)) * 12;
                g.lineStyle(2.5, 0xf8fafc, 0.9);
                g.lineBetween(x + d * 4 - rotorW, y - 9, x + d * 4 + rotorW, y - 9);
                g.lineStyle(2, 0x94a3b8, 0.85);
                g.lineBetween(x - 6, y + 10, x + 14, y + 10);
            }
        }

        //  Draw turret cannon at bottom
        const gx = this.gunX;
        const gy = 498;
        g.fillLinearGradient(gx - 22, gy - 14, gx - 22, gy + 12, [ 0x38bdf8, 0x1e3a8a ]);
        g.fillRoundedRect(gx - 22, gy - 10, 44, 18, 6);
        g.fillStyle(0xe2e8f0, 1);
        g.fillRoundedRect(gx - 5, gy - 26, 10, 20, 3);
        g.fillStyle(0xfef08a, 1);
        g.fillCircle(gx, gy - 4, 4);

        //  Draw guided missile + smoky curved flight trail
        if (this.missile)
        {
            const m = this.missile;
            for (let t = 0; t < m.trail.length; t++)
            {
                const pt = m.trail[t];
                const frac = (t + 1) / m.trail.length;
                g.fillStyle(0xf97316, frac * 0.42);
                g.fillCircle(pt.x, pt.y + 4, 5.5 * frac);
            }
            const tilt = Phaser.Math.Clamp(m.vx * 0.0014, -0.45, 0.45);
            const tipX = m.x + Math.sin(tilt) * 14;
            const tipY = m.y - Math.cos(tilt) * 14;
            g.lineStyle(5, 0xfef08a, 1);
            g.lineBetween(m.x, m.y + 6, tipX, tipY);
            g.fillStyle(0xffffff, 1);
            g.fillCircle(tipX, tipY, 3.5);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#080c24',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
