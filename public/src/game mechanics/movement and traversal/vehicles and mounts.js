class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('plane', 'assets/sprites/plane.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.mountains = this.add.tileSprite(400, 420, 800, 307, 'mountains').setAlpha(0.75);

        //  Runway ground
        this.groundY = 468;
        this.add.image(400, 496, 'platform').setDisplaySize(800, 56);

        //  High-altitude stars only reachable once mounted in the biplane!
        this.stars = [];
        for (const [ sx, sy ] of [ [ 520, 215 ], [ 640, 175 ], [ 360, 235 ] ])
        {
            const s = this.add.image(sx, sy, 'star').setScale(0.42);
            this.stars.push(s);
        }

        //  Speed lines graphics when zooming in vehicle
        this.fxGfx = this.add.graphics();
        this.speedLines = [];
        for (let i = 0; i < 12; i++)
        {
            this.speedLines.push({
                x: Phaser.Math.Between(0, 800),
                y: Phaser.Math.Between(120, 440),
                len: Phaser.Math.Between(35, 85)
            });
        }

        //  Engine exhaust particles
        this.exhaust = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            speed: { min: 70, max: 160 },
            angle: { min: 160, max: 200 },
            scale: { start: 0.35, end: 0 },
            lifespan: 340,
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

        //  Parked Biplane Vehicle & On-Foot Player
        this.vehicle = this.add.sprite(285, this.groundY - 28, 'plane').setScale(1.85).setDepth(6);
        this.player = this.add.sprite(195, this.groundY - 25, 'dude', 4).setScale(1.05).setDepth(5);

        this.promptText = this.add.text(285, this.groundY - 82, '[E] / CLICK TO BOARD', {
            fontFamily: 'monospace',
            fontSize: '13px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#1a0e1acc',
            padding: { x: 8, y: 3 }
        }).setOrigin(0.5).setDepth(10);

        //  Header & Mode Comparison HUD
        this.add.text(400, 28, 'Vehicles & Mounts', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#240b18',
            strokeThickness: 5
        }).setOrigin(0.5).setDepth(10);

        this.hudText = this.add.text(400, 72, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#1a0e1acc',
            padding: { x: 12, y: 4 }
        }).setOrigin(0.5).setDepth(10);

        this.add.text(400, 566, 'ARROW KEYS to move / fly  •  E or Click to Mount / Dismount Biplane (2.6x speed + flight!)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.eKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        this.mounted = false;
        this.manual = false;
        this.demoTimer = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });

        this.input.on('pointerdown', () =>
        {
            this.manual = true;
            this.toggleMount();
        });
    }

    toggleMount ()
    {
        if (this.mounted)
        {
            //  Dismount safely onto the runway
            this.mounted = false;
            this.player.setPosition(this.vehicle.x - 40, this.groundY - 25).setAngle(0);
            this.player.anims.play('dude-turn');
            this.vehicle.setPosition(this.vehicle.x, this.groundY - 28).setAngle(0);
            this.exhaust.explode(10, this.player.x, this.player.y);
        }
        else if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.vehicle.x, this.vehicle.y) < 120)
        {
            //  Hop into the vehicle cockpit!
            this.mounted = true;
            this.exhaust.explode(14, this.vehicle.x, this.vehicle.y);
        }
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let moveX = 0;
        let moveY = 0;

        if (!this.manual)
        {
            //  Auto-demo: hero runs right into the plane (~280ms), boards it, and blasts off across the sky!
            this.demoTimer += delta;

            if (!this.mounted)
            {
                moveX = 1;
                if (Math.abs(this.player.x - this.vehicle.x) < 36)
                {
                    this.toggleMount();
                    this.demoTimer = 0;
                }
            }
            else
            {
                moveX = 1;
                const targetY = 235 + Math.sin(time * 0.003) * 45;
                moveY = Phaser.Math.Clamp((targetY - this.vehicle.y) * 0.03, -1, 1);

                if (this.vehicle.x > 730)
                {
                    //  Loop back cleanly so demo continuously showcases walking -> boarding -> flying
                    this.mounted = false;
                    this.vehicle.setPosition(285, this.groundY - 28).setAngle(0).setFlipX(false);
                    this.player.setPosition(165, this.groundY - 25);
                    this.player.anims.play('dude-right', true);
                    this.stars.forEach((s) => s.setVisible(true));
                    this.demoTimer = 0;
                }
            }
        }
        else
        {
            if (this.cursors.left.isDown) moveX = -1;
            else if (this.cursors.right.isDown) moveX = 1;
            if (this.cursors.up.isDown) moveY = -1;
            else if (this.cursors.down.isDown) moveY = 1;

            if (Phaser.Input.Keyboard.JustDown(this.eKey))
            {
                this.toggleMount();
            }
        }

        const fx = this.fxGfx;
        fx.clear();

        if (this.mounted)
        {
            //  Mounted mode: 2.6x faster + full vertical flight + parallax zoom + speed lines!
            const speed = 410;
            this.vehicle.x = Phaser.Math.Clamp(this.vehicle.x + moveX * speed * dt, 70, 745);
            this.vehicle.y = Phaser.Math.Clamp(this.vehicle.y + moveY * 260 * dt, 130, this.groundY - 28);
            if (moveX !== 0)
            {
                this.vehicle.setFlipX(moveX < 0);
            }
            this.vehicle.setAngle(moveY * 14 * (this.vehicle.flipX ? -1 : 1));

            //  Seat player cleanly in the open cockpit
            this.player.setPosition(this.vehicle.x + (this.vehicle.flipX ? 8 : -8), this.vehicle.y - 16);
            this.player.anims.play(this.vehicle.flipX ? 'dude-left' : 'dude-right', true);

            this.mountains.tilePositionX += (moveX !== 0 ? moveX : 1) * 260 * dt;
            this.exhaust.emitParticleAt(this.vehicle.x + (this.vehicle.flipX ? 46 : -46), this.vehicle.y + 4, 2);

            //  Draw high-speed streaks
            fx.lineStyle(2, 0xffffff, 0.45);
            for (const l of this.speedLines)
            {
                l.x -= 640 * dt;
                if (l.x < -l.len)
                {
                    l.x = 820;
                    l.y = Phaser.Math.Between(120, 440);
                }
                fx.lineBetween(l.x, l.y, l.x + l.len, l.y);
            }

            //  Collect high-altitude stars
            for (const s of this.stars)
            {
                if (s.visible && Phaser.Math.Distance.Between(this.vehicle.x, this.vehicle.y, s.x, s.y) < 48)
                {
                    s.setVisible(false);
                    this.exhaust.explode(14, s.x, s.y);
                }
            }

            this.promptText.setVisible(false);
            this.hudText.setText('MODE: BIPLANE MOUNT  |  SPEED: 410 px/s  |  FLIGHT: ENABLED').setColor('#ffd166');
        }
        else
        {
            //  On-foot mode: slower ground movement
            this.player.x = Phaser.Math.Clamp(this.player.x + moveX * 155 * dt, 40, 760);
            this.player.y = this.groundY - 25;
            if (moveX < 0)
            {
                this.player.anims.play('dude-left', true);
                this.mountains.tilePositionX += moveX * 45 * dt;
            }
            else if (moveX > 0)
            {
                this.player.anims.play('dude-right', true);
                this.mountains.tilePositionX += moveX * 45 * dt;
            }
            else
            {
                this.player.anims.play('dude-turn');
            }

            const near = Math.abs(this.player.x - this.vehicle.x) < 120;
            this.promptText.setPosition(this.vehicle.x, this.vehicle.y - 54).setVisible(near);
            this.hudText.setText('MODE: ON FOOT  |  SPEED: 155 px/s  |  GROUND ONLY').setColor('#a8dadc');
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
