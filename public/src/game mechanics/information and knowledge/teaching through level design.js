class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('crate', 'assets/sprites/crate32.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        this.add.text(400, 26, 'Teaching Through Level Design', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#0c2340', strokeThickness: 5
        }).setOrigin(0.5).setDepth(20);

        //  World 1-1 style ground with a safe jump gap (x = 424..512)
        this.groundY = 472;
        this.drawGroundSegment(0, 424);
        this.drawGroundSegment(512, 800);

        //  Beat 1: Golden '?' curiosity block suspended directly over patrolling enemy lane
        this.qBlockBaseY = 342;
        this.qBlock = this.add.rectangle(238, this.qBlockBaseY, 44, 44, 0xf59e0b)
            .setStrokeStyle(3, 0x78350f).setDepth(6);
        this.qMark = this.add.text(238, this.qBlockBaseY, '?', {
            fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold', color: '#fffbeb', stroke: '#78350f', strokeThickness: 4
        }).setOrigin(0.5).setDepth(7);

        //  Flanking brick blocks + second golden '?' block framing the World 1-1 sightline
        this.add.image(194, this.qBlockBaseY, 'crate').setDisplaySize(44, 44).setDepth(6);
        this.add.rectangle(282, this.qBlockBaseY, 44, 44, 0xf59e0b).setStrokeStyle(3, 0x78350f).setDepth(6);
        this.add.text(282, this.qBlockBaseY, '?', {
            fontFamily: 'Arial', fontSize: '28px', fontStyle: 'bold', color: '#fffbeb', stroke: '#78350f', strokeThickness: 4
        }).setOrigin(0.5).setDepth(7);

        //  Beat 3: Elevated goal platform inviting a final jump
        for (let i = 0; i < 3; i++)
        {
            this.add.image(612 + i * 44, 388, 'crate').setDisplaySize(44, 44).setDepth(6);
        }
        this.goalStar = this.add.image(700, 326, 'star').setScale(0.55).setDepth(8);
        this.tweens.add({ targets: this.goalStar, angle: 360, duration: 4000, repeat: -1 });

        //  Beat 2: Parabolic gem arc silently showing the exact jump trajectory over the gap
        this.arcGems = [
            { x: 432, y: 390 },
            { x: 468, y: 354 },
            { x: 504, y: 390 }
        ].map((pt) =>
        {
            const img = this.add.image(pt.x, pt.y, 'diamond').setScale(0.9).setDepth(7);
            this.tweens.add({ targets: img, y: pt.y - 6, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
            return img;
        });

        //  Reward star popping from the '?' block
        this.popStar = this.add.image(238, this.qBlockBaseY, 'star').setScale(0.45).setDepth(5).setVisible(false);

        //  Optional Design-Lens overlay (shows silent affordances without tutorial popups)
        this.lensGfx = this.add.graphics().setDepth(3);
        this.lensLabels = [];
        this.showLens = true;
        this.buildDesignLens();

        const lensBtn = this.add.rectangle(692, 68, 168, 30, 0x0f172a, 0.85)
            .setStrokeStyle(2, 0x38bdf8).setInteractive({ useHandCursor: true }).setDepth(18);
        this.lensBtnText = this.add.text(692, 68, 'DESIGN LENS: ON', {
            fontFamily: 'monospace', fontSize: '12px', fontStyle: 'bold', color: '#7dd3fc'
        }).setOrigin(0.5).setDepth(19);
        lensBtn.on('pointerdown', () =>
        {
            this.showLens = !this.showLens;
            this.lensBtnText.setText(this.showLens ? 'DESIGN LENS: ON' : 'DESIGN LENS: OFF');
            this.lensGfx.setVisible(this.showLens);
            this.lensLabels.forEach((t) => t.setVisible(this.showLens));
        });

        const replayBtn = this.add.rectangle(94, 68, 124, 30, 0x2563eb)
            .setStrokeStyle(2, 0xffffff, 0.7).setInteractive({ useHandCursor: true }).setDepth(18);
        this.add.text(94, 68, 'REPLAY (R)', {
            fontFamily: 'Arial', fontSize: '12px', fontStyle: 'bold', color: '#ffffff'
        }).setOrigin(0.5).setDepth(19);
        replayBtn.on('pointerdown', () => this.resetRun(false));

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 20
            });

            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Player and approaching slime enemy
        this.player = this.add.sprite(74, this.groundY - 30, 'dude', 4).setScale(1.25).setDepth(10);
        this.slime = this.add.image(358, this.groundY - 22, 'slime').setScale(0.95).setDepth(9);

        this.popFeedback = this.add.text(280, 260, '', {
            fontFamily: 'Arial', fontSize: '18px', fontStyle: 'bold',
            color: '#fef08a', stroke: '#0c2340', strokeThickness: 5
        }).setOrigin(0.5).setDepth(16).setAlpha(0);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ], lifespan: 420, speed: { min: 60, max: 170 },
            scale: { start: 0.38, end: 0 }, blendMode: 'ADD', emitting: false
        }).setDepth(15);

        this.add.rectangle(400, 574, 800, 44, 0x0b1220, 0.72).setDepth(19);
        this.add.text(400, 574, 'Zero text tutorials inside the world! Arrow Keys / A-D to run, SPACE / UP to jump, R to reset', {
            fontFamily: 'Arial', fontSize: '13px', color: '#ffffff', stroke: '#0c2340', strokeThickness: 4
        }).setOrigin(0.5).setDepth(20);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('A,D,W,SPACE,R');

        this.autoDemo = true;
        this.resetRun(true);
    }

    drawGroundSegment (x1, x2)
    {
        const w = x2 - x1;
        this.add.rectangle(x1 + w / 2, 536, w, 128, 0x7c4a26).setDepth(4);
        this.add.rectangle(x1 + w / 2, 480, w, 18, 0x22c55e).setDepth(5);
        this.add.rectangle(x1 + w / 2, 490, w, 4, 0x15803d).setDepth(5);
    }

    buildDesignLens ()
    {
        //  Subtle dashed trajectory & sightline indicators showing the silent teaching beats
        this.lensGfx.lineStyle(2, 0xffffff, 0.55);
        for (let i = 0; i < 12; i++)
        {
            const t1 = i / 12;
            const t2 = (i + 0.55) / 12;
            const x1 = Phaser.Math.Linear(396, 540, t1);
            const y1 = 446 - Math.sin(t1 * Math.PI) * 102;
            const x2 = Phaser.Math.Linear(396, 540, t2);
            const y2 = 446 - Math.sin(t2 * Math.PI) * 102;
            this.lensGfx.lineBetween(x1, y1, x2, y2);
        }

        const tags = [
            { x: 238, y: 214, text: '1. CURIOSITY (?)' },
            { x: 356, y: 274, text: '2. SAFE STOMP' },
            { x: 468, y: 318, text: '3. COIN ARC = JUMP' },
            { x: 672, y: 238, text: '4. GOAL SIGHTLINE' }
        ];
        tags.forEach((t) =>
        {
            this.lensLabels.push(this.add.text(t.x, t.y, t.text, {
                fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold',
                color: '#fef08a', backgroundColor: '#0c2340', padding: { x: 5, y: 2 }
            }).setOrigin(0.5).setDepth(14));
        });
    }

    resetRun (preAdvance)
    {
        this.player.setPosition(preAdvance ? 132 : 74, this.groundY - 30).anims.play('dude-turn');
        this.vx = 0;
        this.vy = 0;
        this.onGround = true;
        this.qHit = false;
        this.slimeAlive = true;
        this.slime.setPosition(preAdvance ? 344 : 362, this.groundY - 22).setVisible(true).setScale(0.95);
        this.qBlock.setFillStyle(0xf59e0b);
        this.qMark.setVisible(true);
        this.popStar.setVisible(false);
        this.arcGems.forEach((g) => g.setVisible(true));
        this.goalReached = false;
        this.demoTimer = preAdvance ? 0.25 : 0;
    }

    flashPopup (x, y, text)
    {
        this.popFeedback.setText(text).setPosition(x, y).setAlpha(1);
        this.tweens.killTweensOf(this.popFeedback);
        this.tweens.add({ targets: this.popFeedback, y: y - 34, alpha: 0, duration: 750 });
    }

    update (time, delta)
    {
        const dt = Math.min(delta / 1000, 0.04);

        if (Phaser.Input.Keyboard.JustDown(this.keys.R))
        {
            this.autoDemo = false;
            this.resetRun(false);
            return;
        }

        const left = this.cursors.left.isDown || this.keys.A.isDown;
        const right = this.cursors.right.isDown || this.keys.D.isDown;
        const jump = Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.keys.W) || Phaser.Input.Keyboard.JustDown(this.keys.SPACE);

        if (left || right || jump)
        {
            this.autoDemo = false;
        }

        if (this.autoDemo)
        {
            this.demoTimer += dt;
            this.vx = this.goalReached ? 0 : 175;
            //  Auto-demo naturally bumps the '?' block, stomps the slime, and follows the gem arc
            const shouldJump = this.onGround && (
                (this.player.x > 192 && this.player.x < 218 && !this.qHit) ||
                (this.player.x > 392 && this.player.x < 416) ||
                (this.player.x > 542 && this.player.x < 568)
            );
            if (shouldJump)
            {
                this.vy = -545;
                this.onGround = false;
            }
            if (this.demoTimer > 4.6)
            {
                this.resetRun(false);
            }
        }
        else
        {
            this.vx = left ? -210 : (right ? 210 : 0);
            if (jump && this.onGround)
            {
                this.vy = -545;
                this.onGround = false;
            }
        }

        if (this.vx < 0)
        {
            this.player.anims.play('dude-left', true);
        }
        else if (this.vx > 0)
        {
            this.player.anims.play('dude-right', true);
        }
        else
        {
            this.player.anims.play('dude-turn');
        }

        this.vy += 1260 * dt;
        this.player.x = Phaser.Math.Clamp(this.player.x + this.vx * dt, 24, 776);
        this.player.y += this.vy * dt;

        //  Floor & raised platform collisions
        this.onGround = false;
        const overGap = this.player.x > 426 && this.player.x < 510;
        if (!overGap && this.player.y >= this.groundY - 30 && this.vy >= 0)
        {
            this.player.y = this.groundY - 30;
            this.vy = 0;
            this.onGround = true;
        }
        if (this.player.x > 588 && this.player.x < 726 && this.player.y >= 336 && this.player.y <= 362 && this.vy >= 0)
        {
            this.player.y = 336;
            this.vy = 0;
            this.onGround = true;
        }
        if (this.player.y > 590)
        {
            this.resetRun(false);
        }

        //  Bump '?' block from below -> pops reward star
        if (!this.qHit && this.vy < 0 && Math.abs(this.player.x - 238) < 34 && Math.abs(this.player.y - (this.qBlockBaseY + 46)) < 26)
        {
            this.qHit = true;
            this.vy = 40;
            this.qBlock.setFillStyle(0x78716c);
            this.qMark.setVisible(false);
            this.tweens.add({ targets: this.qBlock, y: this.qBlockBaseY - 10, duration: 80, yoyo: true });
            this.popStar.setPosition(238, this.qBlockBaseY - 20).setVisible(true);
            this.tweens.add({ targets: this.popStar, y: this.qBlockBaseY - 64, duration: 360, ease: 'Back.easeOut' });
            this.sparks.explode(12, 238, this.qBlockBaseY - 26);
            this.flashPopup(238, 286, '★ BONUS!');
        }

        //  Approaching slime enemy -> stompable from above!
        if (this.slimeAlive)
        {
            this.slime.x -= 64 * dt;
            if (this.slime.x < 120)
            {
                this.slime.x = 390;
            }
            if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.slime.x, this.slime.y) < 42)
            {
                if (this.vy > 0 && this.player.y < this.slime.y)
                {
                    this.slimeAlive = false;
                    this.vy = -340;
                    this.slime.setVisible(false);
                    this.sparks.explode(14, this.slime.x, this.slime.y);
                    this.flashPopup(this.slime.x, this.slime.y - 36, 'STOMP!');
                }
                else if (!this.autoDemo)
                {
                    this.resetRun(false);
                }
            }
        }

        //  Collect arc gems & goal star
        this.arcGems.forEach((g) =>
        {
            if (g.visible && Phaser.Math.Distance.Between(this.player.x, this.player.y, g.x, g.y) < 34)
            {
                g.setVisible(false);
                this.sparks.explode(6, g.x, g.y);
            }
        });

        if (!this.goalReached && Phaser.Math.Distance.Between(this.player.x, this.player.y, this.goalStar.x, this.goalStar.y) < 44)
        {
            this.goalReached = true;
            this.sparks.explode(20, this.goalStar.x, this.goalStar.y);
            this.flashPopup(670, 260, 'LEVEL CLEAR!');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
