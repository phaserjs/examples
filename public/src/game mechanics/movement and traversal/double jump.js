class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('trees', 'assets/skies/ms3-trees.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.tileSprite(400, 445, 800, 320, 'trees').setAlpha(0.55);

        //  Low starting ground and unreachable-by-1-jump high ledge
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(240, 505, 'platform').setDisplaySize(480, 44).refreshBody();
        this.platforms.create(650, 275, 'platform').setDisplaySize(260, 34).refreshBody();

        //  Goal star on the high ledge
        this.star = this.add.image(660, 222, 'star').setScale(0.45);
        this.tweens.add({
            targets: this.star,
            y: 210,
            duration: 650,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Mid-air puff burst particles
        this.puffEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 60, max: 180 },
            angle: { min: 150, max: 390 },
            scale: { start: 0.35, end: 0 },
            lifespan: 450,
            blendMode: 'ADD',
            emitting: false
        });

        //  Arc & expanding puff-ring graphics (pre-seed first jump arc so double-jump action is visible immediately)
        this.fxGraphics = this.add.graphics();
        this.arcPoints = [
            { x: 275, y: 455, color: 0x4cc9f0 },
            { x: 290, y: 432, color: 0x4cc9f0 },
            { x: 308, y: 410, color: 0x4cc9f0 },
            { x: 326, y: 392, color: 0x4cc9f0 }
        ];
        this.puffRing = null;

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

        //  Player starting mid-first-jump so the gold Double Jump pops right away
        this.player = this.physics.add.sprite(330, 390, 'dude', 4).setScale(1.15);
        this.player.setCollideWorldBounds(true);
        this.player.body.setGravityY(1150);
        this.player.setVelocity(235, -360);
        this.player.anims.play('dude-right', true);
        this.physics.add.collider(this.player, this.platforms);

        //  Header & Jump Pips HUD
        this.add.text(400, 28, 'Double Jump', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#110a24',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 76, 260, 36, 0x0f1024, 0.85).setStrokeStyle(2, 0xffcc44);
        this.hudLabel = this.add.text(305, 76, 'AIR JUMPS:', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#e0e6ff'
        }).setOrigin(0, 0.5);

        this.pip1 = this.add.circle(428, 76, 8, 0x4cc9f0).setStrokeStyle(2, 0xffffff);
        this.pip2 = this.add.circle(458, 76, 8, 0xffd166).setStrokeStyle(2, 0xffffff);

        this.callout = this.add.text(400, 330, '', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffd166',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0);

        this.add.text(400, 566, 'LEFT / RIGHT to move  •  Press SPACE / UP / Click again in mid-air to Double Jump!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.maxJumps = 2;
        this.jumpsLeft = 1;
        this.jumpStage = 1;
        this.manual = false;
        this.demoTimer = 320;
        this.demoStep = 1;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.performJump();
        });
    }

    performJump ()
    {
        if (this.jumpsLeft <= 0)
        {
            return;
        }

        const isSecond = this.jumpsLeft === 1;
        this.jumpsLeft--;
        this.jumpStage = isSecond ? 2 : 1;

        this.player.setVelocityY(isSecond ? -540 : -500);

        if (isSecond)
        {
            //  Mid-air double jump puff ring & burst
            this.puffEmitter.explode(16, this.player.x, this.player.y + 20);
            this.puffRing = { x: this.player.x, y: this.player.y + 18, r: 8, alpha: 1 };
            this.tweens.killTweensOf(this.callout);
            this.callout.setPosition(this.player.x, this.player.y - 36).setText('DOUBLE JUMP!').setAlpha(1);
            this.tweens.add({
                targets: this.callout,
                y: this.player.y - 64,
                alpha: 0,
                duration: 900,
                ease: 'Cubic.easeOut'
            });
        }
        else
        {
            this.arcPoints = [];
        }
    }

    update (time, delta)
    {
        const onFloor = this.player.body.blocked.down;

        if (onFloor && this.player.body.velocity.y >= 0)
        {
            this.jumpsLeft = this.maxJumps;
            this.jumpStage = 0;
        }

        if (!this.manual)
        {
            //  Auto-demo timed so 2nd jump pops right around t=540ms -> soaring at t=700ms and landing on high ledge
            this.demoTimer += delta;

            if (this.demoStep === 0)
            {
                this.player.setVelocityX(235);
                this.player.anims.play('dude-right', true);
                if (this.demoTimer >= 120 && onFloor)
                {
                    this.performJump();
                    this.demoStep = 1;
                }
            }
            else if (this.demoStep === 1)
            {
                this.player.setVelocityX(235);
                this.player.anims.play('dude-right', true);
                if (this.demoTimer >= 540)
                {
                    this.performJump();
                    this.demoStep = 2;
                }
            }
            else if (this.demoStep === 2)
            {
                if (this.player.x < 640)
                {
                    this.player.setVelocityX(235);
                    this.player.anims.play('dude-right', true);
                }
                else
                {
                    this.player.setVelocityX(0);
                    this.player.anims.play('dude-turn');
                }
                if (this.demoTimer >= 2600)
                {
                    this.player.setPosition(275, 455).setVelocity(0, 0);
                    this.arcPoints = [];
                    this.demoTimer = 0;
                    this.demoStep = 0;
                }
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.player.setVelocityX(-235);
                this.player.anims.play('dude-left', true);
            }
            else if (this.cursors.right.isDown)
            {
                this.player.setVelocityX(235);
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.setVelocityX(0);
                this.player.anims.play('dude-turn');
            }

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up))
            {
                this.performJump();
            }

            if (this.player.y > 560)
            {
                this.player.setPosition(275, 440).setVelocity(0, 0);
            }
        }

        //  Update HUD pips
        this.pip1.setFillStyle(this.jumpsLeft >= 1 ? 0x4cc9f0 : 0x262c44);
        this.pip2.setFillStyle(this.jumpsLeft >= 2 ? 0xffd166 : 0x262c44);

        //  Record color-coded arc points (cyan for 1st jump, gold for 2nd jump)
        if (!onFloor)
        {
            const last = this.arcPoints[this.arcPoints.length - 1];
            if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 12)
            {
                this.arcPoints.push({
                    x: this.player.x,
                    y: this.player.y,
                    color: this.jumpStage === 2 ? 0xffd166 : 0x4cc9f0
                });
            }
        }

        this.fxGraphics.clear();
        for (const p of this.arcPoints)
        {
            this.fxGraphics.fillStyle(p.color, 0.9);
            this.fxGraphics.fillCircle(p.x, p.y, 4);
        }

        if (this.puffRing)
        {
            this.puffRing.r += delta * 0.085;
            this.puffRing.alpha -= delta * 0.0014;
            if (this.puffRing.alpha <= 0)
            {
                this.puffRing = null;
            }
            else
            {
                this.fxGraphics.lineStyle(3, 0xffd166, this.puffRing.alpha);
                this.fxGraphics.strokeEllipse(this.puffRing.x, this.puffRing.y, this.puffRing.r * 2.2, this.puffRing.r * 0.85);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
