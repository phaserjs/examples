//  ============================================================================
//  SKYDIVER
//  Reimagined in Phaser 4 from the 1983 Atari 400/800 BASIC type-in listing
//  "Skydiver" by Paul Bunn (December 1982), published in:
//      Games for Your Atari Computer (Dell / Virgin Books, 1983), pp. 17-22.
//
//  No cassette deck, no POKE 53277,3, and no hunting for a typo in line 10170!
//  Jump from the cruising plane, dodge the drifting clouds, pop your chute as
//  late as you dare above the red cutoff line for maximum altitude bonus, and
//  touch down safely on the pad across 10 jumps.
//  ============================================================================

class Example extends Phaser.Scene
{
    create ()
    {
        //  Atmospheric daytime sky gradient using Phaser 4.3 Sky Game Object
        if (this.renderer.type === Phaser.WEBGL && this.add.sky)
        {
            this.add.sky([ 0x123a7a, [ 0x2c7be5, 48 ], [ 0x89cff0, 82 ], 0xdaf3ff ]).setBandHeight(0);
        }
        else
        {
            this.cameras.main.setBackgroundColor('#2c7be5');
        }

        //  Layered SDF Graphics objects for crisp vector scenery and actors
        this.sceneryGfx = this.add.graphics().setDepth(2);
        this.gameGfx = this.add.graphics().setDepth(5);
        this.hudGfx = this.add.graphics().setDepth(10);

        //  Tiny procedural dot texture for celebratory confetti and splat puffs
        if (!this.textures.exists('skyDot'))
        {
            const tex = this.make.graphics({ add: false });
            tex.fillStyle(0xffffff, 1);
            tex.fillCircle(5, 5, 5);
            tex.generateTexture('skyDot', 10, 10);
            tex.destroy();
        }

        this.burstEmitter = this.add.particles(0, 0, 'skyDot', {
            speed: { min: 60, max: 240 },
            angle: { min: 190, max: 350 },
            scale: { start: 1.1, end: 0 },
            lifespan: 700,
            gravityY: 260,
            tint: [ 0xffe066, 0x4cc9f0, 0xff595e, 0x8ac926, 0xffffff ],
            emitting: false
        }).setDepth(15);

        //  Layout constants matching the 800x600 canvas
        this.groundY = 532;
        this.cutoffY = 446;
        this.planeY = 76;
        this.padWidth = 88;
        this.totalJumps = 10;

        //  HUD text
        const hudStyle = { fontFamily: 'monospace', fontSize: '18px', fontStyle: 'bold', color: '#ffffff' };

        this.titleText = this.add.text(20, 14, 'SKYDIVER', {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#ffe066'
        }).setDepth(12);

        this.jumpText = this.add.text(400, 16, 'JUMP 1 / 10', hudStyle).setOrigin(0.5, 0).setDepth(12);
        this.scoreText = this.add.text(780, 16, 'SCORE: 0', hudStyle).setOrigin(1, 0).setDepth(12);

        this.bonusPreviewText = this.add.text(0, 0, '', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fff3b0',
            stroke: '#0d2247',
            strokeThickness: 3
        }).setOrigin(0.5).setDepth(12).setVisible(false);

        this.cutoffLabel = this.add.text(784, this.cutoffY - 18, 'MIN CHUTE ALT', {
            fontFamily: 'monospace',
            fontSize: '11px',
            fontStyle: 'bold',
            color: '#ff6b6b'
        }).setOrigin(1, 0).setDepth(6);

        this.bannerText = this.add.text(400, 224, '', {
            fontFamily: 'monospace',
            fontSize: '30px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0d1b3a',
            strokeThickness: 6,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.subBannerText = this.add.text(400, 282, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffe066',
            stroke: '#0d1b3a',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(14).setVisible(false);

        this.footerText = this.add.text(400, 574, 'SPACE / CLICK: Jump & Open Chute   |   A / D or ARROWS: Steer   |   R: Restart', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#e8f4ff'
        }).setOrigin(0.5).setDepth(12);

        this.modeBadge = this.add.text(140, 18, 'AUTO-DEMO', {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#0d2247',
            backgroundColor: '#ffe066',
            padding: { x: 6, y: 2 }
        }).setDepth(12);

        //  Scene-scoped keyboard controls (no Phaser.Input.Keyboard globals)
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,S,W,SPACE,R');

        this.keys.SPACE.on('down', () => this.handleActionPress());
        this.cursors.down.on('down', () => this.handleChuteOrStart());
        this.keys.S.on('down', () => this.handleChuteOrStart());
        this.keys.R.on('down', () => this.startPlayerSession());

        this.input.on('pointerdown', (pointer) =>
        {
            this.pointerSteerX = pointer.x;
            this.handleActionPress();
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.isDown && !this.autoDemo)
            {
                this.pointerSteerX = pointer.x;
            }
        });

        this.input.on('pointerup', () =>
        {
            this.pointerSteerX = null;
        });

        this.pointerSteerX = null;

        //  Start in live auto-demo mode so the scene is active and vivid immediately
        this.startAutoDemo();
    }

    startAutoDemo ()
    {
        this.autoDemo = true;
        this.modeBadge.setVisible(true);
        this.score = 0;
        this.jumpNum = 1;
        this.bestScore = this.bestScore || 0;
        this.setupJump(true);

        //  Pre-launch the auto-demo jumper immediately so the opening frame looks lively
        this.planeX = 290;
        this.padX = 430;
        this.clouds[0].x = 610;
        this.clouds[1].x = 190;
        this.deployJumper();
        this.jumper.y = 148;
    }

    startPlayerSession ()
    {
        this.autoDemo = false;
        this.modeBadge.setVisible(false);
        this.score = 0;
        this.jumpNum = 1;
        this.setupJump(false);
    }

    setupJump (isDemo)
    {
        this.state = 'flying';
        this.planeX = 50;
        this.planeSpeed = 195 + Math.min(this.jumpNum - 1, 9) * 10;
        this.padX = isDemo ? 430 : Phaser.Math.Between(120, 680);
        this.resultTimer = 0;
        this.swayTime = 0;

        //  Two drifting hazard clouds moving in opposite directions (faithful to original lines 191-192)
        this.clouds = [
            { x: Phaser.Math.Between(180, 660), y: 215, vx: -(105 + this.jumpNum * 6), w: 96, h: 36, seed: 1 },
            { x: Phaser.Math.Between(140, 620), y: 332, vx: (110 + this.jumpNum * 6), w: 104, h: 38, seed: 2 }
        ];

        this.jumper = {
            active: false,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            chuteOpen: false,
            chuteScale: 0,
            openRow: 0,
            splat: false
        };

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);
        this.bonusPreviewText.setVisible(false);
        this.updateHudText();
    }

    handleActionPress ()
    {
        if (this.autoDemo)
        {
            this.startPlayerSession();

            return;
        }

        if (this.state === 'gameover' || this.state === 'victory')
        {
            this.startPlayerSession();

            return;
        }

        if (this.state === 'flying')
        {
            this.deployJumper();
        }
        else if (this.state === 'falling')
        {
            this.tryOpenChute();
        }
    }

    handleChuteOrStart ()
    {
        if (this.autoDemo)
        {
            this.startPlayerSession();

            return;
        }

        if (this.state === 'falling')
        {
            this.tryOpenChute();
        }
    }

    deployJumper ()
    {
        this.state = 'falling';
        this.jumper.active = true;
        this.jumper.x = this.planeX;
        this.jumper.y = this.planeY + 26;
        this.jumper.vx = 0;
        this.jumper.vy = 185;
        this.jumper.chuteOpen = false;
        this.jumper.chuteScale = 0;
        this.jumper.openRow = 0;
        this.jumper.splat = false;
    }

    tryOpenChute ()
    {
        if (!this.jumper.active || this.jumper.chuteOpen)
        {
            return;
        }

        //  Below the cutoff line, the chute cannot deploy (original line 250: Y2 < 19)
        if (this.jumper.y < this.cutoffY)
        {
            this.jumper.chuteOpen = true;
            this.jumper.chuteScale = 0.1;
            this.jumper.vy = 78;

            //  Map altitude linearly to original row 2..18 so BONUS = C * 75 reaches ~1,350
            const t = Phaser.Math.Clamp((this.jumper.y - (this.planeY + 24)) / (this.cutoffY - (this.planeY + 24)), 0, 1);
            this.jumper.openRow = Math.round(2 + t * 16);
        }
    }

    getCurrentPotentialBonus ()
    {
        const t = Phaser.Math.Clamp((this.jumper.y - (this.planeY + 24)) / (this.cutoffY - (this.planeY + 24)), 0, 1);

        return Math.round(2 + t * 16) * 75;
    }

    updateHudText ()
    {
        this.jumpText.setText(`JUMP ${Math.min(this.jumpNum, this.totalJumps)} / ${this.totalJumps}`);
        this.scoreText.setText(`SCORE: ${this.score}`);
    }

    update (time, delta)
    {
        const dt = Math.min(delta, 50) / 1000;

        this.swayTime += dt;

        //  Allow steering keys to immediately exit auto-demo into player control
        if (this.autoDemo && (this.cursors.left.isDown || this.cursors.right.isDown || this.keys.A.isDown || this.keys.D.isDown))
        {
            this.startPlayerSession();

            return;
        }

        //  Cruise the plane continuously across the top of the sky
        this.planeX += this.planeSpeed * dt;

        if (this.planeX > 850)
        {
            this.planeX = -50;
        }

        //  Drift the two hazard clouds horizontally across the sky
        for (const cloud of this.clouds)
        {
            cloud.x += cloud.vx * dt;

            if (cloud.vx < 0 && cloud.x < -80)
            {
                cloud.x = 880;
            }
            else if (cloud.vx > 0 && cloud.x > 880)
            {
                cloud.x = -80;
            }
        }

        //  Run auto-demo AI behaviour if player has not taken control yet
        if (this.autoDemo)
        {
            this.updateAutoDemo(dt);
        }

        if (this.state === 'falling')
        {
            this.updateJumper(dt);
        }
        else if (this.state === 'landed')
        {
            this.resultTimer -= dt;

            if (this.resultTimer <= 0)
            {
                if (this.autoDemo)
                {
                    this.setupJump(true);
                }
                else if (this.jumpNum >= this.totalJumps)
                {
                    this.state = 'victory';
                    this.bestScore = Math.max(this.bestScore || 0, this.score);
                    this.bannerText.setText('ALL 10 JUMPS COMPLETE!').setColor('#ffe066').setVisible(true);
                    this.subBannerText.setText(`FINAL SCORE: ${this.score}   (BEST: ${this.bestScore})\nPRESS SPACE OR CLICK TO PLAY AGAIN`).setVisible(true);
                    this.burstEmitter.explode(48, 400, 260);
                }
                else
                {
                    this.jumpNum++;
                    this.setupJump(false);
                }
            }
        }

        this.drawScene(time);
    }

    updateAutoDemo ()
    {
        if (this.state === 'flying')
        {
            if (Math.abs(this.planeX - this.padX) < 35)
            {
                this.deployJumper();
            }
        }
        else if (this.state === 'falling')
        {
            //  Steer gently around clouds and towards the landing pad
            let targetX = this.padX;

            for (const cloud of this.clouds)
            {
                const dy = cloud.y - this.jumper.y;

                if (dy > -12 && dy < 95 && Math.abs(cloud.x - this.jumper.x) < 92)
                {
                    targetX = (this.jumper.x < cloud.x) ? cloud.x - 120 : cloud.x + 120;
                }
            }

            const diff = targetX - this.jumper.x;

            if (Math.abs(diff) > 8)
            {
                this.jumper.vx = Phaser.Math.Clamp(diff * 2.2, -160, 160);
            }
            else
            {
                this.jumper.vx *= 0.85;
            }

            //  Pop the chute stylishly in the lower third for a great bonus
            if (!this.jumper.chuteOpen && this.jumper.y > 350 && this.jumper.y < this.cutoffY - 12)
            {
                this.tryOpenChute();
            }
        }
    }

    updateJumper (dt)
    {
        const j = this.jumper;

        if (!this.autoDemo)
        {
            let moveDir = 0;

            if (this.cursors.left.isDown || this.keys.A.isDown)
            {
                moveDir = -1;
            }
            else if (this.cursors.right.isDown || this.keys.D.isDown)
            {
                moveDir = 1;
            }
            else if (this.pointerSteerX !== null)
            {
                const diff = this.pointerSteerX - j.x;

                if (Math.abs(diff) > 10)
                {
                    moveDir = Phaser.Math.Clamp(diff / 60, -1, 1);
                }
            }

            const maxSteer = j.chuteOpen ? 165 : 210;
            j.vx = Phaser.Math.Linear(j.vx, moveDir * maxSteer, 0.18);
        }

        if (j.chuteOpen)
        {
            j.chuteScale = Math.min(1, j.chuteScale + dt * 6);
            j.vy = Phaser.Math.Linear(j.vy, 76, 0.14);
        }
        else
        {
            j.vy = Math.min(280, j.vy + 120 * dt);
        }

        j.x = Phaser.Math.Clamp(j.x + j.vx * dt, 30, 770);
        j.y += j.vy * dt;

        //  Live bonus preview floating next to the jumper
        if (!j.chuteOpen && j.y < this.cutoffY)
        {
            this.bonusPreviewText
                .setPosition(j.x + 54, j.y - 6)
                .setText(`+${this.getCurrentPotentialBonus()}`)
                .setColor(j.y > this.cutoffY - 60 ? '#ffbe0b' : '#fff3b0')
                .setVisible(true);
        }
        else if (!j.chuteOpen && j.y >= this.cutoffY)
        {
            this.bonusPreviewText
                .setPosition(j.x + 58, j.y - 6)
                .setText('TOO LOW!')
                .setColor('#ff595e')
                .setVisible(true);
        }
        else
        {
            this.bonusPreviewText
                .setPosition(j.x + 54, j.y - 6)
                .setText(`+${j.openRow * 75}`)
                .setColor('#80ffdb')
                .setVisible(true);
        }

        //  Check collision with the two drifting clouds (original line 222)
        for (const cloud of this.clouds)
        {
            if (Math.abs(j.x - cloud.x) < (cloud.w * 0.44) && Math.abs(j.y - cloud.y) < (cloud.h * 0.55))
            {
                if (this.autoDemo)
                {
                    this.setupJump(true);
                }
                else
                {
                    this.triggerSplat('>>>>> SPLAT <<<<<', 'HIT A STORM CLOUD!');
                }

                return;
            }
        }

        //  Check touchdown on ground or pad
        if (j.y >= this.groundY - 12)
        {
            j.y = this.groundY - 12;
            this.bonusPreviewText.setVisible(false);

            const onPad = Math.abs(j.x - this.padX) <= (this.padWidth * 0.52);

            if (onPad && j.chuteOpen)
            {
                const bonus = j.openRow * 75;

                if (!this.autoDemo)
                {
                    this.score += bonus;
                    this.updateHudText();
                }

                this.state = 'landed';
                this.resultTimer = this.autoDemo ? 1.0 : 1.35;
                this.burstEmitter.explode(26, j.x, j.y);

                if (!this.autoDemo)
                {
                    this.bannerText.setText('WELL DONE!').setColor('#80ffdb').setVisible(true);
                    this.subBannerText.setText(`SAFE LANDING ON PAD  +${bonus} BONUS`).setVisible(true);
                }
            }
            else if (this.autoDemo)
            {
                this.setupJump(true);
            }
            else if (onPad && !j.chuteOpen)
            {
                this.triggerSplat('OUCH!', 'YOU DID NOT HAVE YOUR CHUTE OPEN!');
            }
            else
            {
                this.triggerSplat('>>>>> SPLAT <<<<<', 'MISSED THE LANDING PAD!');
            }
        }
    }

    triggerSplat (headline, reason)
    {
        this.state = 'gameover';
        this.jumper.splat = true;
        this.bonusPreviewText.setVisible(false);
        this.bestScore = Math.max(this.bestScore || 0, this.score);
        this.cameras.main.shake(220, 0.01);
        this.burstEmitter.explode(22, this.jumper.x, this.jumper.y);

        this.bannerText.setText(headline).setColor('#ff595e').setVisible(true);
        this.subBannerText.setText(`${reason}\nSCORE: ${this.score}   (BEST: ${this.bestScore})\nPRESS SPACE OR CLICK TO TRY AGAIN`).setVisible(true);
    }

    drawScene (time)
    {
        const bg = this.sceneryGfx;
        const g = this.gameGfx;
        const hud = this.hudGfx;

        bg.clear();
        g.clear();
        hud.clear();

        //  Distant sun with soft radial glow
        bg.fillRadialGradient(690, 128, 8, 95, [
            { color: 0xfff8d6, alpha: 0.95, offset: 0 },
            { color: 0xffe066, alpha: 0.45, offset: 0.35 },
            { color: 0xffe066, alpha: 0, offset: 1 }
        ]);
        bg.fillCircle(690, 128, 95);

        //  Rolling hillside silhouette behind the landing meadow
        bg.fillStyle(0x3a9d5d, 0.7);
        bg.fillEllipse(180, 548, 420, 120);
        bg.fillEllipse(580, 554, 460, 130);

        //  Main meadow ground strip with gradient
        bg.fillLinearGradient(0, this.groundY, 0, 600, [ 0x45b864, 0x267340, 0x163d25 ]);
        bg.fillRect(0, this.groundY, 800, 68);

        //  Red dashed minimum chute altitude cutoff line
        g.lineStyle(2, 0xff595e, 0.72);

        for (let sx = 12; sx < 788; sx += 22)
        {
            g.lineBetween(sx, this.cutoffY, sx + 11, this.cutoffY);
        }

        //  Landing pad with beacon lights and bullseye chevrons
        const padLeft = this.padX - this.padWidth / 2;

        g.fillStyle(0x1f2937, 1);
        g.fillRoundedRect(padLeft - 4, this.groundY - 4, this.padWidth + 8, 16, 6);
        g.fillLinearGradient(padLeft, this.groundY - 2, padLeft, this.groundY + 10, [ 0xffbe0b, 0xfb5607 ]);
        g.fillRoundedRect(padLeft, this.groundY - 2, this.padWidth, 10, 4);

        //  Center landing marker stripes
        g.fillStyle(0xffffff, 0.92);
        g.fillRoundedRect(this.padX - 18, this.groundY + 1, 36, 4, 2);

        const beaconPulse = 0.5 + 0.5 * Math.sin(time * 0.008);
        g.fillStyle(0x80ffdb, 0.4 + beaconPulse * 0.6);
        g.fillCircle(padLeft + 4, this.groundY - 6, 4);
        g.fillCircle(padLeft + this.padWidth - 4, this.groundY - 6, 4);

        //  Draw the two drifting hazard clouds using smooth SDF ellipses/circles
        for (const cloud of this.clouds)
        {
            const cx = cloud.x;
            const cy = cloud.y;

            //  Subtle warning shadow underbelly
            g.fillStyle(0x4b5c78, 0.45);
            g.fillRoundedRect(cx - 46, cy + 2, 92, 20, 10);

            //  Puffy SDF cloud puffs
            g.fillLinearGradient(cx, cy - 22, cx, cy + 16, [ 0xffffff, 0xdbe7f5, 0x9fb3cc ]);
            g.fillCircle(cx - 24, cy + 2, 18);
            g.fillCircle(cx + 24, cy + 2, 18);
            g.fillCircle(cx - 8, cy - 7, 22);
            g.fillCircle(cx + 12, cy - 4, 19);
            g.fillRoundedRect(cx - 42, cy - 2, 84, 20, 10);

            //  Subtle electric amber lightning glint hinting clouds are dangerous
            g.lineStyle(2, 0xffe066, 0.65);
            g.lineBetween(cx - 2, cy + 14, cx - 7, cy + 21);
            g.lineBetween(cx - 7, cy + 21, cx + 1, cy + 21);
            g.lineBetween(cx + 1, cy + 21, cx - 3, cy + 28);
        }

        //  Draw the cruising monoplane at the top
        this.drawPlane(g, this.planeX, this.planeY, time);

        //  Draw the skydiver (freefall or canopy glide)
        if (this.jumper.active)
        {
            this.drawJumper(g, this.jumper);
        }

        //  Top translucent HUD bar and bottom footer strip
        hud.fillStyle(0x0b1a36, 0.68);
        hud.fillRect(0, 0, 800, 46);
        hud.fillStyle(0x0b1a36, 0.72);
        hud.fillRect(0, 558, 800, 42);
    }

    drawPlane (g, px, py, time)
    {
        //  Contrail puffs behind tail
        for (let i = 1; i <= 4; i++)
        {
            g.fillStyle(0xffffff, 0.35 - i * 0.07);
            g.fillCircle(px - 36 - i * 16, py + 2 + Math.sin(time * 0.01 + i) * 2, 6 - i * 0.7);
        }

        //  Tail fin
        g.fillStyle(0xe63946, 1);
        g.fillTriangle(px - 34, py - 2, px - 22, py - 2, px - 36, py - 18);

        //  Fuselage with metallic gradient
        g.fillLinearGradient(px - 34, py - 10, px - 34, py + 12, [ 0xff6b6b, 0xd62828, 0x9b1d20 ]);
        g.fillRoundedRect(px - 34, py - 8, 68, 17, 8);

        //  Racing cream stripe + cockpit glass
        g.fillStyle(0xfff1d0, 1);
        g.fillRoundedRect(px - 28, py - 1, 56, 4, 2);

        g.fillStyle(0x90e0ef, 0.95);
        g.fillRoundedRect(px - 4, py - 14, 20, 9, 4);

        //  Main wing
        g.fillStyle(0xf8f9fa, 1);
        g.fillRoundedRect(px - 14, py + 4, 30, 6, 3);

        //  Nose cone and spinning propeller
        g.fillStyle(0xffe066, 1);
        g.fillCircle(px + 35, py, 5);

        const propH = 5 + Math.abs(Math.sin(time * 0.05)) * 15;
        g.lineStyle(3, 0xe9ecef, 0.9);
        g.lineBetween(px + 40, py - propH, px + 40, py + propH);
    }

    drawJumper (g, j)
    {
        const sway = j.chuteOpen ? Math.sin(this.swayTime * 4.5) * 0.12 + j.vx * 0.001 : j.vx * 0.002;
        const jx = j.x;
        const jy = j.y;

        if (j.chuteOpen)
        {
            const s = j.chuteScale;
            const canopyY = jy - 34 * s;
            const canopyR = 26 * s;
            const tiltX = sway * 16;

            //  Shroud lines
            g.lineStyle(1.5, 0xf1faee, 0.85);
            g.lineBetween(jx - 3, jy - 8, jx - canopyR * 0.92 + tiltX, canopyY + 2);
            g.lineBetween(jx - 1, jy - 8, jx - canopyR * 0.35 + tiltX, canopyY + 2);
            g.lineBetween(jx + 1, jy - 8, jx + canopyR * 0.35 + tiltX, canopyY + 2);
            g.lineBetween(jx + 3, jy - 8, jx + canopyR * 0.92 + tiltX, canopyY + 2);

            //  Colorful domed canopy using SDF slice/arc
            g.fillStyle(0xe63946, 1);
            g.slice(jx + tiltX, canopyY + 4, canopyR, Math.PI, Math.PI * 2, false);
            g.fillPath();

            g.fillStyle(0xffe066, 1);
            g.slice(jx + tiltX, canopyY + 4, canopyR, Math.PI * 1.25, Math.PI * 1.75, false);
            g.fillPath();

            g.fillStyle(0x4cc9f0, 1);
            g.slice(jx + tiltX, canopyY + 4, canopyR, Math.PI * 1.42, Math.PI * 1.58, false);
            g.fillPath();

            g.lineStyle(2, 0xffffff, 0.9);
            g.beginPath();
            g.arc(jx + tiltX, canopyY + 4, canopyR, Math.PI, Math.PI * 2, false);
            g.strokePath();
        }

        if (j.splat)
        {
            g.fillStyle(0xff595e, 1);
            g.fillEllipse(jx, jy + 8, 30, 8);

            return;
        }

        //  Skydiver figure (helmet, jumpsuit, animated arms & legs)
        g.fillStyle(0xffe066, 1);
        g.fillCircle(jx, jy - 11, 5.5);

        g.fillStyle(0x1d3557, 1);
        g.fillRoundedRect(jx - 4.5, jy - 5, 9, 13, 3);

        g.lineStyle(3, 0xff595e, 1);

        if (j.chuteOpen)
        {
            //  Hands up holding risers, legs dangling
            g.lineBetween(jx - 4, jy - 3, jx - 7, jy - 12);
            g.lineBetween(jx + 4, jy - 3, jx + 7, jy - 12);
            g.lineStyle(3, 0x1d3557, 1);
            g.lineBetween(jx - 2, jy + 7, jx - 4, jy + 15);
            g.lineBetween(jx + 2, jy + 7, jx + 4, jy + 15);
        }
        else
        {
            //  Spread-eagle freefall pose
            const kick = Math.sin(this.swayTime * 18) * 3;
            g.lineBetween(jx - 4, jy - 2, jx - 13, jy - 7 + kick);
            g.lineBetween(jx + 4, jy - 2, jx + 13, jy - 7 - kick);
            g.lineStyle(3, 0x1d3557, 1);
            g.lineBetween(jx - 2, jy + 7, jx - 10, jy + 13 - kick);
            g.lineBetween(jx + 2, jy + 7, jx + 10, jy + 13 + kick);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#123a7a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
