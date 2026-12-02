//  Single-file Endless Runner ("Crate Jumper") showcase for Phaser 4.
//  Uses the classic Phaser Dude sprite from 'firstgame' and demonstrates
//  variable-height jumping, double-jump, TileSprite parallax ground/scenery,
//  escalating scroll speed, varied obstacle patterns, and tight Arcade hitboxes.

class EndlessRunner extends Phaser.Scene
{
    constructor ()
    {
        super('EndlessRunner');

        this.bg;
        this.ground;
        this.groundCollider;
        this.player;
        this.obstacles;
        this.stars;
        this.dustEmitter;
        this.starEmitter;

        this.jumpKey;
        this.upKey;
        this.wKey;

        this.scoreText;
        this.bestText;
        this.speedText;
        this.card;
        this.titleText;
        this.promptText;

        this.state = 'title';
        this.score = 0;
        this.distance = 0;
        this.bonusPoints = 0;
        this.bestScore = 0;
        this.runSpeed = 320;
        this.jumpsUsed = 0;
        this.nextSpawnAt = 0;
        this.canRestartAt = 0;
        this.wasOnGround = true;
    }

    preload ()
    {
        //  Classic Phaser character and collectibles from the 'firstgame' tutorial
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'src/games/firstgame/assets/star.png');
        this.load.image('bomb', 'src/games/firstgame/assets/bomb.png');

        //  Matching cartoon platformer meadow, ground tile, and crate
        this.load.image('meadow', 'assets/sets/background.png');
        this.load.image('groundTile', 'assets/sets/tiles/2.png');
        this.load.image('crate', 'assets/sets/objects/crate.png');

        this.load.bitmapFont('arcade', 'assets/fonts/bitmap/arcade.png', 'assets/fonts/bitmap/arcade.xml');

        this.load.audio('jump', 'assets/audio/SoundEffects/squit.mp3');
        this.load.audio('pickup', 'assets/audio/SoundEffects/pickup.wav');
        this.load.audio('hit', 'assets/audio/SoundEffects/explosion.mp3');
    }

    create ()
    {
        //  Slow-scrolling parallax meadow behind the track
        this.bg = this.add.tileSprite(0, 0, 800, 380, 'meadow')
            .setOrigin(0)
            .setTileScale(0.7, 0.58);

        //  Fast-scrolling grass and soil track matched to obstacle speed
        this.ground = this.add.tileSprite(0, 370, 800, 80, 'groundTile')
            .setOrigin(0)
            .setTileScale(0.625, 0.625)
            .setDepth(5);

        //  Static invisible floor collider aligned to y = 370
        this.groundCollider = this.add.zone(400, 410, 800, 80);
        this.physics.add.existing(this.groundCollider, true);

        //  Procedural tiny square texture for footstep dust and star sparkles
        if (!this.textures.exists('dust'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillRect(0, 0, 6, 6);
            gfx.generateTexture('dust', 6, 6);
            gfx.destroy();
        }

        this.dustEmitter = this.add.particles(0, 0, 'dust', {
            speed: { min: 40, max: 130 },
            angle: { min: 150, max: 220 },
            scale: { start: 1.1, end: 0 },
            alpha: { start: 0.8, end: 0 },
            lifespan: 300,
            tint: [ 0xeeddcc, 0xffffff ],
            emitting: false
        }).setDepth(6);

        this.starEmitter = this.add.particles(0, 0, 'dust', {
            speed: { min: 60, max: 180 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.2, end: 0 },
            lifespan: 360,
            tint: [ 0xffee44, 0xffffff, 0xffaa22 ],
            emitting: false
        }).setDepth(8);

        //  Phaser Dude animations (frames 5-8 = running right, frame 4 = front idle/hit)
        if (!this.anims.exists('dudeRun'))
        {
            this.anims.create({
                key: 'dudeRun',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 11,
                repeat: -1
            });
        }

        //  Player sprite anchored on the left side of the track
        this.player = this.physics.add.sprite(140, 326, 'dude', 4);
        this.player.setScale(1.4);
        this.player.setDepth(7);

        //  Tight Arcade hitbox slightly narrower than the visual sprite for fair jumps
        this.player.body.setSize(18, 40);
        this.player.body.setOffset(7, 8);

        this.obstacles = this.physics.add.group();
        this.stars = this.physics.add.group();

        this.physics.add.collider(this.player, this.groundCollider);
        this.physics.add.overlap(this.player, this.obstacles, this.onHitObstacle, null, this);
        this.physics.add.overlap(this.player, this.stars, this.onCollectStar, null, this);

        //  Top HUD bar
        this.add.rectangle(400, 22, 800, 44, 0x172b24, 0.55).setDepth(14);
        this.scoreText = this.add.bitmapText(20, 12, 'arcade', 'SCORE 00000', 16).setDepth(15);
        this.bestText = this.add.bitmapText(400, 12, 'arcade', 'BEST 00000', 16)
            .setOrigin(0.5, 0)
            .setTint(0xffdd55)
            .setDepth(15);
        this.speedText = this.add.bitmapText(780, 12, 'arcade', '1.0X', 16)
            .setOrigin(1, 0)
            .setTint(0x77eeff)
            .setDepth(15);

        //  Title / Game Over card
        this.card = this.add.rectangle(400, 220, 500, 210, 0x172b24, 0.85)
            .setStrokeStyle(3, 0xffdd55)
            .setDepth(19);

        this.titleText = this.add.bitmapText(400, 158, 'arcade', 'CRATE JUMPER', 32)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setDepth(20);

        this.promptText = this.add.bitmapText(
            400,
            246,
            'arcade',
            'SPACE UP OR CLICK TO JUMP\nPRESS AGAIN MID-AIR TO DOUBLE JUMP\n\nCLICK OR PRESS SPACE',
            12
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(20);

        //  Jump inputs (Space, Up Arrow, W, and Mouse/Touch)
        this.jumpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.upKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
        this.wKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);

        //  Variable jump height: releasing jump early while ascending shortens the arc
        const cutJump = () =>
        {
            if (this.state === 'playing' && this.player.body.velocity.y < -180)
            {
                this.player.setVelocityY(this.player.body.velocity.y * 0.55);
            }
        };

        this.jumpKey.on('up', cutJump);
        this.upKey.on('up', cutJump);
        this.wKey.on('up', cutJump);
        this.input.on('pointerup', cutJump);

        this.input.on('pointerdown', () => this.handleJumpInput());
    }

    handleJumpInput ()
    {
        if (this.state === 'title')
        {
            this.startGame();
            return;
        }

        if (this.state === 'gameover')
        {
            if (this.time.now >= this.canRestartAt)
            {
                this.startGame();
            }
            return;
        }

        //  Allow a ground jump plus one crisp mid-air double jump
        if (this.jumpsUsed < 2)
        {
            const power = this.jumpsUsed === 0 ? -590 : -510;
            this.player.setVelocityY(power);
            this.jumpsUsed++;

            this.dustEmitter.explode(this.jumpsUsed === 1 ? 6 : 10, this.player.x, this.player.y + 28);
            this.sound.play('jump', { volume: 0.28, detune: this.jumpsUsed === 1 ? 150 : 450 });
        }
    }

    startGame ()
    {
        this.state = 'playing';
        this.score = 0;
        this.distance = 0;
        this.bonusPoints = 0;
        this.runSpeed = 320;
        this.jumpsUsed = 0;
        this.wasOnGround = true;

        this.obstacles.clear(true, true);
        this.stars.clear(true, true);

        this.player.clearTint();
        this.player.setPosition(140, 326);
        this.player.setVelocity(0, 0);
        this.player.play('dudeRun');

        this.card.setVisible(false);
        this.titleText.setVisible(false);
        this.promptText.setVisible(false);

        this.scoreText.setText('SCORE 00000');
        this.speedText.setText('1.0X');

        this.nextSpawnAt = this.time.now + 900;
    }

    spawnPattern ()
    {
        const spawnX = 860;
        const crateSize = 46;
        const groundY = 370;

        //  Choose from four readable obstacle formations
        const patterns = [ 'single', 'double', 'stack', 'aerial' ];
        const choice = Phaser.Utils.Array.GetRandom(patterns);

        if (choice === 'single')
        {
            this.createCrate(spawnX, groundY - (crateSize / 2), crateSize);
            this.createStar(spawnX, groundY - 122);
        }
        else if (choice === 'double')
        {
            this.createCrate(spawnX, groundY - (crateSize / 2), crateSize);
            this.createCrate(spawnX + crateSize, groundY - (crateSize / 2), crateSize);
            this.createStar(spawnX + (crateSize / 2), groundY - 135);
        }
        else if (choice === 'stack')
        {
            this.createCrate(spawnX, groundY - (crateSize / 2), crateSize);
            this.createCrate(spawnX, groundY - (crateSize * 1.5), crateSize);
            this.createStar(spawnX, groundY - 178);
        }
        else
        {
            //  Mid-air spinning bomb: stay low to duck right underneath or double-jump over
            const bomb = this.obstacles.create(spawnX, groundY - 96, 'bomb');
            bomb.setScale(2.3);
            bomb.body.setAllowGravity(false);
            bomb.setImmovable(true);
            bomb.setVelocityX(-this.runSpeed);
            bomb.setAngularVelocity(-220);
            bomb.body.setCircle(6, 1, 1);
            bomb.setDepth(6);

            this.createStar(spawnX, groundY - 26);
        }
    }

    createCrate (x, y, displaySize)
    {
        const crate = this.obstacles.create(x, y, 'crate');
        crate.setDisplaySize(displaySize, displaySize);
        crate.body.setAllowGravity(false);
        crate.setImmovable(true);
        crate.setVelocityX(-this.runSpeed);
        crate.setDepth(6);

        //  Slightly trimmed hitbox inside the wooden border for fair jump clearance
        const inset = Math.round(crate.width * 0.1);
        crate.body.setSize(crate.width - (inset * 2), crate.height - (inset * 2));
        crate.body.setOffset(inset, inset);

        return crate;
    }

    createStar (x, y)
    {
        const star = this.stars.create(x, y, 'star');
        star.setScale(1.15);
        star.body.setAllowGravity(false);
        star.setVelocityX(-this.runSpeed);
        star.setDepth(6);

        this.tweens.add({
            targets: star,
            y: y - 8,
            duration: 450,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });
    }

    onCollectStar (player, star)
    {
        if (!star.active || this.state !== 'playing')
        {
            return;
        }

        const sx = star.x;
        const sy = star.y;
        star.destroy();

        this.bonusPoints += 50;
        this.starEmitter.explode(10, sx, sy);
        this.sound.play('pickup', { volume: 0.4 });

        const popup = this.add.bitmapText(sx, sy - 10, 'arcade', '+50', 14)
            .setOrigin(0.5)
            .setTint(0xffee44)
            .setDepth(15);

        this.tweens.add({
            targets: popup,
            y: sy - 46,
            alpha: 0,
            duration: 600,
            onComplete: () => popup.destroy()
        });
    }

    onHitObstacle ()
    {
        if (this.state !== 'playing')
        {
            return;
        }

        this.state = 'gameover';
        this.canRestartAt = this.time.now + 500;

        this.player.anims.stop();
        this.player.setFrame(4);
        this.player.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
        this.player.setVelocity(0, -260);

        //  Freeze scrolling obstacles and stars on impact
        this.obstacles.children.forEach((o) => o.setVelocityX(0));
        this.stars.children.forEach((s) => s.setVelocityX(0));

        this.cameras.main.shake(200, 0.012);
        this.sound.play('hit', { volume: 0.5 });

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + String(this.bestScore).padStart(5, '0'));
        }

        this.card.setVisible(true);
        this.titleText.setText('GAME OVER').setTint(0xff5555).setVisible(true);
        this.promptText.setText(
            'SCORE ' + this.score +
            '\nBEST  ' + this.bestScore +
            '\n\nCLICK OR PRESS SPACE'
        ).setVisible(true);
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.jumpKey) ||
            Phaser.Input.Keyboard.JustDown(this.upKey) ||
            Phaser.Input.Keyboard.JustDown(this.wKey))
        {
            this.handleJumpInput();
        }

        if (this.state !== 'playing')
        {
            return;
        }

        const dt = delta / 1000;

        //  Gradually ramp scroll speed from 320 px/s up to 580 px/s
        this.runSpeed = Math.min(580, this.runSpeed + (9 * dt));
        const speedMult = this.runSpeed / 320;
        this.speedText.setText(speedMult.toFixed(1) + 'X');

        //  Parallax background and track ground matched to obstacle speed
        this.bg.tilePositionX += (this.runSpeed * 0.25) * dt;
        this.ground.tilePositionX += this.runSpeed * dt;

        //  Keep run animation speed proportional to scroll speed
        this.player.anims.timeScale = speedMult;

        //  Reset double-jump count on landing with a small dust puff
        const onGround = this.player.body.blocked.down;

        if (onGround)
        {
            if (!this.wasOnGround)
            {
                this.dustEmitter.explode(5, this.player.x, this.player.y + 30);
            }

            this.jumpsUsed = 0;

            if (!this.player.anims.isPlaying)
            {
                this.player.play('dudeRun');
            }
        }
        else if (this.player.anims.isPlaying)
        {
            //  Hold mid-stride frame while airborne
            this.player.anims.pause();
            this.player.setFrame(6);
        }

        this.wasOnGround = onGround;

        //  Update distance + star bonus score
        this.distance += (this.runSpeed * dt) * 0.05;
        this.score = Math.floor(this.distance) + this.bonusPoints;
        this.scoreText.setText('SCORE ' + String(this.score).padStart(5, '0'));

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + String(this.bestScore).padStart(5, '0'));
        }

        //  Spawn new obstacle patterns with distance-fair timing gaps
        if (time >= this.nextSpawnAt)
        {
            this.spawnPattern();
            const minGap = Math.max(760, 1300 / speedMult);
            const maxGap = Math.max(1180, 1950 / speedMult);
            this.nextSpawnAt = time + Phaser.Math.Between(minGap, maxGap);
        }

        //  Keep active obstacles synced to current runSpeed and clean up off-screen sprites
        this.obstacles.children.forEach((o) =>
        {
            if (!o.active)
            {
                return;
            }

            o.setVelocityX(-this.runSpeed);

            if (o.x < -80)
            {
                o.destroy();
            }
        });

        this.stars.children.forEach((s) =>
        {
            if (!s.active)
            {
                return;
            }

            s.setVelocityX(-this.runSpeed);

            if (s.x < -60)
            {
                s.destroy();
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 450,
    backgroundColor: '#a6e3ff',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1550 },
            debug: false
        }
    },
    scene: [ EndlessRunner ]
};

const game = new Phaser.Game(config);
