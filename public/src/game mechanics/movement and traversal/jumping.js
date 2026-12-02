class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');
        this.add.tileSprite(400, 445, 800, 307, 'mountains').setAlpha(0.7);

        //  Chasm shadow in the gap
        this.add.rectangle(400, 520, 180, 160, 0x0b1020, 0.7);

        //  Two ledges separated by a jumpable gap
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(155, 480, 'platform').setDisplaySize(310, 44).refreshBody();
        this.platforms.create(645, 480, 'platform').setDisplaySize(310, 44).refreshBody();

        //  Collectible star floating at the apex of the jump arc
        this.star = this.physics.add.staticImage(400, 305, 'star').setScale(0.45);
        this.star.refreshBody();
        this.tweens.add({
            targets: this.star,
            y: 295,
            duration: 700,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Landing & jump dust emitter
        this.dust = this.add.particles(0, 0, 'flares', {
            frame: [ 'white', 'yellow' ],
            speed: { min: 40, max: 130 },
            angle: { min: 200, max: 340 },
            scale: { start: 0.25, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        });

        //  Arc trajectory trail
        this.trailGraphics = this.add.graphics();
        this.trailPoints = [];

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

        //  Player sprite with Arcade Physics — launch cleanly off the left ledge right away
        this.player = this.physics.add.sprite(292, 430, 'dude', 4).setScale(1.15);
        this.player.setCollideWorldBounds(true);
        this.player.body.setGravityY(1150);
        this.player.setVelocity(255, -585);
        this.player.anims.play('dude-right', true);
        this.physics.add.collider(this.player, this.platforms);

        this.starsCollected = 0;
        this.physics.add.overlap(this.player, this.star, () =>
        {
            if (this.star.active)
            {
                this.starsCollected++;
                this.dust.explode(14, this.star.x, this.star.y);
                this.star.disableBody(true, true);
                this.time.delayedCall(1200, () =>
                {
                    this.star.enableBody(true, 400, 305, true, true);
                });
            }
        });

        //  Header & HUD
        this.add.text(400, 28, 'Jumping', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0d1b2a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 66, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#fff3b0',
            backgroundColor: '#0d1b2acc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 566, 'LEFT / RIGHT to move  •  SPACE / UP / Click to jump across the gap', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.manual = false;
        this.demoDir = 1;
        this.wasOnFloor = true;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.tryJump();
        });
    }

    tryJump ()
    {
        if (this.player.body.blocked.down)
        {
            this.player.setVelocityY(-585);
            this.dust.explode(10, this.player.x, this.player.y + 22);
            this.trailPoints = [];
        }
    }

    update ()
    {
        const onFloor = this.player.body.blocked.down;

        if (onFloor && !this.wasOnFloor)
        {
            this.dust.explode(8, this.player.x, this.player.y + 22);
        }
        this.wasOnFloor = onFloor;

        if (!this.manual)
        {
            //  Auto-demo: run back and forth, leaping cleanly over the gap
            this.player.setVelocityX(255 * this.demoDir);
            this.player.anims.play(this.demoDir < 0 ? 'dude-left' : 'dude-right', true);

            if (onFloor && this.demoDir === 1 && this.player.x >= 285 && this.player.x < 322)
            {
                this.tryJump();
            }
            else if (onFloor && this.demoDir === -1 && this.player.x <= 515 && this.player.x > 478)
            {
                this.tryJump();
            }

            if (this.player.x > 690)
            {
                this.demoDir = -1;
            }
            else if (this.player.x < 110)
            {
                this.demoDir = 1;
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.player.setVelocityX(-240);
                this.player.anims.play('dude-left', true);
            }
            else if (this.cursors.right.isDown)
            {
                this.player.setVelocityX(240);
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.setVelocityX(0);
                this.player.anims.play('dude-turn');
            }

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up))
            {
                this.tryJump();
            }
        }

        //  Respawn safely if player falls into the gap
        if (this.player.y > 555)
        {
            this.player.setPosition(160, 410).setVelocity(0, 0);
            this.trailPoints = [];
        }

        //  Record and draw parabolic jump arc
        if (!onFloor)
        {
            const last = this.trailPoints[this.trailPoints.length - 1];
            if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 14)
            {
                this.trailPoints.push({ x: this.player.x, y: this.player.y });
                if (this.trailPoints.length > 26)
                {
                    this.trailPoints.shift();
                }
            }
        }

        this.trailGraphics.clear();
        for (let i = 0; i < this.trailPoints.length; i++)
        {
            const p = this.trailPoints[i];
            const alpha = (i + 1) / this.trailPoints.length * 0.85;
            this.trailGraphics.fillStyle(0xffe066, alpha);
            this.trailGraphics.fillCircle(p.x, p.y, 4);
        }

        const state = onFloor ? 'GROUNDED' : (this.player.body.velocity.y < 0 ? 'RISING ARC' : 'FALLING ARC');
        this.statusText.setText(`${state}  |  VY: ${Math.round(this.player.body.velocity.y)}  |  STARS: ${this.starsCollected}`);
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
