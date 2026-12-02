class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('gem', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.stageGfx = this.add.graphics().setDepth(2);
        this.portalGfx = this.add.graphics().setDepth(3);
        this.barGfx = this.add.graphics().setDepth(10);

        //  Animated Phaser dude frames from firstgame
        this.anims.create({
            key: 'left',
            frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
            frameRate: 10,
            repeat: -1
        });

        this.anims.create({
            key: 'turn',
            frames: [ { key: 'dude', frame: 4 } ],
            frameRate: 20
        });

        this.anims.create({
            key: 'right',
            frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
            frameRate: 10,
            repeat: -1
        });

        //  Bottom floor (always solid) + upper tier platforms (one-way pass-through for jumping & ladders)
        this.ground = this.physics.add.staticGroup();
        this.upperPlatforms = this.physics.add.staticGroup();

        const platSpecs = [
            { x: 400, y: 526, w: 740, h: 20, isGround: true },
            { x: 205, y: 404, w: 310, h: 18, isGround: false },
            { x: 595, y: 404, w: 310, h: 18, isGround: false },
            { x: 400, y: 282, w: 380, h: 18, isGround: false },
            { x: 165, y: 162, w: 230, h: 18, isGround: false },
            { x: 635, y: 162, w: 250, h: 18, isGround: false }
        ];
        this.platSpecs = platSpecs;

        for (const p of platSpecs)
        {
            const rect = this.add.rectangle(p.x, p.y, p.w, p.h, 0x334155).setVisible(false);
            this.physics.add.existing(rect, true);
            if (p.isGround)
            {
                this.ground.add(rect);
            }
            else
            {
                this.upperPlatforms.add(rect);
            }
        }

        //  Climbable ladders connecting every tier cleanly from top surface to bottom floor
        this.ladders = [
            { x: 130, yTop: 395, yBot: 516 },
            { x: 670, yTop: 395, yBot: 516 },
            { x: 285, yTop: 273, yBot: 395 },
            { x: 515, yTop: 273, yBot: 395 },
            { x: 245, yTop: 153, yBot: 273 },
            { x: 555, yTop: 153, yBot: 273 }
        ];
        this.drawStageArchitecture();

        //  Exit door on top-right platform
        this.exitPos = { x: 705, y: 120 };
        this.exitLabel = this.add.text(this.exitPos.x, 78, 'LOCKED', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#fb7185', backgroundColor: '#0f172a', padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(6);

        this.player = this.physics.add.sprite(220, 488, 'dude', 4).setDepth(6);
        this.player.setCollideWorldBounds(true);
        this.player.setBodySize(22, 42).setOffset(5, 6);

        this.isClimbing = false;
        this.activeLadder = null;

        this.physics.add.collider(this.player, this.ground);
        this.physics.add.collider(this.player, this.upperPlatforms, null, (player, plat) =>
        {
            //  Disable platform underside/top blocking while climbing a ladder
            if (this.isClimbing)
            {
                return false;
            }
            //  One-way platform landing: only collide when descending onto the top surface
            return player.body.velocity.y >= 0 && player.body.bottom <= plat.body.top + 14;
        });

        this.gems = this.physics.add.group({ allowGravity: false });
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 70, max: 200 },
            scale: { start: 0.45, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(9);

        this.stage = 1;
        this.totalGems = 10;
        this.collected = 0;
        this.exitOpen = false;
        this.clearing = false;
        this.manualControl = false;

        //  HUD
        this.add.text(400, 26, 'Collect Everything to Clear', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.countText = this.add.text(24, 22, 'STAGE 1  •  0 / 10 GEMS', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setDepth(10);

        this.resetBtn = this.add.text(776, 22, 'RESET STAGE [R]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.resetBtn.on('pointerdown', () => this.spawnStage(this.stage, false));

        this.banner = this.add.text(400, 290, '', {
            fontFamily: 'Arial', fontSize: '34px', fontStyle: 'bold',
            color: '#4ade80', stroke: '#000000', strokeThickness: 6
        }).setOrigin(0.5).setDepth(12).setAlpha(0);

        this.add.text(400, 568, 'Arrows / WASD to run & climb ladders  •  Space to jump  •  Collect every gem to unlock Exit', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.physics.add.overlap(this.player, this.gems, (player, gem) =>
        {
            this.sparks.explode(14, gem.x, gem.y);
            gem.destroy();
            this.collected++;
            this.updateProgress();
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D,SPACE');
        this.wasd.SPACE.on('down', () =>
        {
            this.manualControl = true;

            if (this.clearing)
            {
                return;
            }

            if (this.isClimbing)
            {
                this.isClimbing = false;
                this.activeLadder = null;
                this.player.body.setAllowGravity(true);
                this.player.setVelocityY(-430);
            }
            else if (this.player.body.onFloor())
            {
                this.player.setVelocityY(-440);
            }
        });
        this.input.keyboard.on('keydown-R', () => this.spawnStage(this.stage, false));

        this.spawnStage(1, true);
    }

    drawStageArchitecture ()
    {
        const g = this.stageGfx;
        g.clear();

        //  Crisp retro brick platforms with bright top bevel & mortar lines
        for (const p of this.platSpecs)
        {
            const left = p.x - p.w / 2;
            const top = p.y - p.h / 2;
            g.fillStyle(0x9a3412, 1);
            g.fillRoundedRect(left, top, p.w, p.h, 4);
            g.fillStyle(0xea580c, 1);
            g.fillRect(left + 2, top + 1, p.w - 4, 5);
            g.lineStyle(2, 0xfdba74, 0.85);
            g.strokeRoundedRect(left, top, p.w, p.h, 4);

            g.lineStyle(1.5, 0x431407, 0.7);
            for (let bx = left + 26; bx < left + p.w - 8; bx += 26)
            {
                g.lineBetween(bx, top + 2, bx, top + p.h - 2);
            }
        }

        //  Golden arcade ladders
        for (const l of this.ladders)
        {
            g.lineStyle(4, 0xd97706, 1);
            g.lineBetween(l.x - 14, l.yTop, l.x - 14, l.yBot);
            g.lineBetween(l.x + 14, l.yTop, l.x + 14, l.yBot);
            g.lineStyle(3, 0xfde047, 1);
            for (let y = l.yTop + 12; y < l.yBot; y += 16)
            {
                g.lineBetween(l.x - 14, y, l.x + 14, y);
            }
        }
    }

    spawnStage (num, preProgress = false)
    {
        this.stage = num;
        this.gems.clear(true, true);
        this.collected = preProgress ? 2 : 0;
        this.exitOpen = false;
        this.clearing = false;
        this.isClimbing = false;
        this.activeLadder = null;
        this.player.body.setAllowGravity(true);
        this.player.setPosition(preProgress ? 260 : 95, 488).setVelocity(0, 0);
        this.player.play('turn');
        this.demoStep = 0;

        const coords = [
            { x: 185, y: 486 }, { x: 315, y: 486 }, { x: 465, y: 486 }, { x: 595, y: 486 },
            { x: 585, y: 364 }, { x: 195, y: 364 },
            { x: 350, y: 242 }, { x: 455, y: 242 },
            { x: 120, y: 122 }, { x: 615, y: 122 }
        ];

        const startIdx = preProgress ? 2 : 0;
        for (let i = startIdx; i < coords.length; i++)
        {
            const pt = coords[i];
            const gem = this.gems.create(pt.x, pt.y, 'gem').setScale(1.05).setDepth(5);
            this.tweens.add({
                targets: gem,
                y: pt.y - 7,
                duration: 750,
                delay: i * 70,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }

        this.updateProgress();
    }

    updateProgress ()
    {
        this.countText.setText(`STAGE ${this.stage}  •  ${this.collected} / ${this.totalGems} GEMS`);
        this.exitOpen = this.collected >= this.totalGems;

        if (this.exitOpen)
        {
            this.exitLabel.setText('EXIT OPEN!').setColor('#4ade80');
            this.sparks.explode(22, this.exitPos.x, this.exitPos.y);
        }
        else
        {
            this.exitLabel.setText(`LOCKED (${this.totalGems - this.collected})`).setColor('#fb7185');
        }
    }

    findLadder ()
    {
        const feetY = this.player.body.bottom;
        for (const l of this.ladders)
        {
            if (Math.abs(this.player.x - l.x) < 26 && feetY >= l.yTop - 8 && feetY <= l.yBot + 10)
            {
                return l;
            }
        }
        return null;
    }

    update (time)
    {
        const left = this.cursors.left.isDown || this.wasd.A.isDown;
        const right = this.cursors.right.isDown || this.wasd.D.isDown;
        const up = this.cursors.up.isDown || this.wasd.W.isDown;
        const down = this.cursors.down.isDown || this.wasd.S.isDown;

        if (left || right || up || down || this.wasd.SPACE.isDown)
        {
            this.manualControl = true;
        }

        if (this.clearing)
        {
            this.drawOverlays(time);
            return;
        }

        const ladder = this.findLadder();

        if (this.manualControl)
        {
            const feetY = this.player.body.bottom;

            //  Start climbing when pressing UP (below ladder top) or DOWN (above ladder bottom)
            if (ladder && !this.isClimbing)
            {
                if ((up && feetY > ladder.yTop + 4) || (down && feetY < ladder.yBot - 4))
                {
                    this.isClimbing = true;
                    this.activeLadder = ladder;
                    this.player.body.setAllowGravity(false);
                    this.player.setVelocity(0, 0);
                }
            }

            if (this.isClimbing)
            {
                //  Leave climbing if stepping clear of the ladder
                if (!ladder)
                {
                    this.isClimbing = false;
                    this.activeLadder = null;
                    this.player.body.setAllowGravity(true);
                }
                else
                {
                    this.player.body.setAllowGravity(false);
                    const vx = (right ? 170 : 0) - (left ? 170 : 0);
                    const vy = (down ? 185 : 0) - (up ? 185 : 0);
                    this.player.setVelocity(vx, vy);

                    //  Gently align to ladder center while moving vertically
                    if (vy !== 0 && vx === 0)
                    {
                        this.player.x = Phaser.Math.Linear(this.player.x, ladder.x, 0.25);
                    }

                    //  Step smoothly onto the upper platform once feet reach ladder top
                    if (up && feetY <= ladder.yTop + 1)
                    {
                        this.player.y = ladder.yTop - this.player.body.halfHeight - 3;
                        this.player.setVelocityY(0);
                        this.isClimbing = false;
                        this.activeLadder = null;
                        this.player.body.setAllowGravity(true);
                    }
                    //  Step smoothly onto the lower floor once feet reach ladder bottom
                    else if (down && feetY >= ladder.yBot - 1)
                    {
                        this.isClimbing = false;
                        this.activeLadder = null;
                        this.player.body.setAllowGravity(true);
                    }

                    if (vx < 0) this.player.play('left', true);
                    else if (vx > 0) this.player.play('right', true);
                    else this.player.play('turn', true);
                }
            }
            else
            {
                this.player.body.setAllowGravity(true);
                const vx = (right ? 240 : 0) - (left ? 240 : 0);
                this.player.setVelocityX(vx);

                if (vx < 0) this.player.play('left', true);
                else if (vx > 0) this.player.play('right', true);
                else this.player.play('turn', true);

                if (up && !ladder && this.player.body.onFloor())
                {
                    this.player.setVelocityY(-440);
                }
            }
        }
        else
        {
            //  Clean auto-demo: run across the bottom tier, climb the right ladder up to tier 2, and collect gems
            this.runAutoDemo();
        }

        if (this.exitOpen && !this.clearing && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.exitPos.x, this.exitPos.y) < 38)
        {
            this.clearing = true;
            this.isClimbing = false;
            this.player.setVelocity(0, 0);
            this.player.play('turn');
            this.sparks.explode(30, this.exitPos.x, this.exitPos.y);
            this.banner.setText(`STAGE ${this.stage} CLEAR!`).setAlpha(1).setScale(0.75);
            this.tweens.add({
                targets: this.banner,
                scale: 1.08,
                duration: 420,
                ease: 'Back.easeOut',
                yoyo: true,
                hold: 550,
                onComplete: () =>
                {
                    this.banner.setAlpha(0);
                    this.spawnStage(this.stage + 1, false);
                }
            });
        }

        this.drawOverlays(time);
    }

    runAutoDemo ()
    {
        //  Demo path: walk right to ladder x=670, climb up to tier 2 (yTop=395), then walk left to ladder x=515, etc.
        const waypoints = [
            { mode: 'walk', x: 670 },
            { mode: 'climb', ladderX: 670, targetFootY: 395 },
            { mode: 'walk', x: 515 },
            { mode: 'climb', ladderX: 515, targetFootY: 273 },
            { mode: 'walk', x: 340 },
            { mode: 'walk', x: 555 },
            { mode: 'climb', ladderX: 555, targetFootY: 153 },
            { mode: 'walk', x: 625 }
        ];

        const wp = waypoints[this.demoStep % waypoints.length];

        if (wp.mode === 'walk')
        {
            this.isClimbing = false;
            this.player.body.setAllowGravity(true);
            const dx = wp.x - this.player.x;
            if (Math.abs(dx) < 8)
            {
                this.player.setVelocityX(0);
                this.demoStep++;
                if (this.demoStep >= waypoints.length)
                {
                    this.spawnStage(this.stage, true);
                }
            }
            else
            {
                const dir = dx > 0 ? 1 : -1;
                this.player.setVelocityX(dir * 200);
                this.player.play(dir > 0 ? 'right' : 'left', true);
            }
        }
        else
        {
            this.isClimbing = true;
            this.player.body.setAllowGravity(false);
            this.player.x = Phaser.Math.Linear(this.player.x, wp.ladderX, 0.3);
            this.player.setVelocity(0, -170);
            this.player.play('turn', true);

            if (this.player.body.bottom <= wp.targetFootY + 1)
            {
                this.player.y = wp.targetFootY - this.player.body.halfHeight - 3;
                this.player.setVelocity(0, 0);
                this.isClimbing = false;
                this.player.body.setAllowGravity(true);
                this.demoStep++;
            }
        }
    }

    drawOverlays (time)
    {
        //  Draw Exit Portal (locked crimson bars vs glowing open emerald gateway)
        const ex = this.exitPos.x;
        const ey = this.exitPos.y;
        this.portalGfx.clear();
        this.portalGfx.fillStyle(this.exitOpen ? 0x10b981 : 0x1e293b, 0.94);
        this.portalGfx.fillRoundedRect(ex - 26, ey - 32, 52, 62, { tl: 26, tr: 26, bl: 2, br: 2 });
        this.portalGfx.lineStyle(4, this.exitOpen ? 0x6ee7b7 : 0xfb7185, 1);
        this.portalGfx.strokeRoundedRect(ex - 26, ey - 32, 52, 62, { tl: 26, tr: 26, bl: 2, br: 2 });

        if (this.exitOpen)
        {
            const pulse = 14 + Math.sin(time * 0.01) * 5;
            this.portalGfx.fillStyle(0xd1fae5, 0.65);
            this.portalGfx.fillCircle(ex, ey, pulse);
        }
        else
        {
            this.portalGfx.lineStyle(3, 0x94a3b8, 0.9);
            this.portalGfx.lineBetween(ex - 10, ey - 24, ex - 10, ey + 28);
            this.portalGfx.lineBetween(ex, ey - 28, ex, ey + 28);
            this.portalGfx.lineBetween(ex + 10, ey - 24, ex + 10, ey + 28);
        }

        //  Draw progress bar at top-left
        const pct = this.collected / this.totalGems;
        this.barGfx.clear();
        this.barGfx.fillStyle(0x0f172a, 0.9);
        this.barGfx.fillRoundedRect(24, 58, 210, 12, 5);
        this.barGfx.fillStyle(this.exitOpen ? 0x4ade80 : 0xfacc15, 1);
        this.barGfx.fillRoundedRect(26, 60, Math.max(8, 206 * pct), 8, 4);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121520',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 820 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
