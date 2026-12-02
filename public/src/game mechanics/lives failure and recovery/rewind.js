class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.spritesheet('player', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('saw', 'assets/sprites/saw.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.image(400, 300, 'bg');
        this.bg.enableFilters();
        this.sepiaFilter = this.bg.filters.internal.addColorMatrix();

        //  Ground ledges flanking a spiked pit (x: 410..570)
        this.leftEdge = 410;
        this.rightEdge = 570;
        this.groundY = 430;

        this.add.rectangle(205, 515, 410, 170, 0x1e1b33, 0.94).setStrokeStyle(2, 0x6366f1);
        this.add.rectangle(205, 434, 410, 8, 0x818cf8);
        this.add.rectangle(685, 515, 230, 170, 0x1e1b33, 0.94).setStrokeStyle(2, 0x6366f1);
        this.add.rectangle(685, 434, 230, 8, 0x818cf8);

        //  Pit hazard with spinning saw blade
        this.add.rectangle(490, 515, 160, 170, 0x12091c, 0.94);
        this.saw = this.add.image(490, 512, 'saw').setScale(0.72).setTint(0xf43f5e);

        //  Goal star across the chasm
        this.goal = this.add.image(690, 386, 'star').setScale(0.42);
        this.tweens.add({ targets: this.goal, y: 374, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Warm sepia Sands-of-Time tint overlay shown while rewinding (below HUD)
        this.rewindWash = this.add.rectangle(400, 300, 800, 600, 0xd97706, 0.22).setVisible(false);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('player', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'player', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('player', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Ghost breadcrumb path & afterimage graphics
        this.trailGfx = this.add.graphics();
        this.ghostPool = [];
        for (let i = 0; i < 6; i++)
        {
            const g = this.add.image(-100, -100, 'player', 4).setOrigin(0.5, 1).setScale(1.2).setAlpha(0).setTint(0xfbbf24);
            this.ghostPool.push(g);
        }

        //  Player sprite
        this.player = this.add.sprite(465, 470, 'player', 4).setOrigin(0.5, 1).setScale(1.2);
        this.vx = 0;
        this.vy = 0;
        this.onGround = false;

        //  Golden time-sand particles
        this.sandSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 40, max: 140 },
            lifespan: 450,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Title
        this.add.text(400, 26, 'Rewind', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  HUD: Time History Buffer Bar + "<< REWINDING" tape indicator
        this.add.rectangle(400, 88, 560, 58, 0x0f172a, 0.88).setStrokeStyle(2, 0xf59e0b, 0.75);
        this.modeBadge = this.add.text(146, 74, '◀◀ REWINDING TIME', {
            font: 'bold 17px Courier',
            fill: '#fbbf24'
        });
        this.bufferText = this.add.text(654, 74, 'BUFFER: 1.8s / 3.0s', {
            font: 'bold 14px Courier',
            fill: '#cbd5e1'
        }).setOrigin(1, 0);
        this.barGfx = this.add.graphics();

        //  Interactive Hold-to-Rewind button
        const rwBtn = this.add.rectangle(165, 502, 200, 38, 0xd97706, 0.92)
            .setStrokeStyle(2, 0xfef08a, 0.8)
            .setInteractive({ useHandCursor: true });
        this.add.text(165, 502, 'HOLD TO REWIND (R / SHIFT)', { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.btnHeld = false;
        rwBtn.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.btnHeld = true;
        });
        this.input.on('pointerup', () =>
        {
            this.btnHeld = false;
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,D');
        this.keyR = this.input.keyboard.addKey('R');
        this.keyShift = this.input.keyboard.addKey('SHIFT');
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'ARROWS + SPACE to Run & Jump  |  HOLD R, SHIFT, or Button to Rewind recent frames out of danger', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        //  Circular history buffer storing recent frames { x, y, vx, vy, frame }
        this.maxHistory = 180;
        this.history = [];
        this.autoDemo = true;
        this.autoRewinding = true;
        this.autoJumpAfterRewind = true;
        this.isRewinding = false;

        //  Pre-seed a 130-frame recorded run & fall into the pit so at ~700ms hero is mid-rewind pulling out of the chasm!
        this.rewindStepAcc = 0;
        this.seedFallHistory();
        this.setRewindVisuals(true);
    }

    seedFallHistory ()
    {
        this.history = [];
        let sx = 120;
        let sy = this.groundY;
        let svy = 0;

        for (let i = 0; i < 130; i++)
        {
            sx += 2.95;
            if (sx > this.leftEdge)
            {
                svy += 14;
                sy += svy * 0.016;
            }
            const frame = 5 + (Math.floor(i / 6) % 4);
            this.history.push({ x: sx, y: sy, vx: 215, vy: svy, frame });
        }

        const last = this.history[this.history.length - 1];
        this.player.setPosition(last.x, last.y).setFrame(last.frame);
    }

    setRewindVisuals (active)
    {
        if (active === this.isRewinding)
        {
            return;
        }
        this.isRewinding = active;
        this.rewindWash.setVisible(active);
        if (active)
        {
            this.sepiaFilter.colorMatrix.sepia();
            this.modeBadge.setText('◀◀ REWINDING TIME').setColor('#fbbf24');
        }
        else
        {
            this.sepiaFilter.colorMatrix.reset();
            this.modeBadge.setText('▶ RECORDING HISTORY').setColor('#4ade80');
        }
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.033);
        const wantRewind = this.autoDemo
            ? this.autoRewinding
            : (this.keyR.isDown || this.keyShift.isDown || this.btnHeld);

        //  Spin saw backward during rewind!
        this.saw.angle += (wantRewind ? -240 : 240) * dt;

        if (wantRewind && this.history.length > 1)
        {
            this.setRewindVisuals(true);
            this.player.anims.stop();

            //  Pop frames smoothly (~35 fps during auto-demo rewind so the reverse curve stays vivid!)
            this.rewindStepAcc += this.autoDemo ? dt * 36 : dt * 65;
            while (this.rewindStepAcc >= 1 && this.history.length > 1)
            {
                this.rewindStepAcc -= 1;
                const snap = this.history.pop();
                this.player.setPosition(snap.x, snap.y).setFrame(snap.frame);
                this.vx = snap.vx;
                this.vy = snap.vy;
                this.onGround = snap.y <= this.groundY + 1 && (snap.x <= this.leftEdge || snap.x >= this.rightEdge);
            }

            if (Math.random() < 0.55)
            {
                this.sandSparks.explode(2, this.player.x, this.player.y - 24);
            }

            if (this.autoDemo && this.player.x <= 210)
            {
                this.autoRewinding = false;
            }
        }
        else
        {
            this.setRewindVisuals(false);

            if (this.autoDemo)
            {
                this.vx = 235;
                this.player.anims.play('dude-right', true);
                if (this.autoJumpAfterRewind && this.onGround && this.player.x >= 365 && this.player.x <= 395)
                {
                    this.vy = -490;
                    this.onGround = false;
                }
            }
            else
            {
                if (this.cursors.left.isDown || this.wasd.A.isDown)
                {
                    this.vx = -245;
                    this.player.anims.play('dude-left', true);
                }
                else if (this.cursors.right.isDown || this.wasd.D.isDown)
                {
                    this.vx = 245;
                    this.player.anims.play('dude-right', true);
                }
                else
                {
                    this.vx = 0;
                    this.player.anims.play('dude-turn');
                }

                if ((this.cursors.up.isDown || this.wasd.W.isDown || this.cursors.space.isDown) && this.onGround)
                {
                    this.vy = -495;
                    this.onGround = false;
                }
            }

            //  Move & apply gravity
            this.player.x = Phaser.Math.Clamp(this.player.x + this.vx * dt, 36, 764);
            const overGround = this.player.x <= this.leftEdge || this.player.x >= this.rightEdge;

            if (!overGround || !this.onGround)
            {
                this.vy += 1200 * dt;
                this.player.y += this.vy * dt;
                if (overGround && this.vy >= 0 && this.player.y >= this.groundY && this.player.y <= this.groundY + 26)
                {
                    this.player.y = this.groundY;
                    this.vy = 0;
                    this.onGround = true;
                }
            }

            //  Record current frame into the circular history buffer
            this.history.push({
                x: this.player.x,
                y: this.player.y,
                vx: this.vx,
                vy: this.vy,
                frame: this.player.frame.name
            });
            if (this.history.length > this.maxHistory)
            {
                this.history.shift();
            }

            //  Pit fall triggers rewind in auto-demo (or prompts user to hold R)
            if (this.player.y > 506)
            {
                if (this.autoDemo)
                {
                    this.autoRewinding = true;
                    this.autoJumpAfterRewind = !this.autoJumpAfterRewind;
                }
                else
                {
                    this.player.y = 506;
                    this.vy = 0;
                }
            }

            //  Auto-demo loop reset once star is reached
            if (this.autoDemo && this.player.x > 670)
            {
                this.autoJumpAfterRewind = false;
                this.seedFallHistory();
                this.autoRewinding = true;
            }
        }

        //  Draw recorded trajectory curve + ghost silhouettes
        this.trailGfx.clear();
        if (this.history.length > 2)
        {
            this.trailGfx.lineStyle(3, this.isRewinding ? 0xfbbf24 : 0x38bdf8, this.isRewinding ? 0.85 : 0.4);
            this.trailGfx.beginPath();
            for (let i = 0; i < this.history.length; i += 2)
            {
                const pt = this.history[i];
                if (i === 0)
                {
                    this.trailGfx.moveTo(pt.x, pt.y - 26);
                }
                else
                {
                    this.trailGfx.lineTo(pt.x, pt.y - 26);
                }
            }
            this.trailGfx.strokePath();
        }

        for (let i = 0; i < this.ghostPool.length; i++)
        {
            const idx = this.history.length - 1 - (i + 1) * 7;
            if (this.isRewinding && idx >= 0)
            {
                const pt = this.history[idx];
                this.ghostPool[i].setPosition(pt.x, pt.y).setFrame(pt.frame).setAlpha(0.45 - i * 0.065);
            }
            else
            {
                this.ghostPool[i].setAlpha(0);
            }
        }

        //  Draw History Buffer Scrub Bar
        const ratio = this.history.length / this.maxHistory;
        const sec = (this.history.length / 60).toFixed(1);
        this.bufferText.setText(`BUFFER: ${sec}s / 3.0s`);

        this.barGfx.clear();
        this.barGfx.fillStyle(0x1e293b, 1);
        this.barGfx.fillRoundedRect(146, 98, 508, 12, 4);
        this.barGfx.fillStyle(this.isRewinding ? 0xf59e0b : 0x38bdf8, 1);
        this.barGfx.fillRoundedRect(148, 100, 504 * ratio, 8, 3);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120e24',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
