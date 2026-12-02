class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.image('trees', 'assets/skies/ms3-trees.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('gem', 'assets/sprites/gem.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');
        this.add.tileSprite(400, 445, 800, 320, 'trees').setAlpha(0.55);

        //  Solid ground floor
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(400, 504, 'platform').setDisplaySize(800, 48).refreshBody();

        //  Reference height markers for Tap vs Hold
        const g = this.add.graphics();
        g.lineStyle(2, 0x66e0ff, 0.55);
        for (let x = 80; x < 720; x += 20)
        {
            g.lineBetween(x, 380, x + 10, 380);
        }
        g.lineStyle(2, 0xffd166, 0.65);
        for (let x = 80; x < 720; x += 20)
        {
            g.lineBetween(x, 225, x + 10, 225);
        }

        this.add.text(90, 362, 'SHORT TAP PEAK', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#8ce8ff'
        });
        this.add.text(90, 206, 'FULL HOLD PEAK', {
            fontFamily: 'monospace',
            fontSize: '13px',
            color: '#ffd166'
        });

        this.add.image(265, 380, 'gem').setScale(0.95).setAlpha(0.85);
        this.add.image(535, 225, 'star').setScale(0.45).setAlpha(0.9);

        //  Trail graphics (shows previous short hop & current jump arc side by side)
        this.trailGraphics = this.add.graphics();
        this.tapArc = [];
        for (let i = 0; i <= 14; i++)
        {
            const f = i / 14;
            this.tapArc.push({ x: 205 + f * 120, y: 455 - Math.sin(f * Math.PI) * 82 });
        }
        this.liveArc = [];

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue' ],
            speed: { min: 40, max: 120 },
            scale: { start: 0.25, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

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

        //  Player — launch straight into a FULL HOLD leap so both arcs show clearly right away
        this.player = this.physics.add.sprite(480, 452, 'dude', 4).setScale(1.15);
        this.player.setCollideWorldBounds(true);
        this.player.body.setGravityY(1250);
        this.player.setVelocity(75, -735);
        this.player.anims.play('dude-right', true);
        this.physics.add.collider(this.player, this.platforms);

        //  Header & Hold Meter HUD
        this.add.text(400, 28, 'Variable Jump Height', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b132b',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 82, 340, 44, 0x0b1628, 0.85).setStrokeStyle(2, 0x4cc9f0);
        this.modeLabel = this.add.text(248, 82, 'FULL HOLD', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffd166'
        }).setOrigin(0, 0.5);

        this.add.rectangle(365, 82, 185, 16, 0x1c2b45).setOrigin(0, 0.5);
        this.holdBar = this.add.rectangle(365, 82, 0, 16, 0xffd166).setOrigin(0, 0.5);

        this.add.text(400, 566, 'TAP SPACE / Click for a short hop  •  HOLD longer for a high leap  •  LEFT / RIGHT to move', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls & state
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.manual = false;
        this.isHolding = true;
        this.holdMs = 120;
        this.pointerHeld = false;
        this.demoTimer = 0;
        this.demoPhase = 0;
        this.demoStarted = true;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.pointerHeld = true;
            this.startJump();
        });

        this.input.on('pointerup', () =>
        {
            this.pointerHeld = false;
            this.releaseJump();
        });
    }

    startJump ()
    {
        if (this.player.body.blocked.down)
        {
            this.player.setVelocityY(-735);
            this.isHolding = true;
            this.holdMs = 0;
            this.liveArc = [];
            this.sparks.explode(10, this.player.x, this.player.y + 24);
        }
    }

    releaseJump ()
    {
        //  Core variable-height mechanic: releasing early cuts upward velocity
        if (this.isHolding && this.player.body.velocity.y < -180)
        {
            this.player.setVelocityY(this.player.body.velocity.y * 0.42);
        }
        this.isHolding = false;
    }

    update (time, delta)
    {
        const onFloor = this.player.body.blocked.down;

        if (!this.manual)
        {
            //  Auto-demo: starts immediately with a FULL HOLD leap, then alternates SHORT TAP & FULL HOLD
            this.demoTimer += delta;

            if (!this.demoStarted && onFloor && this.demoTimer >= 120)
            {
                this.demoStarted = true;
                this.demoTimer = 0;
                this.player.setVelocityX(this.demoPhase === 0 ? 75 : 145);
                this.player.anims.play('dude-right', true);
                this.startJump();
            }

            if (this.isHolding)
            {
                const targetHold = this.demoPhase === 0 ? 440 : 95;
                if (this.holdMs >= targetHold)
                {
                    this.releaseJump();
                }
            }

            if (this.demoStarted && onFloor && this.demoTimer > 1100)
            {
                this.demoPhase = 1 - this.demoPhase;
                this.player.x = this.demoPhase === 0 ? 480 : 210;
                this.player.setVelocityX(0);
                this.player.anims.play('dude-turn');
                this.demoStarted = false;
                this.demoTimer = 0;
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.player.setVelocityX(-230);
                this.player.anims.play('dude-left', true);
            }
            else if (this.cursors.right.isDown)
            {
                this.player.setVelocityX(230);
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.setVelocityX(0);
                this.player.anims.play('dude-turn');
            }

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up))
            {
                this.startJump();
            }

            const keyHeld = this.spaceKey.isDown || this.cursors.up.isDown || this.pointerHeld;
            if (this.isHolding && !keyHeld)
            {
                this.releaseJump();
            }
        }

        if (this.isHolding)
        {
            this.holdMs = Math.min(this.holdMs + delta, 450);
            if (this.player.body.velocity.y >= 0)
            {
                this.isHolding = false;
            }
        }

        //  Update hold meter UI
        const ratio = Phaser.Math.Clamp(this.holdMs / 440, 0, 1);
        this.holdBar.width = 185 * ratio;
        const isFull = ratio > 0.45;
        this.holdBar.setFillStyle(isFull ? 0xffd166 : 0x66e0ff);
        this.modeLabel.setText(isFull ? 'FULL HOLD' : 'SHORT TAP').setColor(isFull ? '#ffd166' : '#8ce8ff');

        //  Record live jump arc
        if (!onFloor)
        {
            const last = this.liveArc[this.liveArc.length - 1];
            if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 12)
            {
                this.liveArc.push({ x: this.player.x, y: this.player.y });
            }
        }

        //  Render reference short-hop arc + live jump arc
        this.trailGraphics.clear();
        for (const p of this.tapArc)
        {
            this.trailGraphics.fillStyle(0x66e0ff, 0.55);
            this.trailGraphics.fillCircle(p.x, p.y, 3.5);
        }
        for (let i = 0; i < this.liveArc.length; i++)
        {
            const p = this.liveArc[i];
            this.trailGraphics.fillStyle(isFull ? 0xffd166 : 0x66e0ff, 0.9);
            this.trailGraphics.fillCircle(p.x, p.y, 4.5);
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
