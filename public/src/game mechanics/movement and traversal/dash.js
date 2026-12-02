class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('spikedball', 'assets/sprites/spikedball.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Elevated runway platform
        this.platforms = this.physics.add.staticGroup();
        this.platforms.create(400, 456, 'platform').setDisplaySize(760, 42).refreshBody();

        //  Spinning hazard in center that player dashes safely through (i-frames)
        this.hazard = this.add.image(400, 396, 'spikedball').setScale(0.72);
        this.add.text(400, 336, 'HAZARD — DASH THROUGH (INVULNERABLE)', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#ff8a8a'
        }).setOrigin(0.5);

        //  Animations for knight
        this.anims.create({
            key: 'run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });
        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });

        //  Dash burst sparks
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 70, max: 220 },
            scale: { start: 0.3, end: 0 },
            lifespan: 360,
            blendMode: 'ADD',
            emitting: false
        });

        //  Player
        this.player = this.physics.add.sprite(225, 434, 'knight').setScale(1.85).setOrigin(0.5, 1).setDepth(5);
        this.player.body.setSize(30, 46).setOffset(24, 16);
        this.player.body.setGravityY(1000);
        this.player.setCollideWorldBounds(true);
        this.player.play('run');
        this.physics.add.collider(this.player, this.platforms);

        //  Header & Dash Cooldown Bar
        this.add.text(400, 28, 'Dash', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 82, 330, 42, 0x0b1628, 0.85).setStrokeStyle(2, 0x44eeff);
        this.dashLabel = this.add.text(252, 82, 'DASH READY', {
            fontFamily: 'monospace',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#44eeff'
        }).setOrigin(0, 0.5);

        this.add.rectangle(386, 82, 160, 14, 0x1a2842).setOrigin(0, 0.5);
        this.cooldownBar = this.add.rectangle(386, 82, 160, 14, 0x44eeff).setOrigin(0, 0.5);

        this.add.text(400, 566, 'LEFT / RIGHT to move  •  SHIFT / SPACE / Click to Dash (burst speed + afterimages + i-frames)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.facing = 1;
        this.dashTime = 0;
        this.dashCooldown = 0;
        this.ghostTimer = 0;
        this.manual = false;
        this.demoTimer = 0;
        this.demoDir = 1;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', (p) =>
        {
            this.manual = true;
            this.facing = p.x >= this.player.x ? 1 : -1;
            this.player.setFlipX(this.facing < 0);
            this.triggerDash();
        });
    }

    triggerDash ()
    {
        if (this.dashCooldown > 0 || this.dashTime > 0)
        {
            return;
        }

        this.dashTime = 260;
        this.dashCooldown = 900;
        this.ghostTimer = 0;

        //  High-speed burst with cyan invulnerability flash
        this.player.setVelocityX(960 * this.facing);
        this.player.setTint(0x66f0ff).setTintMode(Phaser.TintModes.FILL);
        this.sparks.explode(14, this.player.x, this.player.y - 45);
    }

    spawnAfterimage ()
    {
        const ghost = this.add.image(this.player.x, this.player.y, 'knight', this.player.frame.name)
            .setScale(this.player.scaleX, this.player.scaleY)
            .setOrigin(0.5, 1)
            .setFlipX(this.player.flipX)
            .setTint(0x44eeff)
            .setTintMode(Phaser.TintModes.FILL)
            .setAlpha(0.72)
            .setDepth(4);

        this.tweens.add({
            targets: ghost,
            alpha: 0,
            duration: 850,
            onComplete: () =>
            {
                ghost.destroy();
            }
        });
    }

    update (time, delta)
    {
        this.hazard.angle += delta * 0.16;

        if (this.dashCooldown > 0)
        {
            this.dashCooldown = Math.max(0, this.dashCooldown - delta);
        }

        if (this.dashTime > 0)
        {
            this.dashTime -= delta;
            this.ghostTimer += delta;
            if (this.ghostTimer >= 28)
            {
                this.ghostTimer = 0;
                this.spawnAfterimage();
            }

            if (this.dashTime <= 0)
            {
                this.player.clearTint();
                this.player.setVelocityX(180 * this.facing);
            }
        }
        else if (!this.manual)
        {
            //  Auto-demo: dash straight through the hazard right around t=460..720ms
            this.demoTimer += delta;
            this.facing = this.demoDir;
            this.player.setFlipX(this.facing < 0);
            this.player.setVelocityX(190 * this.demoDir);
            this.player.play('run', true);

            if (this.demoDir === 1 && this.player.x >= 285 && this.player.x < 330 && this.dashCooldown === 0)
            {
                this.triggerDash();
            }
            else if (this.demoDir === -1 && this.player.x <= 515 && this.player.x > 470 && this.dashCooldown === 0)
            {
                this.triggerDash();
            }

            if (this.player.x > 680)
            {
                this.demoDir = -1;
            }
            else if (this.player.x < 120)
            {
                this.demoDir = 1;
            }
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.facing = -1;
                this.player.setFlipX(true);
                this.player.setVelocityX(-220);
                this.player.play('run', true);
            }
            else if (this.cursors.right.isDown)
            {
                this.facing = 1;
                this.player.setFlipX(false);
                this.player.setVelocityX(220);
                this.player.play('run', true);
            }
            else
            {
                this.player.setVelocityX(0);
                this.player.play('idle', true);
            }

            if (Phaser.Input.Keyboard.JustDown(this.shiftKey) || Phaser.Input.Keyboard.JustDown(this.spaceKey))
            {
                this.triggerDash();
            }
        }

        //  Hazard knockback ONLY when not dashing (proves dash invulnerability)
        if (this.dashTime <= 0 && Math.abs(this.player.x - this.hazard.x) < 42 && this.player.y > 380)
        {
            const push = this.player.x < this.hazard.x ? -280 : 280;
            this.player.setVelocity(push, -220);
            this.player.setTint(0xff5555).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(200, () =>
            {
                if (this.dashTime <= 0)
                {
                    this.player.clearTint();
                }
            });
        }

        //  Update cooldown bar HUD
        const readyRatio = 1 - this.dashCooldown / 900;
        this.cooldownBar.width = 160 * readyRatio;
        if (this.dashTime > 0)
        {
            this.dashLabel.setText('DASHING!').setColor('#ffffff');
            this.cooldownBar.setFillStyle(0xffffff);
        }
        else if (this.dashCooldown > 0)
        {
            this.dashLabel.setText('RECHARGING').setColor('#94a3b8');
            this.cooldownBar.setFillStyle(0x64748b);
        }
        else
        {
            this.dashLabel.setText('DASH READY').setColor('#44eeff');
            this.cooldownBar.setFillStyle(0x44eeff);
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
