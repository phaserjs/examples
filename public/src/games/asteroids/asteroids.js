//  Single-file Asteroids showcase for Phaser 4.
//  Demonstrates Arcade Physics angular velocity, damping/drag inertia,
//  velocityFromRotation thrust, world screen-wrapping, object pooling,
//  and the Phaser 4 ParticleEmitter API.

class Asteroids extends Phaser.Scene
{
    constructor ()
    {
        super('Asteroids');

        this.ship;
        this.muzzleFlash;
        this.bullets;
        this.asteroids;

        this.cursors;
        this.wasd;
        this.fireKey;

        this.thrusterEmitter;
        this.explosionEmitter;

        this.scoreText;
        this.highScoreText;
        this.waveText;
        this.bannerText;
        this.subBannerText;
        this.lifeIcons = [];

        this.score = 0;
        this.highScore = 0;
        this.lives = 3;
        this.wave = 1;

        this.state = 'title';
        this.nextFireTime = 0;
        this.invulnerableUntil = 0;
        this.waveClearing = false;
    }

    preload ()
    {
        this.load.setPath('assets/games/asteroids/');
        this.load.image('ship', 'ship.png');
        this.load.image('bullet', 'bullets.png');
        this.load.image('muzzleFlash', 'muzzle-flash.png');
        this.load.image('asteroid1', 'asteroid1.png');
        this.load.image('asteroid2', 'asteroid2.png');
        this.load.image('asteroid3', 'asteroid3.png');

        this.load.setPath('assets/');
        this.load.image('space', 'skies/deep-space.jpg');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('blaster', 'audio/SoundEffects/blaster.mp3');
        this.load.audio('explosion', 'audio/SoundEffects/explosion.mp3');
        this.load.audio('playerDeath', 'audio/SoundEffects/player_death.wav');
    }

    create ()
    {
        //  Darkened deep-space backdrop so bullets and asteroids stand out clearly
        this.add.image(400, 300, 'space').setDisplaySize(800, 600).setAlpha(0.45);

        //  Generate a tiny 4x4 white texture in memory for thruster and explosion particles
        if (!this.textures.exists('spark'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillRect(0, 0, 4, 4);
            gfx.generateTexture('spark', 4, 4);
            gfx.destroy();
        }

        //  Thruster emitter: uses onEmit so exhaust always shoots opposite the ship's rotation
        this.thrusterEmitter = this.add.particles(0, 0, 'spark', {
            speed: { min: 70, max: 140 },
            angle: {
                onEmit: () => Phaser.Math.RadToDeg(this.ship.rotation + Math.PI) + Phaser.Math.Between(-18, 18)
            },
            scale: { start: 1.2, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 240,
            tint: [ 0x66e0ff, 0xffaa33, 0xff5522 ],
            blendMode: 'ADD',
            emitting: false
        });

        //  Burst emitter triggered manually via explode(count, x, y) on impacts
        this.explosionEmitter = this.add.particles(0, 0, 'spark', {
            speed: { min: 40, max: 220 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.8, end: 0 },
            alpha: { start: 1, end: 0 },
            lifespan: { min: 300, max: 650 },
            tint: [ 0xffffff, 0xffcc44, 0xff6622 ],
            blendMode: 'ADD',
            emitting: false
        });

        //  Object pool for player shots (reuses up to 20 physics sprites without allocations)
        this.bullets = this.physics.add.group({
            defaultKey: 'bullet',
            maxSize: 20
        });

        //  Active drifting asteroids
        this.asteroids = this.physics.add.group();

        //  Player ship with zero-gravity space inertia:
        //  setDamping(true) makes drag multiplicative (0.985 per second) for smooth coasting
        this.ship = this.physics.add.image(400, 300, 'ship');
        this.ship.setDamping(true);
        this.ship.setDrag(0.985);
        this.ship.setMaxVelocity(320);
        this.ship.body.setCircle(11, 5, 5);
        this.ship.setDepth(2);
        this.ship.setVisible(false);
        this.ship.body.enable = false;

        //  Muzzle flash sprite is pre-offset in its PNG so matching ship x/y/rotation aligns it to the nose
        this.muzzleFlash = this.add.image(400, 300, 'muzzleFlash');
        this.muzzleFlash.setDepth(3);
        this.muzzleFlash.setBlendMode(Phaser.BlendModes.ADD);
        this.muzzleFlash.setVisible(false);

        //  Use overlap (not collider) so impacts trigger splitting/destruction instead of bouncing
        this.physics.add.overlap(this.bullets, this.asteroids, this.hitAsteroid, null, this);
        this.physics.add.overlap(this.ship, this.asteroids, this.hitShip, null, this);

        //  Keyboard input supporting both Arrow keys and WASD
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
        this.fireKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

        //  HUD text and ship life icons
        this.scoreText = this.add.bitmapText(20, 16, 'arcade', 'SCORE 0', 18).setDepth(10);
        this.highScoreText = this.add.bitmapText(400, 16, 'arcade', 'BEST 0', 18).setOrigin(0.5, 0).setTint(0xffcc44).setDepth(10);
        this.waveText = this.add.bitmapText(780, 16, 'arcade', 'WAVE 1', 18).setOrigin(1, 0).setTint(0x66e0ff).setDepth(10);

        for (let i = 0; i < 3; i++)
        {
            const icon = this.add.image(34 + (i * 28), 54, 'ship')
                .setScale(0.65)
                .setAngle(-90)
                .setDepth(10);

            this.lifeIcons.push(icon);
        }

        //  Title / Wave / Game Over overlay banners
        this.bannerText = this.add.bitmapText(400, 235, 'arcade', 'ASTEROIDS', 48)
            .setOrigin(0.5)
            .setTint(0x66e0ff)
            .setDepth(20);

        this.subBannerText = this.add.bitmapText(
            400,
            325,
            'arcade',
            'ARROWS OR WASD TO FLY\nSPACE TO FIRE\n\nCLICK OR PRESS SPACE',
            16
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(20);

        //  Spawn ambient drifting asteroids behind the title screen
        this.spawnWave(5, false);

        //  Start or restart on mouse click
        this.input.on('pointerdown', () =>
        {
            if (this.state === 'title' || this.state === 'gameover')
            {
                this.startGame();
            }
        });
    }

    startGame ()
    {
        this.score = 0;
        this.lives = 3;
        this.wave = 1;
        this.state = 'playing';
        this.waveClearing = false;

        this.scoreText.setText('SCORE 0');
        this.waveText.setText('WAVE 1');
        this.updateLifeIcons();

        this.bannerText.setVisible(false);
        this.subBannerText.setVisible(false);

        //  Clear previous wave rocks and return all pooled bullets to inactive state
        //  Note: Group.children is a native Set in Phaser 4
        this.asteroids.clear(true, true);
        this.bullets.children.forEach((bullet) =>
        {
            bullet.setActive(false).setVisible(false);
            bullet.body.enable = false;
        });

        this.resetShip(this.time.now);
        this.spawnWave(4, true);
    }

    resetShip (time)
    {
        this.ship.setPosition(400, 300);
        this.ship.setRotation(-Math.PI / 2);
        this.ship.setVelocity(0, 0);
        this.ship.setAcceleration(0, 0);
        this.ship.setAngularVelocity(0);
        this.ship.setAlpha(1);
        this.ship.setVisible(true);
        this.ship.body.enable = true;

        //  Brief spawn shield so asteroids drifting across the center can't immediately kill you
        this.invulnerableUntil = time + 2500;
    }

    spawnWave (count, avoidShip)
    {
        const speedBoost = 1 + ((this.wave - 1) * 0.12);

        for (let i = 0; i < count; i++)
        {
            let x;
            let y;

            //  Re-roll coordinates until the rock spawns safely away from the player
            do
            {
                x = Phaser.Math.Between(0, 800);
                y = Phaser.Math.Between(0, 600);
            }
            while (avoidShip && Phaser.Math.Distance.Between(x, y, this.ship.x, this.ship.y) < 190);

            this.spawnAsteroid(x, y, 3, speedBoost);
        }
    }

    spawnAsteroid (x, y, size, speedMultiplier = 1)
    {
        const key = 'asteroid' + Phaser.Math.Between(1, 3);
        const asteroid = this.asteroids.create(x, y, key);

        //  Size 3 = Large, 2 = Medium, 1 = Small
        const scales = { 3: 2.0, 2: 1.3, 1: 0.78 };
        const speeds = { 3: [ 55, 95 ], 2: [ 95, 145 ], 1: [ 135, 195 ] };

        asteroid.setScale(scales[size]);
        asteroid.setData('size', size);

        //  Circular Arcade Physics body scales cleanly with the sprite
        asteroid.body.setCircle(13, 3, 3);

        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const speed = Phaser.Math.Between(speeds[size][0], speeds[size][1]) * speedMultiplier;

        this.physics.velocityFromRotation(angle, speed, asteroid.body.velocity);
        asteroid.setAngularVelocity(Phaser.Math.Between(-90, 90));

        return asteroid;
    }

    fireBullet (time)
    {
        //  Pull a recycled sprite from the bullet pool (or null if all 20 are active)
        const bullet = this.bullets.get(this.ship.x, this.ship.y);

        if (!bullet)
        {
            return;
        }

        //  Spawn the shot slightly ahead of the ship's nose along its current facing vector
        const noseOffset = 18;
        const bx = this.ship.x + Math.cos(this.ship.rotation) * noseOffset;
        const by = this.ship.y + Math.sin(this.ship.rotation) * noseOffset;

        bullet.setActive(true);
        bullet.setVisible(true);
        bullet.body.enable = true;
        bullet.setPosition(bx, by);
        bullet.setRotation(this.ship.rotation);
        bullet.setScale(1.4);
        bullet.setData('expiresAt', time + 950);

        //  Inherit a portion of the ship's momentum so shots feel snappy while thrusting
        this.physics.velocityFromRotation(this.ship.rotation, 540, bullet.body.velocity);
        bullet.body.velocity.x += this.ship.body.velocity.x * 0.35;
        bullet.body.velocity.y += this.ship.body.velocity.y * 0.35;

        //  Brief nose flash
        this.muzzleFlash.setPosition(this.ship.x, this.ship.y);
        this.muzzleFlash.setRotation(this.ship.rotation);
        this.muzzleFlash.setVisible(true);
        this.time.delayedCall(45, () => this.muzzleFlash.setVisible(false));

        this.sound.play('blaster', { volume: 0.35 });
        this.nextFireTime = time + 170;
    }

    hitAsteroid (bullet, asteroid)
    {
        if (!bullet.active || !asteroid.active)
        {
            return;
        }

        //  Return bullet to pool
        bullet.setActive(false).setVisible(false);
        bullet.body.enable = false;

        const size = asteroid.getData('size');
        const ax = asteroid.x;
        const ay = asteroid.y;

        asteroid.destroy();

        const points = { 3: 20, 2: 50, 1: 100 };
        this.addScore(points[size]);

        this.explosionEmitter.explode(size * 7, ax, ay);
        this.sound.play('explosion', { volume: 0.45 });

        //  Large and medium asteroids split into two faster fragments
        if (size > 1)
        {
            const speedBoost = 1 + ((this.wave - 1) * 0.1);
            this.spawnAsteroid(ax, ay, size - 1, speedBoost);
            this.spawnAsteroid(ax, ay, size - 1, speedBoost);
        }

        //  Advance to the next wave once the final fragment is destroyed
        if (this.state === 'playing' && !this.waveClearing && this.asteroids.countActive(true) === 0)
        {
            this.waveClearing = true;
            this.wave++;
            this.waveText.setText('WAVE ' + this.wave);

            this.bannerText.setText('WAVE ' + this.wave).setTint(0x66e0ff).setVisible(true);

            this.time.delayedCall(1400, () =>
            {
                if (this.state !== 'playing')
                {
                    return;
                }

                this.bannerText.setVisible(false);
                this.waveClearing = false;
                this.spawnWave(Math.min(3 + this.wave, 10), true);
            });
        }
    }

    hitShip (ship, asteroid)
    {
        if (this.state !== 'playing' || !ship.body.enable || this.time.now < this.invulnerableUntil)
        {
            return;
        }

        this.explosionEmitter.explode(30, ship.x, ship.y);
        this.cameras.main.shake(220, 0.012);
        this.sound.play('playerDeath', { volume: 0.6 });

        ship.setVisible(false);
        ship.body.enable = false;
        ship.setAcceleration(0, 0);
        ship.setVelocity(0, 0);
        this.muzzleFlash.setVisible(false);

        this.lives--;
        this.updateLifeIcons();

        if (this.lives <= 0)
        {
            this.state = 'gameover';

            this.bannerText.setText('GAME OVER').setTint(0xff4455).setVisible(true);
            this.subBannerText.setText('FINAL SCORE ' + this.score + '\n\nCLICK OR PRESS SPACE').setVisible(true);
        }
        else
        {
            this.time.delayedCall(1200, () =>
            {
                if (this.state === 'playing')
                {
                    this.resetShip(this.time.now);
                }
            });
        }
    }

    addScore (amount)
    {
        this.score += amount;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.highScoreText.setText('BEST ' + this.highScore);
        }
    }

    updateLifeIcons ()
    {
        for (let i = 0; i < this.lifeIcons.length; i++)
        {
            this.lifeIcons[i].setVisible(i < this.lives);
        }
    }

    update (time)
    {
        //  Wrap all asteroids smoothly around the edges of the world bounds
        this.physics.world.wrap(this.asteroids, 32);

        if (this.state === 'title' || this.state === 'gameover')
        {
            if (Phaser.Input.Keyboard.JustDown(this.fireKey))
            {
                this.startGame();
            }

            return;
        }

        //  Expire timed-out bullets and wrap active ones across screen edges
        this.bullets.children.forEach((bullet) =>
        {
            if (!bullet.active)
            {
                return;
            }

            if (time >= bullet.getData('expiresAt'))
            {
                bullet.setActive(false).setVisible(false);
                bullet.body.enable = false;
            }
            else
            {
                this.physics.world.wrapObject(bullet, 8);
            }
        });

        if (!this.ship.body.enable)
        {
            return;
        }

        //  Ship rotation via Arcade angular velocity (degrees per second)
        const turnLeft = this.cursors.left.isDown || this.wasd.left.isDown;
        const turnRight = this.cursors.right.isDown || this.wasd.right.isDown;

        if (turnLeft)
        {
            this.ship.setAngularVelocity(-260);
        }
        else if (turnRight)
        {
            this.ship.setAngularVelocity(260);
        }
        else
        {
            this.ship.setAngularVelocity(0);
        }

        //  Forward thrust along ship.rotation + tail exhaust particles
        const thrusting = this.cursors.up.isDown || this.wasd.up.isDown;

        if (thrusting)
        {
            this.physics.velocityFromRotation(this.ship.rotation, 320, this.ship.body.acceleration);

            const exhaustX = this.ship.x - Math.cos(this.ship.rotation) * 16;
            const exhaustY = this.ship.y - Math.sin(this.ship.rotation) * 16;

            this.thrusterEmitter.emitParticleAt(
                exhaustX + Phaser.Math.Between(-2, 2),
                exhaustY + Phaser.Math.Between(-2, 2),
                1
            );
        }
        else
        {
            this.ship.setAcceleration(0, 0);
        }

        //  Keep the brief muzzle flash locked onto the ship while visible
        if (this.muzzleFlash.visible)
        {
            this.muzzleFlash.setPosition(this.ship.x, this.ship.y);
            this.muzzleFlash.setRotation(this.ship.rotation);
        }

        //  Fire weapon with cooldown
        if (this.fireKey.isDown && time >= this.nextFireTime)
        {
            this.fireBullet(time);
        }

        //  Blink ship transparency during post-spawn invulnerability
        if (time < this.invulnerableUntil)
        {
            this.ship.setAlpha(Math.floor(time / 90) % 2 === 0 ? 0.35 : 1);
        }
        else if (this.ship.alpha !== 1)
        {
            this.ship.setAlpha(1);
        }

        //  Wrap player ship across opposite screen edges
        this.physics.world.wrapObject(this.ship, 16);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#04060d',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: [ Asteroids ]
};

const game = new Phaser.Game(config);
