//  Player encapsulates the laser cannon: left/right movement, a pooled laser
//  group, firing cooldown, and hit/respawn handling.

export default class Player extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'ship');

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setScale(1.6);
        this.setCollideWorldBounds(true);
        this.setDepth(5);

        this.spawnX = x;
        this.spawnY = y;
        this.speed = 310;
        this.fireCooldown = 260;
        this.nextFireTime = 0;

        this.isRespawning = false;
        this.isEnabled = true;

        //  Pooled laser shots (capped at 3 concurrent bolts for arcade pacing)
        this.bullets = scene.physics.add.group({
            defaultKey: 'playerBullet',
            maxSize: 3
        });

        this.cursors = scene.input.keyboard.createCursorKeys();
        this.wasd = scene.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
        this.fireKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    fire (time)
    {
        const bullet = this.bullets.get(this.x, this.y - 20);

        if (!bullet)
        {
            return;
        }

        bullet.setActive(true).setVisible(true);
        bullet.body.enable = true;
        bullet.setPosition(this.x, this.y - 20);
        bullet.setScale(1.6);
        bullet.setTint(0x55ff77);
        bullet.setVelocity(0, -540);

        this.scene.sound.play('shoot', { volume: 0.35 });
        this.nextFireTime = time + this.fireCooldown;
    }

    disableBullet (bullet)
    {
        bullet.setActive(false).setVisible(false);
        bullet.body.enable = false;
        bullet.setVelocity(0, 0);
    }

    clearBullets ()
    {
        //  Group.children is a native Set in Phaser 4
        this.bullets.children.forEach((bullet) => this.disableBullet(bullet));
    }

    hit (onFinished)
    {
        this.isRespawning = true;
        this.setVisible(false);
        this.body.enable = false;
        this.setVelocityX(0);

        //  Display the classic green cannon explosion sprite while waiting to respawn
        const explode = this.scene.add.image(this.x, this.y, 'explode').setScale(1.7);

        this.scene.time.delayedCall(900, () =>
        {
            explode.destroy();

            if (onFinished)
            {
                onFinished();
            }
        });
    }

    respawn ()
    {
        this.setPosition(this.spawnX, this.spawnY);
        this.setVisible(true);
        this.body.enable = true;
        this.isRespawning = false;
    }

    disable ()
    {
        this.isEnabled = false;
        this.setVelocity(0, 0);
        this.clearBullets();
    }

    preUpdate (time, delta)
    {
        super.preUpdate(time, delta);

        //  Recycle player lasers that travel above the top HUD
        this.bullets.children.forEach((bullet) =>
        {
            if (bullet.active && bullet.y < 32)
            {
                this.disableBullet(bullet);
            }
        });

        if (!this.isEnabled || this.isRespawning || !this.body.enable)
        {
            this.setVelocityX(0);
            return;
        }

        const moveLeft = this.cursors.left.isDown || this.wasd.left.isDown;
        const moveRight = this.cursors.right.isDown || this.wasd.right.isDown;

        if (moveLeft)
        {
            this.setVelocityX(-this.speed);
        }
        else if (moveRight)
        {
            this.setVelocityX(this.speed);
        }
        else
        {
            this.setVelocityX(0);
        }

        if (this.fireKey.isDown && time >= this.nextFireTime)
        {
            this.fire(time);
        }
    }
}
