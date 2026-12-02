class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ghost', 'assets/sprites/ghost.png');
        this.load.image('dot', 'assets/sprites/yellow_ball.png');
        this.load.image('pellet', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.mazeGfx = this.add.graphics().setDepth(1);
        this.pacGfx = this.add.graphics().setDepth(6);
        this.timerGfx = this.add.graphics().setDepth(10);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'yellow', 'white' ],
            speed: { min: 80, max: 220 },
            scale: { start: 0.45, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        //  Track bounds for an authentic single-corridor arcade maze loop + crossbars
        this.lanesX = [ 120, 400, 680 ];
        this.lanesY = [ 140, 310, 480 ];
        this.drawMaze();

        //  Populate dots along all corridors
        this.dots = [];
        for (const y of this.lanesY)
        {
            for (let x = 155; x <= 645; x += 35)
            {
                if (Math.abs(x - 400) < 10) continue;
                this.dots.push(this.add.image(x, y, 'dot').setScale(0.45).setDepth(3));
            }
        }
        for (const x of this.lanesX)
        {
            for (let y = 175; y <= 445; y += 34)
            {
                if (Math.abs(y - 310) < 10) continue;
                this.dots.push(this.add.image(x, y, 'dot').setScale(0.45).setDepth(3));
            }
        }

        //  4 glowing corner Power Pellets
        this.pellets = [];
        const corners = [
            { x: 120, y: 140 },
            { x: 680, y: 140 },
            { x: 120, y: 480 },
            { x: 680, y: 480 }
        ];
        for (const c of corners)
        {
            const p = this.add.image(c.x, c.y, 'dot').setScale(1.45).setDepth(4);
            this.tweens.add({
                targets: p,
                scale: 1.8,
                alpha: 0.72,
                duration: 380,
                yoyo: true,
                repeat: -1
            });
            this.pellets.push(p);
        }

        //  Player starts heading right toward the top-left power pellet so Power Mode triggers fast!
        this.player = { x: 225, y: 140, dirX: -1, dirY: 0, speed: 215 };
        this.score = 0;
        this.powerTimer = 0;
        this.powerMax = 6.0;
        this.combo = 0;
        this.manualControl = false;

        //  3 classic ghosts (Red, Pink, Orange)
        const ghostConfigs = [
            { x: 360, y: 140, color: 0xff3b5c, name: 'BLINKY' },
            { x: 520, y: 310, color: 0xf472b6, name: 'PINKY' },
            { x: 400, y: 480, color: 0xfb923c, name: 'CLYDE' }
        ];
        this.ghosts = ghostConfigs.map((cfg) =>
        {
            const sp = this.add.image(cfg.x, cfg.y, 'ghost').setScale(0.42).setTint(cfg.color).setDepth(5);
            return { sprite: sp, homeX: cfg.x, homeY: cfg.y, baseColor: cfg.color, dirX: -1, dirY: 0, eaten: false };
        });

        //  HUD
        this.add.text(400, 26, 'Hunter Becomes Hunted', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.modeText = this.add.text(24, 22, 'STATE: HUNTED!', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#fb7185', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.scoreText = this.add.text(776, 22, 'SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10);

        this.powerBtn = this.add.text(776, 62, 'TRIGGER POWER [SPACE]', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.powerBtn.on('pointerdown', () => this.activatePower());

        this.add.text(400, 568, 'Arrows / WASD to steer the maze  •  Grab a glowing corner Power Pellet (or Space) to hunt the ghosts!', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => this.activatePower());
    }

    drawMaze ()
    {
        const g = this.mazeGfx;
        g.clear();

        //  Dark corridor floor
        g.fillStyle(0x0b1024, 1);
        g.fillRoundedRect(82, 102, 636, 416, 18);

        //  Outer double neon blue arcade wall
        g.lineStyle(5, 0x2563eb, 1);
        g.strokeRoundedRect(82, 102, 636, 416, 18);
        g.lineStyle(2, 0x60a5fa, 0.85);
        g.strokeRoundedRect(89, 109, 622, 402, 14);

        //  4 inner maze blocks framing the corridors cleanly
        const blocks = [
            { x: 158, y: 178, w: 204, h: 94 },
            { x: 438, y: 178, w: 204, h: 94 },
            { x: 158, y: 348, w: 204, h: 94 },
            { x: 438, y: 348, w: 204, h: 94 }
        ];

        for (const b of blocks)
        {
            g.fillStyle(0x131b3a, 1);
            g.fillRoundedRect(b.x, b.y, b.w, b.h, 12);
            g.lineStyle(4, 0x2563eb, 1);
            g.strokeRoundedRect(b.x, b.y, b.w, b.h, 12);
            g.lineStyle(1.5, 0x93c5fd, 0.65);
            g.strokeRoundedRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10, 9);
        }
    }

    activatePower ()
    {
        this.powerTimer = this.powerMax;
        this.combo = 0;
        this.modeText.setText('STATE: POWER HUNTER!').setColor('#38bdf8');
        this.sparks.explode(16, this.player.x, this.player.y);

        //  Reverse ghosts immediately like classic Pac-Man
        for (const g of this.ghosts)
        {
            g.dirX *= -1;
            g.dirY *= -1;
        }
    }

    showPopup (x, y, txt, color)
    {
        const t = this.add.text(x, y, txt, {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color, stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(12);
        this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 750, onComplete: () => t.destroy() });
    }

    nearestSnap (val, list)
    {
        let best = list[0];
        let bestD = Infinity;
        for (const v of list)
        {
            const d = Math.abs(val - v);
            if (d < bestD)
            {
                bestD = d;
                best = v;
            }
        }
        return { val: best, dist: bestD };
    }

    moveOnMaze (ent, wantX, wantY, speed, dt)
    {
        const snapX = this.nearestSnap(ent.x, this.lanesX);
        const snapY = this.nearestSnap(ent.y, this.lanesY);

        if (wantX !== 0 && snapY.dist < 14)
        {
            ent.y = snapY.val;
            ent.dirX = wantX;
            ent.dirY = 0;
        }
        else if (wantY !== 0 && snapX.dist < 14)
        {
            ent.x = snapX.val;
            ent.dirX = 0;
            ent.dirY = wantY;
        }

        ent.x = Phaser.Math.Clamp(ent.x + ent.dirX * speed * dt, 120, 680);
        ent.y = Phaser.Math.Clamp(ent.y + ent.dirY * speed * dt, 140, 480);

        if (ent.x <= 120 && ent.dirX < 0) ent.dirX = 0;
        if (ent.x >= 680 && ent.dirX > 0) ent.dirX = 0;
        if (ent.y <= 140 && ent.dirY < 0) ent.dirY = 0;
        if (ent.y >= 480 && ent.dirY > 0) ent.dirY = 0;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const powered = this.powerTimer > 0;

        if (powered)
        {
            this.powerTimer = Math.max(0, this.powerTimer - dt);
            if (this.powerTimer === 0)
            {
                this.modeText.setText('STATE: HUNTED!').setColor('#fb7185');
            }
        }

        //  Player input or smart auto-demo AI
        let wantX = 0;
        let wantY = 0;

        if (this.cursors.left.isDown) { wantX = -1; this.manualControl = true; }
        else if (this.cursors.right.isDown) { wantX = 1; this.manualControl = true; }
        else if (this.cursors.up.isDown) { wantY = -1; this.manualControl = true; }
        else if (this.cursors.down.isDown) { wantY = 1; this.manualControl = true; }

        if (!this.manualControl)
        {
            let target = null;
            if (powered)
            {
                //  Chase nearest active ghost!
                let bestD = Infinity;
                for (const g of this.ghosts)
                {
                    if (g.eaten) continue;
                    const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, g.sprite.x, g.sprite.y);
                    if (d < bestD) { bestD = d; target = g.sprite; }
                }
            }
            else
            {
                //  Race toward the nearest active Power Pellet!
                let bestD = Infinity;
                for (const p of this.pellets)
                {
                    if (!p.visible) continue;
                    const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y);
                    if (d < bestD) { bestD = d; target = p; }
                }
            }

            if (target)
            {
                const dx = target.x - this.player.x;
                const dy = target.y - this.player.y;
                if (Math.abs(dx) > Math.abs(dy))
                {
                    wantX = Math.sign(dx);
                }
                else
                {
                    wantY = Math.sign(dy);
                }
            }
        }

        this.moveOnMaze(this.player, wantX, wantY, powered ? 240 : 210, dt);

        //  Eat maze dots
        for (const d of this.dots)
        {
            if (d.visible && Phaser.Math.Distance.Between(this.player.x, this.player.y, d.x, d.y) < 20)
            {
                d.setVisible(false);
                this.score += 10;
                this.scoreText.setText(`SCORE: ${this.score}`);
            }
        }

        //  Eat corner Power Pellets
        let anyPellet = false;
        for (const p of this.pellets)
        {
            if (p.visible)
            {
                anyPellet = true;
                if (Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y) < 26)
                {
                    p.setVisible(false);
                    this.activatePower();
                    this.showPopup(p.x, p.y - 14, 'POWER PELLET!', '#fde047');
                }
            }
        }

        //  Respawn pellets once all 4 are used and power wears off
        if (!anyPellet && !powered)
        {
            for (const p of this.pellets) p.setVisible(true);
            for (const d of this.dots) d.setVisible(true);
        }

        //  Update ghosts: chase when normal, flee terrified in blue when powered!
        for (const g of this.ghosts)
        {
            if (g.eaten) continue;

            const sp = g.sprite;
            const dx = this.player.x - sp.x;
            const dy = this.player.y - sp.y;
            const mult = powered ? -1 : 1; //  Invert pursuit vector when frightened!
            const gx = Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * mult : 0;
            const gy = gx === 0 ? Math.sign(dy) * mult : 0;

            const ghostEnt = { x: sp.x, y: sp.y, dirX: g.dirX, dirY: g.dirY };
            this.moveOnMaze(ghostEnt, gx, gy, powered ? 128 : 152, dt);
            sp.setPosition(ghostEnt.x, ghostEnt.y);
            g.dirX = ghostEnt.dirX;
            g.dirY = ghostEnt.dirY;

            //  Visual state: bright frightened blue, flashing white during last 1.5s
            if (powered)
            {
                const flash = this.powerTimer < 1.5 && Math.floor(time / 120) % 2 === 0;
                sp.setTint(flash ? 0xffffff : 0x2563eb);
            }
            else
            {
                sp.setTint(g.baseColor);
            }

            //  Collision between player and ghost
            if (Phaser.Math.Distance.Between(this.player.x, this.player.y, sp.x, sp.y) < 30)
            {
                if (powered)
                {
                    this.combo++;
                    const pts = 200 * Math.pow(2, this.combo - 1);
                    this.score += pts;
                    this.scoreText.setText(`SCORE: ${this.score}`);
                    this.sparks.explode(18, sp.x, sp.y);
                    this.showPopup(sp.x, sp.y, `+${pts}!`, '#38bdf8');
                    g.eaten = true;
                    sp.setVisible(false);
                    this.time.delayedCall(2600, () =>
                    {
                        g.eaten = false;
                        sp.setPosition(g.homeX, g.homeY).setVisible(true);
                    });
                }
                else
                {
                    this.sparks.explode(14, this.player.x, this.player.y);
                    this.showPopup(this.player.x, this.player.y, 'CAUGHT!', '#fb7185');
                    this.player.x = 120;
                    this.player.y = 310;
                    sp.setPosition(g.homeX, g.homeY);
                }
            }
        }

        //  Draw animated chomping Pac-hero
        const angle = Math.atan2(this.player.dirY, this.player.dirX);
        const mouth = 0.12 + Math.abs(Math.sin(time * 0.018)) * 0.55;
        this.pacGfx.clear();
        if (powered)
        {
            this.pacGfx.lineStyle(3, 0x38bdf8, 0.85);
            this.pacGfx.strokeCircle(this.player.x, this.player.y, 24 + Math.sin(time * 0.02) * 3);
        }
        this.pacGfx.fillStyle(0xfacc15, 1);
        this.pacGfx.slice(this.player.x, this.player.y, 18, angle + mouth, angle + Math.PI * 2 - mouth, false);
        this.pacGfx.fillPath();

        //  Draw Power Mode countdown bar at top-left
        this.timerGfx.clear();
        if (powered)
        {
            const pct = this.powerTimer / this.powerMax;
            this.timerGfx.fillStyle(0x0f172a, 0.9);
            this.timerGfx.fillRoundedRect(24, 62, 180, 14, 5);
            this.timerGfx.fillStyle(pct < 0.25 ? 0xfb7185 : 0x38bdf8, 1);
            this.timerGfx.fillRoundedRect(26, 64, 176 * pct, 10, 4);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#070a18',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
