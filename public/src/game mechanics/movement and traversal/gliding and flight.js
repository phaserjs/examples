class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');
        this.add.tileSprite(400, 445, 800, 307, 'mountains').setAlpha(0.75);

        //  High launch cliff on left + distant landing plateau on right
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(65, 225, 'platform').setDisplaySize(130, 34).refreshBody();
        this.platforms.create(715, 470, 'platform').setDisplaySize(190, 40).refreshBody();

        //  Goal star on the distant landing plateau
        this.star = this.add.image(720, 412, 'star').setScale(0.45);
        this.tweens.add({
            targets: this.star,
            y: 400,
            duration: 650,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        //  Rising thermal updraft column in the center of the valley
        this.updraft = { x: 420, halfW: 52 };
        this.add.rectangle(this.updraft.x, 340, this.updraft.halfW * 2, 360, 0x80ffdb, 0.14)
            .setStrokeStyle(1.5, 0x80ffdb, 0.45);
        this.add.text(this.updraft.x, 515, 'THERMAL UPDRAFT', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#a7f3d0',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Rising wind particles inside the thermal column
        this.add.particles(this.updraft.x, 500, 'flares', {
            frame: [ 'white', 'blue' ],
            x: { min: -44, max: 44 },
            speedY: { min: -170, max: -110 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.75, end: 0 },
            lifespan: 2100,
            frequency: 90,
            blendMode: 'ADD'
        });

        //  Glider canopy & wind trail graphics
        this.gfx = this.add.graphics().setDepth(8);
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

        //  Player starting just off the high launch cliff, already gliding across the valley
        this.player = this.physics.add.sprite(195, 215, 'dude', 4).setScale(1.15).setDepth(7);
        this.player.setGravityY(560);
        this.player.setVelocity(180, 40);
        this.player.play('dude-right', true);
        this.player.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, this.platforms);
        this.facing = 1;

        //  Header & HUD
        this.add.text(400, 28, 'Gliding & Flight', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0b1628',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 68, 'GLIDER OPEN  |  SLOW FALL (VY: 54)', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#8ce8ff',
            backgroundColor: '#0b1628cc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 566, 'Hold SPACE / UP / Click to open Glider (slow fall + ride updrafts)  •  LEFT / RIGHT to steer', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.manual = false;
        this.pointerDown = false;
        this.isGliding = true;

        const onJump = () =>
        {
            this.manual = true;
            if (this.player.body.onFloor())
            {
                this.player.setVelocityY(-400);
            }
        };
        this.spaceKey.on('down', onJump);
        this.cursors.up.on('down', onJump);

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.pointerDown = true;
        });

        this.input.on('pointerup', () =>
        {
            this.pointerDown = false;
        });
    }

    drawGliderCanopy (x, y)
    {
        const g = this.gfx;
        //  Tether struts from character hands to canopy
        g.lineStyle(2, 0xe2e8f0, 0.9);
        g.lineBetween(x - 10, y - 14, x - 34, y - 40);
        g.lineBetween(x + 10, y - 14, x + 34, y - 40);

        //  Arched triangular blue & gold paraglider canopy
        g.fillStyle(0x2563eb, 0.95);
        g.fillTriangle(x - 46, y - 36, x + 46, y - 36, x, y - 62);
        g.fillStyle(0x38bdf8, 0.95);
        g.fillTriangle(x - 24, y - 38, x + 24, y - 38, x, y - 60);
        g.lineStyle(2.5, 0xffd166, 1);
        g.strokeTriangle(x - 46, y - 36, x + 46, y - 36, x, y - 62);
    }

    update ()
    {
        const onFloor = this.player.body.onFloor();

        if (!this.manual)
        {
            //  Auto-demo: glides smoothly from left cliff across the updraft to the right plateau
            if (onFloor && this.player.x > 600)
            {
                this.player.setPosition(90, 178).setVelocity(185, -140);
                this.trail = [];
            }
            else if (onFloor && this.player.x < 160)
            {
                this.player.setVelocity(185, -180);
            }
            else
            {
                this.player.setVelocityX(185);
            }
            this.facing = 1;
            this.player.play('dude-right', true);
            this.isGliding = !onFloor && this.player.body.velocity.y > -20;
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.player.setVelocityX(-200);
                this.facing = -1;
                this.player.play('dude-left', true);
            }
            else if (this.cursors.right.isDown)
            {
                this.player.setVelocityX(200);
                this.facing = 1;
                this.player.play('dude-right', true);
            }
            else
            {
                this.player.setVelocityX(this.isGliding ? this.facing * 120 : 0);
                if (this.isGliding)
                {
                    this.player.play(this.facing < 0 ? 'dude-left' : 'dude-right', true);
                }
                else
                {
                    this.player.play('dude-turn');
                }
            }

            const holdGlide = this.spaceKey.isDown || this.cursors.up.isDown || this.pointerDown;
            this.isGliding = !onFloor && holdGlide && this.player.body.velocity.y > -30;
        }

        const inUpdraft = Math.abs(this.player.x - this.updraft.x) < this.updraft.halfW;

        if (this.isGliding)
        {
            if (inUpdraft)
            {
                //  Thermal updraft lifts an open glider gently upward!
                this.player.setVelocityY(Phaser.Math.Linear(this.player.body.velocity.y, -95, 0.14));
                this.statusText.setText('RIDING THERMAL UPDRAFT!  |  GAINING ALTITUDE').setColor('#66ffaa');
            }
            else if (this.player.body.velocity.y > 60)
            {
                //  Core glide mechanic: cap fall velocity for long horizontal reach
                this.player.setVelocityY(60);
                this.statusText.setText('GLIDER OPEN  |  CAPPED FALL SPEED (60 px/s)').setColor('#8ce8ff');
            }
            this.player.setAngle(this.player.body.velocity.x * 0.04);
        }
        else
        {
            this.player.setAngle(0);
            this.statusText.setText(onFloor ? 'GROUNDED  |  LEAP OFF CLIFF TO GLIDE' : 'FREE FALLING (FULL GRAVITY)').setColor('#ffd166');
        }

        //  Respawn cleanly on cliff if player falls to bottom
        if (this.player.y > 545)
        {
            this.player.setPosition(80, 175).setVelocity(180, -60);
            this.trail = [];
        }

        //  Record glide slope trail
        const last = this.trail[this.trail.length - 1];
        if (!last || Phaser.Math.Distance.Between(last.x, last.y, this.player.x, this.player.y) > 12)
        {
            this.trail.push({ x: this.player.x, y: this.player.y, gliding: this.isGliding });
            if (this.trail.length > 42)
            {
                this.trail.shift();
            }
        }

        this.gfx.clear();
        for (let i = 1; i < this.trail.length; i++)
        {
            const a = this.trail[i - 1];
            const b = this.trail[i];
            if (Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y) < 70)
            {
                this.gfx.lineStyle(3, b.gliding ? 0x66e0ff : 0xff9f1c, (i / this.trail.length) * 0.75);
                this.gfx.lineBetween(a.x, a.y, b.x, b.y);
            }
        }

        if (this.isGliding)
        {
            this.drawGliderCanopy(this.player.x, this.player.y);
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
