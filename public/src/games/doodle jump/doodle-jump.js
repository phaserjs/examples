//  Single-file Doodle Jump ("Sky Hopper") showcase for Phaser 4.
//  Demonstrates one-way Arcade Physics platforms (checkCollision.up),
//  upward-only camera tracking (cameras.main.scrollY), infinite procedural
//  platform recycling, horizontal screen-edge wrapping, and spring/moving/crumble platforms.

class DoodleJump extends Phaser.Scene
{
    constructor ()
    {
        super('DoodleJump');

        this.player;
        this.platforms;
        this.stars;
        this.jumpEmitter;

        this.cursors;
        this.wasd;
        this.startKey;

        this.scoreText;
        this.bestText;
        this.card;
        this.titleText;
        this.promptText;

        this.state = 'title';
        this.score = 0;
        this.bonusPoints = 0;
        this.bestScore = 0;
        this.startY = 520;
        this.highestY = 520;
        this.topPlatformY = 560;
    }

    preload ()
    {
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('platform', 'src/games/firstgame/assets/platform.png');
        this.load.image('star', 'src/games/firstgame/assets/star.png');
        this.load.image('skyBg', 'assets/sets/background.png');
        this.load.bitmapFont('arcade', 'assets/fonts/bitmap/arcade.png', 'assets/fonts/bitmap/arcade.xml');
    }

    create ()
    {
        //  Fixed sky backdrop pinned to the camera with setScrollFactor(0)
        this.add.image(240, 320, 'skyBg')
            .setDisplaySize(480, 640)
            .setScrollFactor(0)
            .setDepth(0);

        //  Procedural sparkle particle for jumps, spring boosts, and star pickups
        if (!this.textures.exists('puff'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffffff, 1);
            gfx.fillCircle(4, 4, 4);
            gfx.generateTexture('puff', 8, 8);
            gfx.destroy();
        }

        this.jumpEmitter = this.add.particles(0, 0, 'puff', {
            speed: { min: 40, max: 140 },
            angle: { min: 180, max: 360 },
            scale: { start: 1.1, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 340,
            emitting: false
        }).setDepth(6);

        //  Phaser Dude animations
        if (!this.anims.exists('hopLeft'))
        {
            this.anims.create({
                key: 'hopLeft',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });

            this.anims.create({
                key: 'hopRight',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Dynamic immovable platforms group (supports moving platforms seamlessly)
        this.platforms = this.physics.add.group({
            allowGravity: false,
            immovable: true
        });

        this.stars = this.physics.add.group({
            allowGravity: false
        });

        //  Player character
        this.player = this.physics.add.sprite(240, 500, 'dude', 4);
        this.player.setScale(1.25);
        this.player.setDepth(8);
        this.player.body.setSize(20, 40);
        this.player.body.setOffset(6, 8);
        this.player.body.setAllowGravity(false);

        //  One-way bounce collider: only triggers while player is falling downward
        this.physics.add.collider(
            this.player,
            this.platforms,
            this.onLandPlatform,
            (player) => player.body.velocity.y > 0,
            this
        );

        this.physics.add.overlap(this.player, this.stars, this.onCollectStar, null, this);

        //  Fixed HUD bar pinned to camera top
        this.add.rectangle(240, 22, 480, 44, 0x162936, 0.65).setScrollFactor(0).setDepth(20);
        this.scoreText = this.add.bitmapText(16, 12, 'arcade', 'SCORE 0', 16).setScrollFactor(0).setDepth(21);
        this.bestText = this.add.bitmapText(464, 12, 'arcade', 'BEST 0', 16)
            .setOrigin(1, 0)
            .setTint(0xffdd55)
            .setScrollFactor(0)
            .setDepth(21);

        //  Title / Game Over card pinned to camera center
        this.card = this.add.rectangle(240, 320, 400, 240, 0x162936, 0.88)
            .setStrokeStyle(3, 0xffdd55)
            .setScrollFactor(0)
            .setDepth(24);

        this.titleText = this.add.bitmapText(240, 244, 'arcade', 'SKY HOPPER', 28)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setScrollFactor(0)
            .setDepth(25);

        this.promptText = this.add.bitmapText(
            240,
            344,
            'arcade',
            'ARROWS A D OR MOUSE TO STEER\nGREEN NORMAL  CYAN MOVING\nGOLD SPRING   RED CRUMBLE\n\nCLICK OR PRESS SPACE',
            11
        )
            .setOrigin(0.5)
            .setCenterAlign()
            .setScrollFactor(0)
            .setDepth(25);

        //  Controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
        this.startKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);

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
        this.state = 'playing';
        this.score = 0;
        this.bonusPoints = 0;
        this.startY = 520;
        this.highestY = 520;
        this.topPlatformY = 560;

        this.cameras.main.scrollY = 0;
        this.scoreText.setText('SCORE 0');

        this.card.setVisible(false);
        this.titleText.setVisible(false);
        this.promptText.setVisible(false);

        this.platforms.clear(true, true);
        this.stars.clear(true, true);

        //  Guaranteed safe starting platform right below the player
        this.spawnPlatform(240, 560, 'normal');

        //  Pre-fill platforms stretching up above the initial camera view
        while (this.topPlatformY > -160)
        {
            const gap = Phaser.Math.Between(68, 102);
            this.topPlatformY -= gap;
            this.spawnPlatform(Phaser.Math.Between(60, 420), this.topPlatformY, this.pickPlatformType());
        }

        //  Drop player onto the launch pad with an immediate bounce
        this.player.setPosition(240, 505);
        this.player.setVelocity(0, -580);
        this.player.setFrame(4);
        this.player.clearTint();
        this.player.body.setAllowGravity(true);
    }

    pickPlatformType ()
    {
        //  Introduce more moving, spring, and crumbling platforms as altitude rises
        const altitude = Math.max(0, this.startY - this.topPlatformY);
        const difficulty = Math.min(altitude / 5000, 1);
        const roll = Math.random();

        if (roll < 0.12)
        {
            return 'spring';
        }

        if (roll < 0.12 + (0.12 + (difficulty * 0.16)))
        {
            return 'moving';
        }

        if (roll < 0.24 + (difficulty * 0.30))
        {
            return 'crumble';
        }

        return 'normal';
    }

    spawnPlatform (x, y, type)
    {
        const plat = this.platforms.create(x, y, 'platform');
        this.configurePlatform(plat, x, y, type);
        return plat;
    }

    configurePlatform (plat, x, y, type)
    {
        plat.setPosition(x, y);
        plat.setDisplaySize(92, 18);
        plat.setActive(true).setVisible(true);
        plat.setAlpha(1);
        plat.setDepth(4);
        plat.setData('type', type);

        //  One-way platform collision: only top surface catches the falling player
        plat.body.enable = true;
        plat.body.checkCollision.up = true;
        plat.body.checkCollision.down = false;
        plat.body.checkCollision.left = false;
        plat.body.checkCollision.right = false;
        plat.setVelocityX(0);

        if (type === 'normal')
        {
            plat.setTint(0x55dd66).setTintMode(Phaser.TintModes.FILL);
        }
        else if (type === 'moving')
        {
            plat.setTint(0x44ccff).setTintMode(Phaser.TintModes.FILL);
            const speed = Phaser.Math.Between(75, 130) * (Math.random() < 0.5 ? -1 : 1);
            plat.setVelocityX(speed);
        }
        else if (type === 'spring')
        {
            plat.setTint(0xffdd44).setTintMode(Phaser.TintModes.FILL);
        }
        else
        {
            plat.setTint(0xdd6644).setTintMode(Phaser.TintModes.FILL);
        }

        //  Occasionally place a collectible bonus star floating above non-crumble platforms
        if (type !== 'crumble' && Math.random() < 0.22)
        {
            const star = this.stars.create(x, y - 34, 'star');
            star.setDepth(5);
        }
    }

    onLandPlatform (player, platform)
    {
        const type = platform.getData('type');

        if (type === 'spring')
        {
            //  Super-boost spring jump!
            player.setVelocityY(-890);
            this.jumpEmitter.setParticleTint(0xffee44);
            this.jumpEmitter.explode(14, player.x, platform.y - 6);
        }
        else
        {
            player.setVelocityY(-590);
            this.jumpEmitter.setParticleTint(type === 'crumble' ? 0xdd6644 : 0xffffff);
            this.jumpEmitter.explode(6, player.x, platform.y - 6);
        }

        //  Squash-and-stretch bounce feedback
        this.tweens.killTweensOf(player);
        player.setScale(1.38, 1.08);
        this.tweens.add({
            targets: player,
            scaleX: 1.25,
            scaleY: 1.25,
            duration: 160,
            ease: 'Back.easeOut'
        });

        //  Crumbling platforms break away right after launching you upward
        if (type === 'crumble')
        {
            platform.body.enable = false;
            this.tweens.add({
                targets: platform,
                y: platform.y + 42,
                alpha: 0,
                duration: 240
            });
        }
    }

    onCollectStar (player, star)
    {
        if (!star.active)
        {
            return;
        }

        const sx = star.x;
        const sy = star.y;
        star.destroy();

        this.bonusPoints += 100;
        this.jumpEmitter.setParticleTint(0xffee44);
        this.jumpEmitter.explode(10, sx, sy);

        const popup = this.add.bitmapText(sx, sy, 'arcade', '+100', 13)
            .setOrigin(0.5)
            .setTint(0xffee44)
            .setDepth(15);

        this.tweens.add({
            targets: popup,
            y: sy - 36,
            alpha: 0,
            duration: 600,
            onComplete: () => popup.destroy()
        });
    }

    triggerGameOver ()
    {
        this.state = 'gameover';
        this.player.body.setAllowGravity(false);
        this.player.setVelocity(0, 0);

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + this.bestScore);
        }

        this.card.setVisible(true);
        this.titleText.setText('GAME OVER').setTint(0xff5566).setVisible(true);
        this.promptText.setText(
            'SCORE ' + this.score +
            '\nBEST  ' + this.bestScore +
            '\n\nCLICK OR PRESS SPACE'
        ).setVisible(true);
    }

    update ()
    {
        if (this.state !== 'playing')
        {
            if (Phaser.Input.Keyboard.JustDown(this.startKey))
            {
                this.startGame();
            }

            return;
        }

        //  Horizontal steering (keyboard or pointer drag)
        const moveLeft = this.cursors.left.isDown || this.wasd.left.isDown;
        const moveRight = this.cursors.right.isDown || this.wasd.right.isDown;

        if (moveLeft)
        {
            this.player.setVelocityX(-310);
            this.player.play('hopLeft', true);
        }
        else if (moveRight)
        {
            this.player.setVelocityX(310);
            this.player.play('hopRight', true);
        }
        else if (this.input.activePointer.isDown)
        {
            const dx = this.input.activePointer.x - this.player.x;
            this.player.setVelocityX(Phaser.Math.Clamp(dx * 5, -340, 340));
            this.player.play(dx < 0 ? 'hopLeft' : 'hopRight', true);
        }
        else
        {
            this.player.setVelocityX(this.player.body.velocity.x * 0.88);
            this.player.anims.stop();
            this.player.setFrame(4);
        }

        //  Classic Doodle Jump horizontal wrap-around across screen edges
        if (this.player.x < -16)
        {
            this.player.x = 496;
        }
        else if (this.player.x > 496)
        {
            this.player.x = -16;
        }

        //  Upward-only camera tracking as the player climbs to new heights
        const targetScrollY = this.player.y - 260;

        if (targetScrollY < this.cameras.main.scrollY)
        {
            this.cameras.main.scrollY = targetScrollY;
        }

        if (this.player.y < this.highestY)
        {
            this.highestY = this.player.y;
        }

        //  Score = vertical altitude climbed + collected star bonuses
        const heightScore = Math.floor((this.startY - this.highestY) * 0.25);
        this.score = heightScore + this.bonusPoints;
        this.scoreText.setText('SCORE ' + this.score);

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
            this.bestText.setText('BEST ' + this.bestScore);
        }

        const bottomCutoff = this.cameras.main.scrollY + 680;

        //  Bounce moving platforms between screen edges & recycle fallen platforms upward
        this.platforms.children.forEach((plat) =>
        {
            if (plat.getData('type') === 'moving')
            {
                if (plat.x < 56)
                {
                    plat.setVelocityX(Math.abs(plat.body.velocity.x));
                }
                else if (plat.x > 424)
                {
                    plat.setVelocityX(-Math.abs(plat.body.velocity.x));
                }
            }

            if (plat.y > bottomCutoff)
            {
                const gap = Phaser.Math.Between(70, 108);
                this.topPlatformY -= gap;
                this.configurePlatform(plat, Phaser.Math.Between(58, 422), this.topPlatformY, this.pickPlatformType());
            }
        });

        //  Clean up missed stars below the camera
        this.stars.children.forEach((star) =>
        {
            if (star.active && star.y > bottomCutoff)
            {
                star.destroy();
            }
        });

        //  Falling below the bottom of the camera ends the run
        if (this.player.y > this.cameras.main.scrollY + 670)
        {
            this.triggerGameOver();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 480,
    height: 640,
    backgroundColor: '#a6e3ff',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 980 },
            debug: false
        }
    },
    scene: [ DoodleJump ]
};

const game = new Phaser.Game(config);
