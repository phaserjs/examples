//  Jump Up! Climb 2000 px of moving platforms to reach the star.
//  Green platforms carry you with them (friction 1). Icy ones slide out from under you (friction 0).
//  Walk or slip off an edge and you still have 250 ms to jump.

class Example extends Phaser.Scene
{
    platforms;
    topPlatform;
    player;
    star;
    sky;
    restartTimer;

    wasStanding = false;
    edgeTimer = 0;
    demo = true;
    demoTarget = null;
    finished = false;

    preload ()
    {
        this.load.image('sky', 'assets/games/jump-up/clouds-h.png');
        this.load.image('trees', 'assets/games/jump-up/trees-h.png');
        this.load.image('platform', 'assets/games/jump-up/platform.png');
        this.load.image('ice-platform', 'assets/games/jump-up/ice-platform.png');
        this.load.image('star', 'src/games/firstgame/assets/star.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
    }

    create ()
    {
        this.physics.world.setBounds(0, 0, 800, 2000);

        //  The sky never moves: update scrolls its texture instead
        this.sky = this.add.tileSprite(400, 300, 800, 600, 'sky').setScrollFactor(0);

        //  The trees stand on a strip of ground below the world, so the footer never covers the player
        this.add.tileSprite(400, 1942, 800, 116, 'trees');
        this.add.rectangle(400, 2024, 800, 48, 0x144954);

        //  The platforms bounce off the sides of the world, and gravity leaves them alone
        this.platforms = this.physics.add.group({
            allowGravity: false,
            immovable: true,
            collideWorldBounds: true,
            bounceX: 1
        });

        //  19 rows, 100 px apart, alternating grippy and icy
        for (let i = 0; i < 19; i++)
        {
            const icy = (i % 2 === 1);
            const x = Phaser.Math.Between(100, 700);
            const platform = this.platforms.create(x, 1906 - i * 100, icy ? 'ice-platform' : 'platform');

            //  1 = the rider moves with the platform, 0 = it slides out from under them
            platform.setFrictionX(icy ? 0 : 1);

            //  Solid on top only, so you can jump up through them
            platform.body.checkCollision.down = false;
            platform.body.checkCollision.left = false;
            platform.body.checkCollision.right = false;

            platform.setVelocityX(Phaser.Math.Between(100, 150) * Phaser.Math.RND.sign());
        }

        this.topPlatform = this.platforms.getLast(true);

        //  The star rides the top platform, the same way you do
        this.star = this.physics.add.image(this.topPlatform.x, 40, 'star');

        this.createPlayer();

        this.physics.add.collider(this.player, this.platforms);
        this.physics.add.collider(this.star, this.platforms);
        this.physics.add.overlap(this.player, this.star, this.reachTop, null, this);

        this.cameras.main.setBounds(0, 0, 800, 2048);
        this.cameras.main.startFollow(this.player, true, 1, 0.12);

        this.createHud();

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,D,SPACE');

        this.input.keyboard.on('keydown', () => this.endDemo());
        this.input.on('pointerdown', () => this.endDemo());

        this.startTime = this.time.now;
    }

    createPlayer ()
    {
        this.player = this.physics.add.sprite(400, 1976, 'dude', 4);
        this.player.setCollideWorldBounds(true);
        this.player.setBodySize(20, 32).setOffset(6, 16);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({ key: 'dude-left', frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
            this.anims.create({ key: 'dude-turn', frames: [ { key: 'dude', frame: 4 } ], frameRate: 20 });
            this.anims.create({ key: 'dude-right', frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }), frameRate: 10, repeat: -1 });
        }
    }

    createHud ()
    {
        const style = { fontFamily: 'Arial Black', fontSize: '26px', color: '#ffffff', stroke: '#13405a', strokeThickness: 6 };

        this.add.text(400, 30, 'Jump Up!', style).setOrigin(0.5).setScrollFactor(0);

        this.heightText = this.add.text(16, 16, '', { ...style, fontSize: '18px', strokeThickness: 5 }).setScrollFactor(0);
        this.demoText = this.add.text(784, 16, 'DEMO: press a key to play', { ...style, fontSize: '16px', strokeThickness: 5 }).setOrigin(1, 0).setScrollFactor(0);

        this.message = this.add.text(400, 280, '', { ...style, fontSize: '32px', align: 'center' }).setOrigin(0.5).setScrollFactor(0);

        this.add.rectangle(400, 576, 800, 48, 0x0b2c3b, 0.6).setScrollFactor(0);

        this.add.text(400, 576, 'Arrows / WASD to run, Up / W / Space to jump, or click to jump towards the pointer\nGreen platforms carry you. Ice doesn\'t.', {
            fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', stroke: '#13405a', strokeThickness: 4, align: 'center'
        }).setOrigin(0.5).setScrollFactor(0);
    }

    endDemo ()
    {
        if (this.demo)
        {
            this.demo = false;
            this.demoText.setVisible(false);
            this.restart();
        }
    }

    readInput ()
    {
        if (this.demo)
        {
            return this.demoInput();
        }

        const pointer = this.input.activePointer;
        const pointerDx = pointer.isDown ? pointer.x - this.player.x : 0;

        return {
            left: this.cursors.left.isDown || this.keys.A.isDown || pointerDx < -12,
            right: this.cursors.right.isDown || this.keys.D.isDown || pointerDx > 12,
            jump: this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown || pointer.isDown
        };
    }

    demoInput ()
    {
        const body = this.player.body;

        //  On the ground, pick the first platform above our feet. In the air, keep the one we jumped for
        if (body.onFloor() || !this.demoTarget)
        {
            this.demoTarget = this.platforms.getChildren().find(platform => platform.body.top < body.bottom - 20);
        }

        const target = this.demoTarget;

        if (!target)
        {
            return { left: false, right: false, jump: false };
        }

        //  Lead the platform: by the time we come down on it, it will have moved on
        const lead = body.onFloor() ? 0.6 : 0.15;
        const aimX = target.x + target.body.velocity.x * lead;
        let runX = aimX;

        //  Until we jump, stay on whatever we're standing on (ice keeps trying to take it away)
        const under = this.platforms.getChildren().find(platform => Math.abs(platform.body.top - body.bottom) < 4 && platform.body.right > body.left && platform.body.left < body.right);

        if (body.onFloor() && under)
        {
            runX = Phaser.Math.Clamp(aimX, under.body.left + 14, under.body.right - 14);
        }

        const dx = runX - this.player.x;

        return {
            left: dx < -8,
            right: dx > 8,
            jump: Math.abs(aimX - this.player.x) < 60
        };
    }

    update (time)
    {
        //  70% of the camera's speed, so the sky looks further away than the platforms
        this.sky.tilePositionY = this.cameras.main.scrollY * 0.7;

        this.heightText.setText(`Height ${Math.round((2000 - this.player.body.bottom) / 10)} m`);

        if (this.finished)
        {
            return;
        }

        const body = this.player.body;
        const standing = body.onFloor();

        //  We left the ground without jumping (we walked off, or the ice slid away), so give a 250 ms grace period
        if (this.wasStanding && !standing && body.velocity.y >= 0)
        {
            this.edgeTimer = time + 250;
        }

        this.wasStanding = standing;

        const input = this.readInput();

        if (input.left)
        {
            this.player.setVelocityX(-200);
            this.player.play('dude-left', true);
        }
        else if (input.right)
        {
            this.player.setVelocityX(200);
            this.player.play('dude-right', true);
        }
        else
        {
            this.player.setVelocityX(0);
            this.player.play('dude-turn', true);
        }

        if (input.jump && (standing || time <= this.edgeTimer))
        {
            this.player.setVelocityY(-500);
            this.edgeTimer = 0;
        }
    }

    reachTop ()
    {
        if (this.finished)
        {
            return;
        }

        this.finished = true;

        const seconds = ((this.time.now - this.startTime) / 1000).toFixed(1);

        this.star.disableBody(true, true);
        this.player.setVelocityX(0).play('dude-turn');
        this.message.setText(`You reached the top\nin ${seconds} seconds`);

        this.restartTimer = this.time.delayedCall(3000, () => this.restart());
    }

    restart ()
    {
        if (this.restartTimer)
        {
            this.restartTimer.remove();
        }

        this.finished = false;
        this.wasStanding = false;
        this.edgeTimer = 0;

        this.player.setPosition(400, 1976).setVelocity(0, 0);
        this.star.enableBody(true, this.topPlatform.x, 40, true, true);
        this.message.setText('');

        this.startTime = this.time.now;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    backgroundColor: '#2f9acc',
    pixelArt: true,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 750 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
