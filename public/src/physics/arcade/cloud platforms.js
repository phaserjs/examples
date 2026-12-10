//  Cloud Platforms: platforms that follow their own path, and carry the player with them.
//  Each cloud is moved by a looping tween chain. When the player lands on one they lock to it,
//  and every frame, after the physics step, we move them with the cloud ourselves.

class Example extends Phaser.Scene
{
    clouds;
    ledges;
    player;
    star;
    message;

    ridingOn = null;
    cloudX = 0;
    cloudY = 0;
    cloudSpeedY = 0;
    finished = false;

    demo = true;
    demoAim = 0;
    demoLiftY = 0;
    demoSlingX = 0;

    preload ()
    {
        this.load.image('sky', 'assets/games/jump-up/clouds-h.png');
        this.load.image('trees', 'assets/games/jump-up/trees-h.png');
        this.load.image('platform', 'assets/games/jump-up/platform.png');
        this.load.image('cloud', 'assets/games/cloud-platforms/cloud-platform.png');
        this.load.image('star', 'src/games/firstgame/assets/star.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
    }

    create ()
    {
        //  Three screens wide. The floor is at 552, so the footer has a strip of ground to sit on
        this.physics.world.setBounds(0, 0, 2400, 552);
        this.cameras.main.setBounds(0, 0, 2400, 600);

        //  Parallax: the sky moves at 70% of the camera and the trees at 90%.
        //  The camera can scroll 1600 px, so each layer is 800 px wide plus its share of that
        this.add.tileSprite(0, 0, 800 + 1600 * 0.7, 600, 'sky').setOrigin(0).setScrollFactor(0.7);
        this.add.tileSprite(0, 436, 800 + 1600 * 0.9, 116, 'trees').setOrigin(0).setScrollFactor(0.9);
        this.add.rectangle(0, 552, 2400, 48, 0x144954).setOrigin(0);

        //  Ledges that stay put
        this.ledges = this.physics.add.staticGroup();
        this.ledges.create(671, 306, 'platform');
        this.ledges.create(1071, 166, 'platform');
        this.ledges.create(2241, 186, 'platform');

        this.clouds = [];

        //  A circle: the same two eases, swapped between x and y every quarter
        this.addCloud(300, 486, [
            { x: { value: '+=180', ease: 'Sine.easeOut' }, y: { value: '-=180', ease: 'Sine.easeIn' }, duration: 2000 },
            { x: { value: '-=180', ease: 'Sine.easeIn' }, y: { value: '-=180', ease: 'Sine.easeOut' }, duration: 2000 },
            { x: { value: '-=180', ease: 'Sine.easeOut' }, y: { value: '+=180', ease: 'Sine.easeIn' }, duration: 2000 },
            { x: { value: '+=180', ease: 'Sine.easeIn' }, y: { value: '+=180', ease: 'Sine.easeOut' }, duration: 2000 }
        ]);

        //  A lift: down 300 px, then back up
        this.addCloud(880, 150, [
            { y: { value: '+=300', ease: 'Sine.easeIn' }, duration: 2000 },
            { y: { value: '-=300', ease: 'Sine.easeOut' }, duration: 2000 }
        ]);

        //  A slingshot: it waits a second, races off to the right and climbs, then drifts back and snaps home
        this.addCloud(1300, 420, [
            { x: { value: '+=750', ease: 'Cubic.easeOut' }, y: { value: '-=230', ease: 'Sine.easeInOut' }, duration: 3000 },
            { x: { value: '-=750', ease: 'Cubic.easeIn' }, y: { value: '+=230', ease: 'Sine.easeInOut' }, duration: 3000 }
        ], 1000);

        this.star = this.physics.add.staticImage(2241, 159, 'star');

        //  Start on the first cloud, so it carries the player from the first frame
        this.player = this.physics.add.sprite(this.clouds[0].x, this.clouds[0].y - 40, 'dude', 4);
        this.player.setCollideWorldBounds(true);
        this.player.setBodySize(20, 32).setOffset(6, 16);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({ key: 'dude-left', frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }), frameRate: 10, repeat: -1 });
            this.anims.create({ key: 'dude-turn', frames: [ { key: 'dude', frame: 4 } ], frameRate: 20 });
            this.anims.create({ key: 'dude-right', frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }), frameRate: 10, repeat: -1 });
        }

        this.rideCloud(this.clouds[0]);

        this.physics.add.collider(this.player, this.ledges);

        //  No collider for the clouds: an overlap tells us when the player lands, and ride() does the rest
        this.physics.add.overlap(this.player, this.clouds, this.landOnCloud, this.canLand, this);
        this.physics.add.overlap(this.player, this.star, this.reachStar, null, this);

        //  POST_UPDATE runs after the physics world has moved the Game Objects, and only while the Scene runs
        this.events.on('postupdate', this.ride, this);

        this.cameras.main.startFollow(this.player, true, 0.1, 0.1);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.keys = this.input.keyboard.addKeys('W,A,D,SPACE');

        this.input.keyboard.on('keydown', () => this.endDemo());
        this.input.on('pointerdown', () => this.endDemo());

        this.createHud();
    }

    addCloud (x, y, path, pause = 0)
    {
        //  The tween moves the cloud, and its body follows it at the start of every frame
        const cloud = this.physics.add.image(x, y, 'cloud');

        cloud.body.setAllowGravity(false);

        this.tweens.chain({
            targets: cloud,
            tweens: path,
            loop: -1,
            loopDelay: pause
        });

        this.clouds.push(cloud);
    }

    canLand (player, cloud)
    {
        //  Only when falling, with our feet near the top of the cloud: jump up through it and nothing happens
        return !this.ridingOn && player.body.velocity.y >= 0 && player.body.bottom - cloud.body.top < 20;
    }

    landOnCloud (player, cloud)
    {
        this.rideCloud(cloud);
    }

    rideCloud (cloud)
    {
        this.ridingOn = cloud;
        this.cloudX = cloud.x;
        this.cloudY = cloud.y;
        this.cloudSpeedY = 0;

        this.player.setVelocityY(0);
    }

    ride (time, delta)
    {
        const cloud = this.ridingOn;

        if (!cloud)
        {
            return;
        }

        //  Across by however far the cloud moved since last frame, and stood on its top (16 px is half the cloud, 24 px half the player)
        this.player.x += cloud.x - this.cloudX;
        this.player.y = cloud.y - 40;
        this.player.setVelocityY(0);

        //  How fast it's going up or down, in px per second, for jumping off it
        this.cloudSpeedY = (cloud.y - this.cloudY) * 1000 / delta;

        this.cloudX = cloud.x;
        this.cloudY = cloud.y;

        //  Walked off either end
        if (Math.abs(this.player.x - cloud.x) > cloud.width / 2 + 10)
        {
            this.ridingOn = null;
        }
    }

    createHud ()
    {
        const style = { fontFamily: 'Arial Black', fontSize: '26px', color: '#ffffff', stroke: '#13405a', strokeThickness: 6 };

        this.add.text(400, 30, 'Cloud Platforms', style).setOrigin(0.5).setScrollFactor(0);

        this.demoText = this.add.text(784, 16, 'DEMO: press a key to play', { ...style, fontSize: '16px', strokeThickness: 5 }).setOrigin(1, 0).setScrollFactor(0);

        this.message = this.add.text(400, 280, '', { ...style, fontSize: '32px', align: 'center' }).setOrigin(0.5).setScrollFactor(0);

        this.add.text(400, 576, 'Arrows / WASD to run, Up / W / Space to jump, or click to jump towards the pointer\nRide the clouds to the star', {
            fontFamily: 'Arial', fontSize: '15px', color: '#ffffff', stroke: '#13405a', strokeThickness: 4, align: 'center'
        }).setOrigin(0.5).setScrollFactor(0);
    }

    endDemo ()
    {
        if (this.demo)
        {
            this.demo = false;
            this.demoText.setVisible(false);
        }
    }

    readInput ()
    {
        if (this.demo)
        {
            return this.demoInput();
        }

        const pointer = this.input.activePointer;
        const pointerDx = pointer.isDown ? this.cameras.main.getWorldPoint(pointer.x, pointer.y).x - this.player.x : 0;

        return {
            left: this.cursors.left.isDown || this.keys.A.isDown || pointerDx < -12,
            right: this.cursors.right.isDown || this.keys.D.isDown || pointerDx > 12,
            jump: this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown || pointer.isDown
        };
    }

    demoInput ()
    {
        const [ circle, lift, sling ] = this.clouds;
        const player = this.player;
        const cloud = this.ridingOn;

        //  Which way the lift and the slingshot are heading
        const liftFalling = lift.y > this.demoLiftY;
        const slingReturning = sling.x < this.demoSlingX;

        this.demoLiftY = lift.y;
        this.demoSlingX = sling.x;

        //  Where to stand, when to go, and what to steer for once we're in the air
        let standX = player.x;
        let go = false;
        let jump = true;
        let aim = 0;

        if (cloud === circle)
        {
            //  Jump for the first ledge as the circle swings up past it
            standX = circle.x + 50;
            go = circle.x > 440 && circle.y < 340 && this.cloudSpeedY < 0;
            aim = 700;
        }
        else if (cloud === lift)
        {
            //  Jump for the second ledge near the top of the lift
            standX = lift.x + 50;
            go = lift.y < 200 && this.cloudSpeedY < 0;
            aim = 1100;
        }
        else if (cloud === sling)
        {
            //  Jump for the star's ledge at the far end of the slingshot
            standX = sling.x + 50;
            go = sling.x > 2035;
            aim = 2241;
        }
        else if (!player.body.onFloor())
        {
            //  In the air: steer for whatever we jumped at
            return this.demoSteer(this.demoAim);
        }
        else if (player.body.bottom > 540)
        {
            //  On the ground: wait under the circle and jump on as it comes round low
            standX = circle.x;
            go = circle.y > 455 && Math.abs(player.x - circle.x) < 30;
            aim = circle;
        }
        else if (player.x < 900)
        {
            //  First ledge: jump for the lift on its way down
            standX = 728;
            go = player.x > 720 && liftFalling && lift.y > 300;
            aim = lift;
        }
        else if (player.x < 1500)
        {
            //  Second ledge: step off as the slingshot comes home, and drop onto it
            standX = 1130;
            go = player.x > 1122 && slingReturning && sling.x < 1500;
            jump = false;
            aim = sling;
        }
        else
        {
            //  The star's ledge: walk to the star
            standX = 2241;
        }

        if (go)
        {
            this.demoAim = aim;

            return { ...this.demoSteer(aim), jump };
        }

        return this.demoSteer(standX);
    }

    demoSteer (aim)
    {
        const dx = (typeof aim === 'number' ? aim : aim.x) - this.player.x;

        return { left: dx < -6, right: dx > 6, jump: false };
    }

    update ()
    {
        if (this.finished)
        {
            return;
        }

        const { left, right, jump } = this.readInput();

        if (left)
        {
            this.player.setVelocityX(-160);
            this.player.play('dude-left', true);
        }
        else if (right)
        {
            this.player.setVelocityX(160);
            this.player.play('dude-right', true);
        }
        else
        {
            this.player.setVelocityX(0);
            this.player.play('dude-turn', true);
        }

        if (jump && (this.ridingOn || this.player.body.onFloor()))
        {
            //  Jumping off a rising cloud adds its speed to the jump, or a fast lift would rise straight past your feet
            const lift = this.ridingOn ? Math.min(0, this.cloudSpeedY) : 0;

            this.player.setVelocityY(-360 + lift);
            this.ridingOn = null;
        }
    }

    reachStar ()
    {
        if (this.finished)
        {
            return;
        }

        this.finished = true;

        this.star.setVisible(false);
        this.player.setVelocityX(0).play('dude-turn');
        this.message.setText('You made it!');

        //  Back to the first cloud, wherever it is now
        this.time.delayedCall(2500, () =>
        {
            this.player.setPosition(this.clouds[0].x, this.clouds[0].y - 40);
            this.rideCloud(this.clouds[0]);

            this.star.setVisible(true);
            this.message.setText('');
            this.finished = false;
        });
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
            gravity: { y: 600 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
