class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.image('ice', 'assets/sprites/block-ice.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Track 1: Rough high-friction ground
        this.roughGround = this.physics.add.staticImage(400, 266, 'platform')
            .setDisplaySize(720, 34)
            .setTint(0xc28b5a)
            .refreshBody();

        //  Subtle rough gravel texture strip along top track
        const roughGfx = this.add.graphics();
        roughGfx.fillStyle(0x78350f, 0.75);
        for (let x = 52; x < 748; x += 18)
        {
            roughGfx.fillRect(x, 250, 8, 4);
            roughGfx.fillRect(x + 6, 262, 6, 4);
        }

        //  Track 2: Slick low-friction ice sheet built from ice blocks
        this.iceGround = this.physics.add.staticImage(400, 448, 'platform')
            .setDisplaySize(720, 34)
            .setAlpha(0.01)
            .refreshBody();

        for (let x = 64; x <= 736; x += 48)
        {
            this.add.image(x, 448, 'ice').setDisplaySize(48, 36);
        }

        //  Start marker line
        const markGfx = this.add.graphics();
        markGfx.lineStyle(2, 0xffffff, 0.35);
        markGfx.lineBetween(110, 155, 110, 486);
        this.add.text(110, 294, 'START', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#e2e8f0',
            stroke: '#0f172a',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.trailGfx = this.add.graphics();

        //  Ice frost sparks
        this.frostEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 15, max: 60 },
            angle: { min: 160, max: 220 },
            scale: { start: 0.22, end: 0 },
            lifespan: 350,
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

        //  Two identical runners with different surface drag
        this.roughDude = this.physics.add.sprite(110, 215, 'dude', 4).setScale(1.2);
        this.roughDude.setCollideWorldBounds(true).setBounceX(0.2);
        this.roughDude.setDragX(920).setMaxVelocity(520, 600);
        this.roughDude.body.setGravityY(900);

        this.iceDude = this.physics.add.sprite(110, 396, 'dude', 4).setScale(1.2).setTint(0xbbeeff);
        this.iceDude.setCollideWorldBounds(true).setBounceX(0.35);
        this.iceDude.setDragX(55).setMaxVelocity(520, 600);
        this.iceDude.body.setGravityY(900);

        this.physics.add.collider(this.roughDude, this.roughGround);
        this.physics.add.collider(this.iceDude, this.iceGround);

        //  Lane labels & live readouts
        this.add.text(400, 28, 'Friction & Ice', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#0d1b2a',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.add.rectangle(400, 82, 560, 38, 0x0f172a, 0.78).setStrokeStyle(2, 0x38bdf8, 0.7);
        this.statusText = this.add.text(400, 82, 'Same impulse applied to both surfaces — watch the slide distance!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#e0f2fe'
        }).setOrigin(0.5);

        this.add.text(68, 124, 'ROUGH SURFACE  (dragX: 920)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fde68a',
            stroke: '#1e1b18',
            strokeThickness: 4
        });

        this.roughInfo = this.add.text(732, 124, 'vx: 0', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#fde68a',
            stroke: '#1e1b18',
            strokeThickness: 3
        }).setOrigin(1, 0);

        this.roughBadge = this.add.text(230, 174, 'STOPPED!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fbbf24',
            stroke: '#1c1917',
            strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0);

        this.add.text(68, 316, 'ICE SHEET  (dragX: 55)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            stroke: '#082f49',
            strokeThickness: 4
        });

        this.iceInfo = this.add.text(732, 316, 'vx: 0', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#7dd3fc',
            stroke: '#082f49',
            strokeThickness: 3
        }).setOrigin(1, 0);

        this.iceBadge = this.add.text(450, 356, 'STILL SLIDING...', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#7dd3fc',
            stroke: '#082f49',
            strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0);

        //  Push Both button
        const btn = this.add.rectangle(400, 514, 164, 34, 0x0284c7, 0.92)
            .setStrokeStyle(2, 0xffffff, 0.75)
            .setInteractive({ useHandCursor: true });

        this.add.text(400, 514, 'Push Both (SPACE)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        btn.on('pointerdown', () =>
        {
            this.manual = true;
            this.launchBoth();
        });

        this.add.text(400, 566, 'Hold LEFT / RIGHT to steer both at once  •  SPACE or click button for side-by-side slide test', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#082f49',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('A,D');
        this.manual = false;
        this.autoTimer = 0;
        this.sparkTimer = 0;

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.manual = true;
            this.launchBoth();
        });

        this.launchBoth();
    }

    launchBoth ()
    {
        this.roughDude.setPosition(110, 215).setVelocity(470, 0);
        this.iceDude.setPosition(110, 396).setVelocity(470, 0);
        this.roughDude.anims.play('dude-right', true);
        this.iceDude.anims.play('dude-right', true);
        this.roughStart = 110;
        this.iceStart = 110;
        this.autoTimer = 0;
    }

    updateDudeAnim (sprite, vx)
    {
        if (vx < -10)
        {
            sprite.anims.play('dude-left', true);
        }
        else if (vx > 10)
        {
            sprite.anims.play('dude-right', true);
        }
        else
        {
            sprite.anims.play('dude-turn');
        }
    }

    update (time, delta)
    {
        const leftDown = this.cursors.left.isDown || this.wasd.A.isDown;
        const rightDown = this.cursors.right.isDown || this.wasd.D.isDown;

        //  Check manual steering
        if (leftDown || rightDown)
        {
            this.manual = true;
            const accel = rightDown ? 680 : -680;
            this.roughDude.setAccelerationX(accel);
            this.iceDude.setAccelerationX(accel * 0.45);
            this.statusText.setText('Notice how quickly ROUGH reverses while ICE keeps drifting!');
        }
        else
        {
            this.roughDude.setAccelerationX(0);
            this.iceDude.setAccelerationX(0);
        }

        if (!this.manual)
        {
            this.autoTimer += delta;
            if (this.autoTimer >= 3600)
            {
                this.launchBoth();
            }
        }

        const rvx = Math.round(this.roughDude.body.velocity.x);
        const ivx = Math.round(this.iceDude.body.velocity.x);

        this.updateDudeAnim(this.roughDude, rvx);
        this.updateDudeAnim(this.iceDude, ivx);

        this.roughInfo.setText(`vx: ${rvx} px/s`);
        this.iceInfo.setText(`vx: ${ivx} px/s`);

        //  Dynamic badges positioned cleanly below lane headers
        const roughStopped = Math.abs(rvx) < 8 && this.roughDude.x > 130;
        this.roughBadge.setPosition(this.roughDude.x, 174).setAlpha(roughStopped ? 1 : 0);

        const iceSliding = Math.abs(ivx) > 45;
        this.iceBadge.setPosition(Phaser.Math.Clamp(this.iceDude.x, 180, 620), 356).setAlpha(iceSliding ? 1 : 0);

        //  Ice sparkles while sliding
        this.sparkTimer += delta;
        if (iceSliding && this.sparkTimer > 70)
        {
            this.sparkTimer = 0;
            this.frostEmitter.emitParticleAt(this.iceDude.x - Math.sign(ivx) * 14, 424, 2);
        }

        //  Draw skid / slide distance bars along both tracks
        this.trailGfx.clear();

        this.trailGfx.fillStyle(0xfbbf24, 0.55);
        this.trailGfx.fillRect(Math.min(this.roughStart, this.roughDude.x), 245, Math.abs(this.roughDude.x - this.roughStart), 5);

        this.trailGfx.fillStyle(0x38bdf8, 0.75);
        this.trailGfx.fillRect(Math.min(this.iceStart, this.iceDude.x), 426, Math.abs(this.iceDude.x - this.iceStart), 6);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e223d',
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
