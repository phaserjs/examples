class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/xenon2_ship.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('alien', 'assets/sprites/space-baddie.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.bg = this.add.tileSprite(400, 300, 800, 600, 'bg');

        //  Horizontal track showing the ship can only slide left/right
        const track = this.add.graphics();
        track.lineStyle(2, 0x38bdf8, 0.35);
        track.lineBetween(60, 488, 740, 488);

        this.aimGuide = this.add.graphics();

        this.ship = this.physics.add.sprite(400, 482, 'ship').setCollideWorldBounds(true);
        this.ship.body.setAllowGravity(false);

        this.bullets = this.physics.add.group();
        this.enemies = this.physics.add.group();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            speed: { min: 60, max: 190 },
            scale: { start: 0.35, end: 0 },
            lifespan: 380,
            blendMode: 'ADD',
            emitting: false
        });

        this.formationDir = 1;
        this.score = 0;
        this.lastFired = 0;
        this.manualControl = false;

        this.spawnFormation();

        //  Pre-fire two vertical shots so the fixed-upward stream is immediately visible
        this.spawnBullet(345, 360);
        this.spawnBullet(410, 235);

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(12, enemy.x, enemy.y);
            bullet.destroy();
            enemy.destroy();
            this.score += 100;
            this.scoreText.setText(`SCORE: ${this.score}`);

            if (this.enemies.countActive(true) === 0)
            {
                this.time.delayedCall(500, () => this.spawnFormation());
            }
        });

        //  HUD
        this.add.text(400, 26, 'Fixed-Direction Fire', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(24, 24, 'UP ONLY', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#38bdf8', backgroundColor: '#0f172a', padding: { x: 8, y: 4 }
        });

        this.scoreText = this.add.text(776, 24, 'SCORE: 0', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15', stroke: '#000000', strokeThickness: 3
        }).setOrigin(1, 0);

        this.add.text(400, 568, 'Left / Right to position, Space or Click to fire — shots travel straight up only', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        this.input.on('pointerdown', () =>
        {
            this.manualControl = true;
            this.tryFire(this.time.now);
        });

        this.input.on('pointermove', (pointer) =>
        {
            if (pointer.isDown)
            {
                this.manualControl = true;
                this.ship.x = Phaser.Math.Clamp(pointer.x, 60, 740);
            }
        });
    }

    spawnFormation ()
    {
        for (let row = 0; row < 2; row++)
        {
            for (let col = 0; col < 7; col++)
            {
                const key = row === 0 ? 'ufo' : 'alien';
                const enemy = this.enemies.create(160 + col * 80, 105 + row * 62, key);
                enemy.setScale(row === 0 ? 1.8 : 2.3);
            }
        }
    }

    spawnBullet (x, y)
    {
        const bullet = this.bullets.create(x, y, 'bullet');
        bullet.setScale(2.3).setTint(0x38bdf8);
        bullet.setVelocity(0, -520);
    }

    tryFire (time)
    {
        if (time - this.lastFired < 200)
        {
            return;
        }

        this.lastFired = time;
        this.spawnBullet(this.ship.x, this.ship.y - 28);
    }

    update (time, delta)
    {
        this.bg.tilePositionY -= 1.2;

        //  Switch to player control on any directional or fire key
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.keyA.isDown || this.keyD.isDown || this.spaceKey.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vx = 0;
            if (this.cursors.left.isDown || this.keyA.isDown) vx = -340;
            else if (this.cursors.right.isDown || this.keyD.isDown) vx = 340;
            this.ship.setVelocityX(vx);

            if (this.spaceKey.isDown || this.input.activePointer.isDown)
            {
                this.tryFire(time);
            }
        }
        else
        {
            //  Auto-demo glides along the bottom track and fires straight up
            this.ship.x = 400 + Math.sin(time * 0.0018) * 250;
            this.ship.setVelocityX(0);
            this.tryFire(time);
        }

        this.ship.x = Phaser.Math.Clamp(this.ship.x, 60, 740);

        //  March enemy formation side to side
        let hitEdge = false;
        const step = this.formationDir * (delta * 0.085);
        this.enemies.children.forEach((enemy) =>
        {
            enemy.x += step;
            if (enemy.x < 75 || enemy.x > 725) hitEdge = true;
        });

        if (hitEdge)
        {
            this.formationDir *= -1;
        }

        //  Clean up off-screen bullets
        this.bullets.children.forEach((bullet) =>
        {
            if (bullet.y < -20) bullet.destroy();
        });

        //  Draw vertical fixed-direction aim guide straight up from the ship nose
        this.aimGuide.clear();
        this.aimGuide.lineStyle(2, 0x38bdf8, 0.25);
        for (let y = this.ship.y - 40; y > 75; y -= 22)
        {
            this.aimGuide.lineBetween(this.ship.x, y, this.ship.x, y - 10);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
