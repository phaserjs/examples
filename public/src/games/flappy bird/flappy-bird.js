//  Single-file Flappy Bird showcase for Phaser 4.
//  Demonstrates one-button Arcade Physics jump impulses, velocity-driven sprite
//  rotation, TileSprite parallax scrolling, paired obstacle spawning with score
//  triggers, and clean Ready -> Playing -> Game Over state handling.

class FlappyBird extends Phaser.Scene
{
    constructor ()
    {
        super('FlappyBird');

        this.sky;
        this.ground;
        this.groundCollider;
        this.bird;
        this.pipes;
        this.featherEmitter;

        this.scoreText;
        this.scoreShadow;
        this.titleText;
        this.promptText;
        this.card;
        this.flapKey;
        this.upKey;

        this.score = 0;
        this.bestScore = 0;
        this.state = 'ready';
        this.scrollSpeed = 185;
        this.nextPipeTime = 0;
        this.canRestartAt = 0;
    }

    preload ()
    {
        this.load.setPath('assets/games/flappy/');
        this.load.spritesheet('bird', 'bird.png', { frameWidth: 56, frameHeight: 48 });
        this.load.image('pipe', 'pipe.png');
        this.load.image('ground', 'ground.png');

        this.load.setPath('assets/');
        this.load.image('skyBg', 'sets/background.png');
        this.load.bitmapFont('arcade', 'fonts/bitmap/arcade.png', 'fonts/bitmap/arcade.xml');

        this.load.audio('flap', 'audio/SoundEffects/squit.mp3');
        this.load.audio('point', 'audio/SoundEffects/p-ping.mp3');
        this.load.audio('bonk', 'audio/SoundEffects/explosion.mp3');
    }

    create ()
    {
        //  Slowly scrolling mountain/meadow sky layer
        this.sky = this.add.tileSprite(0, 0, 480, 580, 'skyBg')
            .setOrigin(0)
            .setTileScale(0.65, 0.78);

        //  Procedural yellow feather puff texture for flap particles
        if (!this.textures.exists('feather'))
        {
            const gfx = this.make.graphics({ add: false });
            gfx.fillStyle(0xffee66, 1);
            gfx.fillEllipse(5, 3, 10, 6);
            gfx.generateTexture('feather', 10, 6);
            gfx.destroy();
        }

        this.featherEmitter = this.add.particles(0, 0, 'feather', {
            speed: { min: 30, max: 95 },
            angle: { min: 130, max: 230 },
            scale: { start: 1, end: 0 },
            alpha: { start: 0.9, end: 0 },
            lifespan: 360,
            emitting: false
        }).setDepth(6);

        //  Active pipe obstacles group (disable gravity on all pipes individually on spawn)
        this.pipes = this.physics.add.group();

        //  Scrolling ground TileSprite layered in front of pipe bottoms
        this.ground = this.add.tileSprite(0, 576, 480, 64, 'ground')
            .setOrigin(0)
            .setDepth(10);

        //  Invisible static physics body matching the top of the scrolling ground
        this.groundCollider = this.add.zone(240, 608, 480, 64);
        this.physics.add.existing(this.groundCollider, true);

        //  Wing-flap animation (2 aligned frames: wing up, wing down)
        if (!this.anims.exists('birdFlap'))
        {
            this.anims.create({
                key: 'birdFlap',
                frames: this.anims.generateFrameNumbers('bird', { start: 0, end: 1 }),
                frameRate: 9,
                repeat: -1
            });
        }

        //  Player bird with slightly forgiving circular hitbox inside the body silhouette
        this.bird = this.physics.add.sprite(140, 220, 'bird');
        this.bird.setDepth(8);
        this.bird.body.setCircle(15, 14, 10);
        this.bird.body.setAllowGravity(false);
        this.bird.play('birdFlap');

        //  Collisions with pipes and ground end the run
        this.physics.add.overlap(this.bird, this.pipes, this.onHitObstacle, null, this);
        this.physics.add.collider(this.bird, this.groundCollider, this.onHitGround, null, this);

        //  Large centered score counter with dark shadow copy for crisp contrast against bright sky
        this.scoreShadow = this.add.bitmapText(243, 47, 'arcade', '0', 42)
            .setOrigin(0.5)
            .setTint(0x162b3a)
            .setAlpha(0.7)
            .setDepth(19)
            .setVisible(false);

        this.scoreText = this.add.bitmapText(240, 44, 'arcade', '0', 42)
            .setOrigin(0.5)
            .setTint(0xffffff)
            .setDepth(20)
            .setVisible(false);

        //  Title / Game Over overlay panel positioned below the hovering bird on the Ready screen
        this.card = this.add.rectangle(240, 415, 380, 196, 0x182b3a, 0.84)
            .setStrokeStyle(3, 0xffdd55)
            .setDepth(24);

        this.titleText = this.add.bitmapText(240, 358, 'arcade', 'FLAPPY BIRD', 28)
            .setOrigin(0.5)
            .setTint(0xffdd55)
            .setDepth(25);

        this.promptText = this.add.bitmapText(240, 438, 'arcade', 'CLICK OR PRESS SPACE\nTO FLAP', 15)
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(25);

        //  Single-button input: mouse/touch, Space, or Up arrow
        this.flapKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.upKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);

        this.input.on('pointerdown', () => this.handleAction());
    }

    handleAction ()
    {
        if (this.state === 'ready')
        {
            this.startRun();
            this.flap();
        }
        else if (this.state === 'playing')
        {
            this.flap();
        }
        else if (this.state === 'gameover' && this.time.now >= this.canRestartAt)
        {
            this.resetToReady();
        }
    }

    startRun ()
    {
        this.state = 'playing';
        this.score = 0;
        this.scrollSpeed = 185;

        this.scoreText.setText('0').setVisible(true);
        this.scoreShadow.setText('0').setVisible(true);
        this.card.setVisible(false);
        this.titleText.setVisible(false);
        this.promptText.setVisible(false);

        this.bird.body.setAllowGravity(true);
        this.nextPipeTime = this.time.now + 1150;
    }

    resetToReady ()
    {
        this.state = 'ready';
        this.pipes.clear(true, true);

        this.bird.setPosition(140, 220);
        this.bird.setVelocity(0, 0);
        this.bird.setAngle(0);
        this.bird.body.setAllowGravity(false);
        this.bird.play('birdFlap');

        this.scoreText.setVisible(false);
        this.scoreShadow.setVisible(false);
        this.card.setVisible(true);
        this.titleText.setText('FLAPPY BIRD').setTint(0xffdd55).setVisible(true);
        this.promptText.setText('CLICK OR PRESS SPACE\nTO FLAP').setVisible(true);
    }

    flap ()
    {
        this.bird.setVelocityY(-375);
        this.bird.setAngle(-24);
        this.featherEmitter.explode(4, this.bird.x - 14, this.bird.y + 4);
        this.sound.play('flap', { volume: 0.25, detune: 350 });
    }

    spawnPipePair ()
    {
        //  Narrow the gap slightly as score rises while keeping every gap comfortably passable
        const gapSize = Math.max(132, 158 - (this.score * 0.8));
        const gapCenterY = Phaser.Math.Between(148, 422);
        const spawnX = 524;

        //  Top pipe: flipped vertically with origin at bottom edge so its flanged lip faces the gap
        const topPipe = this.pipes.create(spawnX, gapCenterY - (gapSize / 2), 'pipe');
        topPipe.setOrigin(0.5, 1);
        topPipe.setDisplaySize(68, 420);
        topPipe.setFlipY(true);
        topPipe.body.setAllowGravity(false);
        topPipe.body.setSize(54, 314);
        topPipe.body.setOffset(7, 4);
        topPipe.setImmovable(true);
        topPipe.setVelocityX(-this.scrollSpeed);
        topPipe.setDepth(4);
        topPipe.setData('isTop', true);
        topPipe.setData('scored', false);

        //  Bottom pipe: origin at top edge so its shaft buries cleanly behind the scrolling ground
        const bottomPipe = this.pipes.create(spawnX, gapCenterY + (gapSize / 2), 'pipe');
        bottomPipe.setOrigin(0.5, 0);
        bottomPipe.setDisplaySize(68, 420);
        bottomPipe.body.setAllowGravity(false);
        bottomPipe.body.setSize(54, 314);
        bottomPipe.body.setOffset(7, 2);
        bottomPipe.setImmovable(true);
        bottomPipe.setVelocityX(-this.scrollSpeed);
        bottomPipe.setDepth(4);
        bottomPipe.setData('isTop', false);
    }

    onHitObstacle ()
    {
        if (this.state !== 'playing')
        {
            return;
        }

        this.triggerGameOver();
    }

    onHitGround ()
    {
        if (this.state === 'playing')
        {
            this.triggerGameOver();
        }
        else if (this.state === 'gameover')
        {
            this.bird.setVelocity(0, 0);
        }
    }

    triggerGameOver ()
    {
        this.state = 'gameover';
        this.canRestartAt = this.time.now + 500;

        this.bird.anims.stop();
        this.cameras.main.flash(180, 255, 255, 255);
        this.cameras.main.shake(180, 0.012);
        this.sound.play('bonk', { volume: 0.5 });

        //  Freeze all pipes in place when the bird crashes
        this.pipes.children.forEach((pipe) => pipe.setVelocityX(0));

        if (this.score > this.bestScore)
        {
            this.bestScore = this.score;
        }

        this.card.setVisible(true);
        this.titleText.setText('GAME OVER').setTint(0xff5555).setVisible(true);
        this.promptText.setText(
            'SCORE  ' + this.score +
            '\nBEST   ' + this.bestScore +
            '\n\nCLICK OR PRESS SPACE'
        ).setVisible(true);
    }

    update (time, delta)
    {
        if (Phaser.Input.Keyboard.JustDown(this.flapKey) || Phaser.Input.Keyboard.JustDown(this.upKey))
        {
            this.handleAction();
        }

        const dt = delta / 1000;

        if (this.state === 'ready')
        {
            //  Gentle idle hover and scrolling scenery before the first flap
            this.sky.tilePositionX += 24 * dt;
            this.ground.tilePositionX += this.scrollSpeed * dt;
            this.bird.y = 220 + Math.sin(time * 0.006) * 9;
            return;
        }

        if (this.state !== 'playing')
        {
            return;
        }

        //  Scroll sky slowly and ground at exact pipe velocity so motion stays grounded
        this.sky.tilePositionX += 32 * dt;
        this.ground.tilePositionX += this.scrollSpeed * dt;

        //  Prevent flying up off the top of the screen
        if (this.bird.y < 18)
        {
            this.bird.y = 18;
            if (this.bird.body.velocity.y < 0)
            {
                this.bird.setVelocityY(0);
            }
        }

        //  Tilt nose smoothly with vertical velocity (up on flap, nose-down when diving)
        const targetAngle = Phaser.Math.Clamp(this.bird.body.velocity.y * 0.14, -24, 78);
        this.bird.angle = Phaser.Math.Linear(this.bird.angle, targetAngle, 0.14);

        //  Spawn pipe pairs on an escalating cadence
        if (time >= this.nextPipeTime)
        {
            this.spawnPipePair();
            const interval = Math.max(1200, 1650 - (this.score * 12));
            this.nextPipeTime = time + interval;
        }

        //  Award points as the bird passes each pipe pair and recycle off-screen pipes
        this.pipes.children.forEach((pipe) =>
        {
            if (!pipe.active)
            {
                return;
            }

            if (pipe.getData('isTop') && !pipe.getData('scored') && pipe.x < this.bird.x)
            {
                pipe.setData('scored', true);
                this.score++;
                this.scoreText.setText(String(this.score));
                this.scoreShadow.setText(String(this.score));
                this.sound.play('point', { volume: 0.45 });

                //  Subtle score punch tween
                this.scoreText.setScale(1.25);
                this.scoreShadow.setScale(1.25);
                this.tweens.add({
                    targets: [ this.scoreText, this.scoreShadow ],
                    scale: 1,
                    duration: 150,
                    ease: 'Quad.easeOut'
                });
            }

            if (pipe.x < -80)
            {
                pipe.destroy();
            }
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 480,
    height: 640,
    backgroundColor: '#87ceeb',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1100 },
            debug: false
        }
    },
    scene: [ FlappyBird ]
};

const game = new Phaser.Game(config);
