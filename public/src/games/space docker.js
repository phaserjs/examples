//  ============================================================================
//  SPACE DOCKER
//  Reimagined in Phaser 4.3 from the 1983 Atari 400/800 BASIC + 6502 Assembly
//  listing "Space Docker" by Paul Bunn & Jonathan Vincent, published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 86-91.
//
//  Your starship took a direct hit! Guide the tiny escape shuttle upward using
//  main thrust and lateral steering to dock cleanly inside the passing
//  mothership's bay before your 300 units of air run out!
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        //  Deep space backdrop + 3D warp starfield via Phaser 4.3 Sky
        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            const sky = this.add.sky([ 0x020617, [ 0x0c1330, 58 ], 0x1a103c ]).setBandHeight(0);
            this.stars = sky.addStars({
                is3D: true,
                count: 420,
                speedZ: 0.25,
                size: 3.2,
                farSize: 1.0,
                color: 0xffffff,
                farColor: 0x60a5fa,
                farAlpha: 0.45
            });
        }
        else
        {
            this.cameras.main.setBackgroundColor('#05091a');
        }

        this.gfx = this.add.graphics().setDepth(4);
        this.hudGfx = this.add.graphics().setDepth(10);

        if (!this.textures.exists('dockSpark'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(4, 4, 4);
            tex.generateTexture('dockSpark', 8, 8);
            tex.destroy();
        }

        this.boomEmitter = this.add.particles(0, 0, 'dockSpark', {
            speed: { min: 65, max: 260 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.3, end: 0 },
            lifespan: 680,
            tint: [ 0xffe066, 0xff7b00, 0xff3b30, 0x38e8ff, 0xffffff ],
            emitting: false
        }).setDepth(14);

        this.thrusterEmitter = this.add.particles(0, 0, 'dockSpark', {
            speedY: { min: 120, max: 220 },
            speedX: { min: -28, max: 28 },
            scale: { start: 0.85, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 220,
            tint: [ 0x38e8ff, 0xffe066, 0xff7b00 ],
            emitting: false
        }).setDepth(3);

        //  Layout geometry
        this.mothershipY = 122;
        this.deckY = 516;
        this.bayHalfW = 34;
        this.wingHalfW = 122;

        //  Top HUD
        this.add.text(20, 14, 'SPACE DOCKER', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#38e8ff'
        }).setDepth(12);

        this.modeBadge = this.add.text(184, 17, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#05091a',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        this.airText = this.add.text(420, 16, 'AIR: 300', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#4ade80'
        }).setOrigin(0.5, 0).setDepth(12);

        this.dockText = this.add.text(596, 16, 'DOCKS: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#cbd5e1'
        }).setOrigin(0.5, 0).setDepth(12);

        this.scoreText = this.add.text(780, 16, 'SCORE: 0', {
            fontFamily: 'monospace',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setOrigin(1, 0).setDepth(12);

        this.bannerText = this.add.text(400, 270, '', {
            fontFamily: 'monospace',
            fontSize: '34px',
            fontStyle: 'bold',
            color: '#4ade80',
            stroke: '#020617',
            strokeThickness: 6
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 326, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#020617',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.add.text(400, 574, 'HOLD SPACE / UP / CLICK: Main Thrust   |   LEFT / RIGHT or A / D: Steer Shuttle   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#cbd5e1'
        }).setOrigin(0.5).setDepth(12);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,D,SPACE,R');

        this.keys.R.on('down', () => this.startSession(false));
        this.keys.SPACE.on('down', () =>
        {
            if (this.autoDemo || this.state === 'failed')
            {
                this.startSession(false);
            }
        });

        this.input.on('pointerdown', () =>
        {
            if (this.autoDemo || this.state === 'failed')
            {
                this.startSession(false);
            }
        });

        this.bestScore = 0;
        this.startSession(true);
    }

    startSession (isAutoDemo)
    {
        this.autoDemo = isAutoDemo;
        this.modeBadge.setVisible(isAutoDemo);
        this.score = 0;
        this.docks = 0;
        this.setupApproach(isAutoDemo);
    }

    setupApproach (isDemo)
    {
        this.state = 'flying';
        this.air = 300;
        this.resultDelay = 0;
        this.thrusting = false;

        //  Mothership sweeps back and forth faster after each successful dock
        this.mothership = {
            x: isDemo ? 430 : Phaser.Math.Between(210, 590),
            dir: (Math.random() < 0.5) ? 1 : -1,
            speed: 135 + Math.min(this.docks, 8) * 20
        };

        //  Escape shuttle launches from the bottom orbital deck
        this.shuttle = {
            x: isDemo ? 390 : 400,
            y: isDemo ? 310 : this.deckY - 24,
            vx: 0,
            vy: 0
        };

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.refreshHud();
    }

    refreshHud ()
    {
        this.airText
            .setText(`AIR: ${Math.ceil(this.air)}`)
            .setColor(this.air < 75 ? '#ff4d6d' : (this.air < 140 ? '#ffe066' : '#4ade80'));
        this.dockText.setText(`DOCKS: ${this.docks}`);
        this.scoreText.setText(`SCORE: ${this.score}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        if (this.autoDemo && (
            this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown ||
            this.keys.A.isDown || this.keys.D.isDown || this.keys.W.isDown
        ))
        {
            this.startSession(false);

            return;
        }

        //  Patrol mothership back and forth between left and right orbital bounds
        this.mothership.x += this.mothership.dir * this.mothership.speed * dt;

        if (this.mothership.x < this.wingHalfW + 24)
        {
            this.mothership.x = this.wingHalfW + 24;
            this.mothership.dir = 1;
        }
        else if (this.mothership.x > 800 - this.wingHalfW - 24)
        {
            this.mothership.x = 800 - this.wingHalfW - 24;
            this.mothership.dir = -1;
        }

        if (this.state === 'flying')
        {
            //  Drain air supply continuously (faithful to AIR = 300 countdown!)
            this.air = Math.max(0, this.air - dt * 16.5);

            if (this.air <= 0)
            {
                if (this.autoDemo)
                {
                    this.setupApproach(true);
                }
                else
                {
                    this.triggerFailure('OUT OF AIR!', 'Your oxygen tanks ran dry before docking.');
                }

                return;
            }

            if (this.autoDemo)
            {
                this.runAutoPilot(dt);
            }
            else
            {
                this.runPlayerControl(dt);
            }

            //  Shuttle moves up while thrusting and drifts gently downward when coasting (original 6502 routine!)
            if (this.thrusting)
            {
                this.shuttle.vy = Phaser.Math.Linear(this.shuttle.vy, -172, 0.2);

                if (Math.random() < 0.75)
                {
                    this.thrusterEmitter.emitParticleAt(this.shuttle.x, this.shuttle.y + 18, 1);
                }
            }
            else
            {
                this.shuttle.vy = Phaser.Math.Linear(this.shuttle.vy, 72, 0.14);
            }

            this.shuttle.x = Phaser.Math.Clamp(this.shuttle.x + this.shuttle.vx * dt, 26, 774);
            this.shuttle.y = Phaser.Math.Clamp(this.shuttle.y + this.shuttle.vy * dt, this.mothershipY + 12, this.deckY - 20);

            if (this.stars)
            {
                this.stars.speedZ = Phaser.Math.Linear(this.stars.speedZ, this.thrusting ? 0.65 : 0.22, 0.1);
            }

            //  Check contact with Mothership hull or docking bay
            const shipBottomY = this.mothershipY + 26;

            if (this.shuttle.y - 16 <= shipBottomY)
            {
                const dx = Math.abs(this.shuttle.x - this.mothership.x);

                if (dx <= this.bayHalfW - 8)
                {
                    //  Clean dock inside the illuminated bay!
                    const airBonus = Math.ceil(this.air);
                    this.state = 'docked';
                    this.resultDelay = this.autoDemo ? 1.1 : 1.75;
                    this.docks++;
                    this.score += airBonus;
                    this.boomEmitter.explode(34, this.shuttle.x, this.mothershipY + 10);

                    if (!this.autoDemo)
                    {
                        this.bestScore = Math.max(this.bestScore, this.score);
                        this.bannerText.setText('DOCKED SAFELY!').setColor('#4ade80').setVisible(true);
                        this.subBannerText.setText(`REMAINING AIR BONUS: +${airBonus}   (BEST: ${this.bestScore})`).setVisible(true);
                    }
                }
                else if (dx <= this.wingHalfW + 8)
                {
                    //  Clipped the outer mothership hull wings!
                    if (this.autoDemo)
                    {
                        this.setupApproach(true);
                    }
                    else
                    {
                        this.triggerFailure('HULL COLLISION!', 'You clipped the mothership wings outside the docking bay.');
                    }

                    return;
                }
            }
        }
        else if (this.state === 'docked')
        {
            this.shuttle.x = this.mothership.x;
            this.shuttle.y = this.mothershipY + 14;
            this.resultDelay -= dt;

            if (this.resultDelay <= 0)
            {
                this.setupApproach(this.autoDemo);
            }
        }

        this.refreshHud();
        this.drawOrbitalScene(time);
    }

    runPlayerControl ()
    {
        const pointer = this.input.activePointer;
        let dir = 0;

        if (this.cursors.left.isDown || this.keys.A.isDown)
        {
            dir = -1;
        }
        else if (this.cursors.right.isDown || this.keys.D.isDown)
        {
            dir = 1;
        }
        else if (pointer.isDown && Math.abs(pointer.x - this.shuttle.x) > 12)
        {
            dir = Phaser.Math.Clamp((pointer.x - this.shuttle.x) / 90, -1, 1);
        }

        this.shuttle.vx = Phaser.Math.Linear(this.shuttle.vx, dir * 240, 0.24);
        this.thrusting = this.keys.SPACE.isDown || this.cursors.up.isDown || this.keys.W.isDown || pointer.isDown;
    }

    runAutoPilot ()
    {
        const leadX = this.mothership.x + this.mothership.dir * 26;
        const dx = leadX - this.shuttle.x;
        this.shuttle.vx = Phaser.Math.Clamp(dx * 3.4, -220, 220);

        //  Thrust upward when reasonably aligned beneath the docking corridor
        this.thrusting = Math.abs(this.mothership.x - this.shuttle.x) < 46 || this.shuttle.y > 410;
    }

    triggerFailure (headline, reason)
    {
        this.state = 'failed';
        this.thrusting = false;
        this.cameras.main.shake(260, 0.015);
        this.boomEmitter.explode(42, this.shuttle.x, this.shuttle.y);

        this.bannerText.setText(headline).setColor('#ff4d6d').setVisible(true);
        this.subBannerText.setText(`${reason}\nSCORE: ${this.score}   (BEST: ${this.bestScore})\nPRESS SPACE OR CLICK TO LAUNCH AGAIN`).setVisible(true);
    }

    drawOrbitalScene (time)
    {
        const g = this.gfx;
        const hud = this.hudGfx;

        g.clear();
        hud.clear();

        //  Bottom launch deck rail (faithful to Atari line 1030!)
        g.fillLinearGradient(0, this.deckY, 0, 560, [ 0x334155, 0x1e293b, 0x0f172a ]);
        g.fillRect(0, this.deckY, 800, 44);
        g.lineStyle(2, 0x38bdf8, 0.65);
        g.lineBetween(0, this.deckY, 800, this.deckY);

        //  Illuminated docking corridor tractor-beam guide below the mothership bay
        const mx = this.mothership.x;
        const my = this.mothershipY;
        const aligned = Math.abs(this.shuttle.x - mx) <= this.bayHalfW - 8;
        const beamCol = aligned ? 0x4ade80 : 0x38e8ff;
        const pulse = 0.55 + 0.45 * Math.sin(time * 0.009);

        g.fillLinearGradient(mx, my + 20, mx, this.deckY, [
            { color: beamCol, alpha: 0.26, offset: 0 },
            { color: beamCol, alpha: 0.03, offset: 1 }
        ]);
        g.fillRect(mx - this.bayHalfW, my + 20, this.bayHalfW * 2, this.deckY - (my + 20));

        //  Docking guide chevron ticks
        g.lineStyle(2, beamCol, 0.35 + pulse * 0.35);

        for (let cy = my + 48; cy < this.deckY - 24; cy += 48)
        {
            g.lineBetween(mx - 14, cy + 8, mx, cy);
            g.lineBetween(mx, cy, mx + 14, cy + 8);
        }

        //  Draw the massive patrolling Mothership (left/right hull wings + center docking bay!)
        this.drawMothership(g, mx, my, aligned, time);

        //  Draw Escape Shuttle unless exploded
        if (this.state !== 'failed')
        {
            this.drawShuttle(g, this.shuttle.x, this.shuttle.y, time);
        }

        //  Top HUD & bottom footer + Air Supply bar
        hud.fillStyle(0x040714, 0.85);
        hud.fillRect(0, 0, 800, 48);
        hud.fillRect(0, 558, 800, 42);

        const airFrac = Phaser.Math.Clamp(this.air / 300, 0, 1);
        hud.fillStyle(0x1e293b, 1);
        hud.fillRoundedRect(354, 38, 132, 6, 3);
        hud.fillLinearGradient(354, 38, 486, 38, [ 0xff4d6d, 0xffe066, 0x4ade80 ]);
        hud.fillRoundedRect(354, 38, Math.max(4, 132 * airFrac), 6, 3);
    }

    drawMothership (g, mx, my, aligned, time)
    {
        //  Upper spine bridge spanning above the open docking bay
        g.fillLinearGradient(mx - 122, my - 30, mx - 122, my + 4, [ 0x94a3b8, 0x475569, 0x1e293b ]);
        g.fillRoundedRect(mx - 96, my - 28, 192, 24, 10);

        //  Left armored hull wing (hazard!)
        g.fillLinearGradient(mx - 122, my - 12, mx - 122, my + 24, [ 0x64748b, 0x334155, 0x1e293b ]);
        g.fillRoundedRect(mx - this.wingHalfW, my - 8, this.wingHalfW - this.bayHalfW, 32, 8);

        //  Right armored hull wing (hazard!)
        g.fillLinearGradient(mx + this.bayHalfW, my - 12, mx + this.bayHalfW, my + 24, [ 0x64748b, 0x334155, 0x1e293b ]);
        g.fillRoundedRect(mx + this.bayHalfW, my - 8, this.wingHalfW - this.bayHalfW, 32, 8);

        //  Warning crimson rim along the dangerous wing undersides
        g.lineStyle(3, 0xff4d6d, 0.9);
        g.lineBetween(mx - this.wingHalfW + 4, my + 24, mx - this.bayHalfW - 2, my + 24);
        g.lineBetween(mx + this.bayHalfW + 2, my + 24, mx + this.wingHalfW - 4, my + 24);

        //  Glowing green/cyan docking bay mouth lights
        const bayCol = aligned ? 0x4ade80 : 0x38e8ff;
        g.fillStyle(bayCol, 0.95);
        g.fillCircle(mx - this.bayHalfW, my + 20, 4.5);
        g.fillCircle(mx + this.bayHalfW, my + 20, 4.5);

        //  Bridge command lights
        const blink = (Math.sin(time * 0.01) > 0) ? 1 : 0.35;
        g.fillStyle(0xffe066, blink);
        g.fillCircle(mx - 108, my + 6, 4);
        g.fillCircle(mx + 108, my + 6, 4);

        g.fillStyle(0x38e8ff, 0.9);
        g.fillRoundedRect(mx - 26, my - 21, 52, 9, 4);
    }

    drawShuttle (g, sx, sy, time)
    {
        //  Plasma thruster jet when holding thrust
        if (this.thrusting && this.state === 'flying')
        {
            const fl = 20 + Math.sin(time * 0.08) * 7;
            g.fillStyle(0x38e8ff, 0.85);
            g.fillTriangle(sx - 9, sy + 14, sx + 9, sy + 14, sx, sy + 14 + fl);
            g.fillStyle(0xffe066, 1);
            g.fillTriangle(sx - 4, sy + 14, sx + 4, sy + 14, sx, sy + 14 + fl * 0.6);
        }

        //  Side delta fins
        g.fillStyle(0xe63946, 1);
        g.fillTriangle(sx - 8, sy - 4, sx - 18, sy + 14, sx - 6, sy + 14);
        g.fillTriangle(sx + 8, sy - 4, sx + 18, sy + 14, sx + 6, sy + 14);

        //  Sleek white/silver shuttle fuselage
        g.fillLinearGradient(sx - 10, sy - 18, sx + 10, sy + 16, [ 0xffffff, 0xcbd5e1, 0x64748b ]);
        g.fillRoundedRect(sx - 9, sy - 16, 18, 30, 8);

        //  Nose cone & cyan cockpit canopy
        g.fillStyle(0xffe066, 1);
        g.fillTriangle(sx - 6, sy - 14, sx + 6, sy - 14, sx, sy - 23);

        g.fillStyle(0x0ea5e9, 1);
        g.fillRoundedRect(sx - 5, sy - 10, 10, 10, 4);
        g.fillStyle(0xe0f2fe, 0.85);
        g.fillCircle(sx - 1.5, sy - 7, 1.8);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#020617',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
