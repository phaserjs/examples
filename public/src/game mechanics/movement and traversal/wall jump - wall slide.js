class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Vertical stone shaft walls + floor
        this.walls = this.physics.add.staticGroup();
        for (let y = 100; y <= 520; y += 60)
        {
            this.walls.create(210, y, 'crate').setDisplaySize(54, 60).refreshBody();
            this.walls.create(590, y, 'crate').setDisplaySize(54, 60).refreshBody();
        }
        this.walls.create(400, 540, 'platform').setDisplaySize(440, 36).refreshBody();

        //  Goal star at the top of the shaft
        this.star = this.add.image(400, 128, 'star').setScale(0.45);
        this.tweens.add({
            targets: this.star,
            angle: 360,
            duration: 4000,
            repeat: -1
        });

        //  Wall-slide friction sparks & kick-off burst
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            speed: { min: 40, max: 160 },
            scale: { start: 0.22, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        });

        this.trailGraphics = this.add.graphics();
        //  Pre-seed initial zig-zag wall bounce points so the shaft climb path is immediately clear
        this.trail = [
            { x: 256, y: 495 }, { x: 350, y: 455 }, { x: 450, y: 432 }, { x: 544, y: 425 },
            { x: 455, y: 385 }, { x: 350, y: 355 }, { x: 256, y: 342 }
        ];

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

        //  Player starting mid-shaft launching off the left wall
        this.player = this.physics.add.sprite(262, 342, 'dude', 4).setScale(1.1);
        this.player.setCollideWorldBounds(true);
        this.player.body.setGravityY(1050);
        this.physics.add.collider(this.player, this.walls);

        //  Header & State Pill
        this.add.text(400, 28, 'Wall Jump / Wall Slide', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.stateText = this.add.text(400, 68, 'WALL KICK!', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#111626cc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 574, 'LEFT / RIGHT to press walls & slow-slide  •  SPACE / UP / Click to Wall Jump up the shaft', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.manual = false;
        this.wallLockMs = 0;
        this.demoDir = 1;
        this.demoTimer = 0;
        this.sparkTimer = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.tryJump();
        });

        //  Launch initial wall kick right away so zig-zag climbing is active immediately
        this.player.setVelocity(390, -500);
        this.player.anims.play('dude-right', true);
        this.sparks.explode(14, 244, 342);
    }

    tryJump ()
    {
        const b = this.player.body;
        const nearLeft = b.blocked.left || b.left <= 243;
        const nearRight = b.blocked.right || b.right >= 557;

        if (b.blocked.down)
        {
            this.player.setVelocityY(-520);
        }
        else if (nearLeft)
        {
            //  Kick diagonally off left wall
            this.player.setVelocity(390, -510);
            this.player.anims.play('dude-right', true);
            this.wallLockMs = 160;
            this.sparks.explode(14, b.left, this.player.y);
            this.stateText.setText('WALL KICK →').setColor('#ffd166');
        }
        else if (nearRight)
        {
            //  Kick diagonally off right wall
            this.player.setVelocity(-390, -510);
            this.player.anims.play('dude-left', true);
            this.wallLockMs = 160;
            this.sparks.explode(14, b.right, this.player.y);
            this.stateText.setText('← WALL KICK').setColor('#ffd166');
        }
    }

    update (time, delta)
    {
        const b = this.player.body;
        const onWall = !b.blocked.down && (b.blocked.left || b.blocked.right);

        if (this.wallLockMs > 0)
        {
            this.wallLockMs -= delta;
        }

        if (!this.manual)
        {
            //  Auto-demo: zig-zag wall jumps up the shaft, then wall-slides smoothly down
            this.demoTimer += delta;

            if (onWall && b.velocity.y > -40)
            {
                if (this.player.y < 185)
                {
                    //  Reset cleanly after reaching the top
                    this.player.setPosition(256, 465).setVelocity(390, -510);
                    this.player.anims.play('dude-right', true);
                    this.trail = [];
                    this.demoDir = 1;
                }
                else
                {
                    this.demoDir = b.blocked.left ? 1 : -1;
                    this.tryJump();
                }
            }
            else if (b.blocked.down)
            {
                this.player.setVelocity(390 * this.demoDir, -510);
                this.player.anims.play(this.demoDir < 0 ? 'dude-left' : 'dude-right', true);
            }
            else
            {
                //  Keep gentle horizontal press so rising wall contacts still slide cleanly
                this.player.setVelocityX(390 * this.demoDir);
                this.player.anims.play(this.demoDir < 0 ? 'dude-left' : 'dude-right', true);
            }
        }
        else
        {
            if (this.wallLockMs <= 0)
            {
                if (this.cursors.left.isDown)
                {
                    this.player.setVelocityX(-260);
                    this.player.anims.play('dude-left', true);
                }
                else if (this.cursors.right.isDown)
                {
                    this.player.setVelocityX(260);
                    this.player.anims.play('dude-right', true);
                }
                else
                {
                    this.player.setVelocityX(0);
                    this.player.anims.play('dude-turn');
                }
            }

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey) || Phaser.Input.Keyboard.JustDown(this.cursors.up))
            {
                this.tryJump();
            }
        }

        //  Wall-slide slowdown + friction sparks when falling against a wall
        if (onWall && b.velocity.y > 90)
        {
            this.player.setVelocityY(90);
            this.stateText.setText('WALL SLIDE (SLOW FALL)').setColor('#66e0ff');

            this.sparkTimer += delta;
            if (this.sparkTimer > 65)
            {
                this.sparkTimer = 0;
                const sx = b.blocked.left ? b.left : b.right;
                this.sparks.emitParticleAt(sx, this.player.y, 2);
            }
        }
        else if (b.blocked.down)
        {
            this.stateText.setText('GROUNDED').setColor('#a8dadc');
        }

        //  Draw zig-zag climb trajectory
        const last = this.trail[this.trail.length - 1];
        if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 12)
        {
            this.trail.push({ x: this.player.x, y: this.player.y });
            if (this.trail.length > 42)
            {
                this.trail.shift();
            }
        }

        this.trailGraphics.clear();
        for (let i = 1; i < this.trail.length; i++)
        {
            const a = this.trail[i - 1];
            const p = this.trail[i];
            if (Phaser.Math.Distance.Between(a.x, a.y, p.x, p.y) < 140)
            {
                const alpha = (i / this.trail.length) * 0.85;
                this.trailGraphics.lineStyle(3, 0x4cc9f0, alpha);
                this.trailGraphics.lineBetween(a.x, a.y, p.x, p.y);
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
