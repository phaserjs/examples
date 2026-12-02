class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky1.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');

        //  Two ledges separated by a chasm
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(160, 444, 'platform').setDisplaySize(320, 46).refreshBody();
        this.platforms.create(650, 444, 'platform').setDisplaySize(300, 46).refreshBody();

        //  Visualized invisible grace windows
        //  1) Coyote time zone just past the left ledge edge
        this.add.rectangle(355, 426, 70, 12, 0x22ee88, 0.55).setStrokeStyle(2, 0x66ffaa);
        this.add.text(355, 456, 'COYOTE ZONE\n(160ms late ok)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#66ffaa',
            align: 'center'
        }).setOrigin(0.5, 0);

        //  2) Input buffer zone just above the right landing ledge
        this.add.rectangle(575, 396, 130, 46, 0xffd166, 0.16).setStrokeStyle(2, 0xffd166, 0.7);
        this.add.text(575, 456, 'BUFFER ZONE\n(160ms early ok)', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#ffd166',
            align: 'center'
        }).setOrigin(0.5, 0);

        //  Sparks & arc trail
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'yellow', 'white' ],
            speed: { min: 50, max: 160 },
            scale: { start: 0.28, end: 0 },
            lifespan: 420,
            blendMode: 'ADD',
            emitting: false
        });
        this.trailGraphics = this.add.graphics();
        this.trail = [];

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

        //  Player starting at the ledge edge so Coyote Jump triggers immediately inside the green zone
        this.player = this.physics.add.sprite(318, 393, 'dude', 4).setScale(1.15);
        this.player.setCollideWorldBounds(true);
        this.player.body.setGravityY(1150);
        this.player.setVelocityX(255);
        this.player.anims.play('dude-right', true);
        this.physics.add.collider(this.player, this.platforms);

        //  Header & Grace Timer HUD
        this.add.text(400, 28, 'Coyote Time & Input Buffering', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0a1224',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(240, 82, 230, 34, 0x0b1628, 0.85).setStrokeStyle(2, 0x44ee88);
        this.add.text(136, 82, 'COYOTE:', { fontFamily: 'monospace', fontSize: '13px', color: '#66ffaa' }).setOrigin(0, 0.5);
        this.coyoteBar = this.add.rectangle(202, 82, 140, 12, 0x44ee88).setOrigin(0, 0.5);

        this.add.rectangle(560, 82, 230, 34, 0x0b1628, 0.85).setStrokeStyle(2, 0xffd166);
        this.add.text(456, 82, 'BUFFER:', { fontFamily: 'monospace', fontSize: '13px', color: '#ffd166' }).setOrigin(0, 0.5);
        this.bufferBar = this.add.rectangle(522, 82, 0, 12, 0xffd166).setOrigin(0, 0.5);

        this.callout = this.add.text(400, 240, '', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#66ffaa',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0);

        this.add.text(400, 566, 'LEFT / RIGHT to run off ledges  •  Press SPACE / Click slightly late (coyote) or early (buffer)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Timers & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.COYOTE_MAX = 160;
        this.BUFFER_MAX = 160;
        this.coyoteMs = this.COYOTE_MAX;
        this.bufferMs = 0;
        this.manual = false;
        this.demoStep = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.bufferMs = this.BUFFER_MAX;
        });
    }

    popCallout (msg, color, x, y)
    {
        this.tweens.killTweensOf(this.callout);
        this.callout.setPosition(x, y).setText(msg).setColor(color).setAlpha(1);
        this.tweens.add({
            targets: this.callout,
            y: y - 48,
            alpha: 0,
            duration: 1500,
            ease: 'Cubic.easeOut'
        });
    }

    executeJump (isCoyote, isBuffered)
    {
        this.player.setVelocityY(-545);
        this.coyoteMs = 0;
        this.bufferMs = 0;
        this.trail = [];
        this.sparks.explode(16, this.player.x, this.player.y + 20);

        if (isCoyote)
        {
            this.popCallout('COYOTE JUMP OK!', '#66ffaa', this.player.x + 25, this.player.y - 36);
        }
        else if (isBuffered)
        {
            this.popCallout('BUFFERED JUMP!', '#ffd166', this.player.x, this.player.y - 36);
        }
    }

    update (time, delta)
    {
        const onFloor = this.player.body.blocked.down;

        if (onFloor)
        {
            this.coyoteMs = this.COYOTE_MAX;
        }
        else
        {
            this.coyoteMs = Math.max(0, this.coyoteMs - delta);
        }

        if (this.bufferMs > 0)
        {
            this.bufferMs = Math.max(0, this.bufferMs - delta);
        }

        if (!this.manual)
        {
            //  Auto-demo: intentionally runs past edge into Coyote Zone, jumps late, then buffers next jump
            this.player.setVelocityX(255);
            this.player.anims.play('dude-right', true);

            if (this.demoStep === 0 && !onFloor && this.player.x >= 352)
            {
                //  Late jump while airborne in coyote grace window!
                this.bufferMs = this.BUFFER_MAX;
                this.demoStep = 1;
            }
            else if (this.demoStep === 1 && !onFloor && this.player.body.velocity.y > 420 && this.player.x > 520)
            {
                //  Early jump press buffered just before touchdown!
                this.bufferMs = this.BUFFER_MAX;
                this.demoStep = 2;
            }

            if (this.player.x > 740 || this.player.y > 540)
            {
                this.player.setPosition(200, 393).setVelocity(0, 0);
                this.trail = [];
                this.demoStep = 0;
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.player.setVelocityX(-250);
                this.player.anims.play('dude-left', true);
            }
            else if (this.cursors.right.isDown)
            {
                this.player.setVelocityX(250);
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.setVelocityX(0);
                this.player.anims.play('dude-turn');
            }

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up))
            {
                this.bufferMs = this.BUFFER_MAX;
            }

            if (this.player.y > 555)
            {
                this.player.setPosition(160, 385).setVelocity(0, 0);
                this.trail = [];
            }
        }

        //  Fire jump whenever BOTH buffer is active AND player is grounded or within coyote grace
        if (this.bufferMs > 0 && this.coyoteMs > 0)
        {
            const isCoyote = !onFloor;
            const isBuffered = onFloor && this.bufferMs < this.BUFFER_MAX - 16;
            this.executeJump(isCoyote, isBuffered);
        }

        //  Update live grace window meters
        this.coyoteBar.width = 140 * (this.coyoteMs / this.COYOTE_MAX);
        this.bufferBar.width = 140 * (this.bufferMs / this.BUFFER_MAX);

        //  Draw jump trail
        if (!onFloor)
        {
            const last = this.trail[this.trail.length - 1];
            if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 12)
            {
                this.trail.push({ x: this.player.x, y: this.player.y });
            }
        }
        this.trailGraphics.clear();
        for (const p of this.trail)
        {
            this.trailGraphics.fillStyle(0x66ffaa, 0.85);
            this.trailGraphics.fillCircle(p.x, p.y, 4);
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
