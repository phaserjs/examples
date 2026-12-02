//  Player encapsulates the hero fighter: movement, smooth sprite banking,
//  tiered weapon upgrades, a pooled laser group, and shield health.

export default class Player extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'ship');

        //  Add this custom Sprite to both the Scene display list and Arcade Physics world
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setScale(2);
        this.setDepth(5);
        this.setCollideWorldBounds(true);

        //  Trim the hitbox inside the hull so grazing wingtips feels fair
        this.body.setSize(10, 14);
        this.body.setOffset(3, 5);

        this.play('shipCenter');

        //  Combat and survival state
        this.speed = 290;
        this.shield = 3;
        this.maxShield = 4;
        this.weaponLevel = 1;
        this.maxWeaponLevel = 3;

        this.bankAmount = 0;
        this.nextFireTime = 0;
        this.invulnerableUntil = 0;
        this.isAlive = true;

        //  Pooled player laser bolts (reused instead of creating/destroying each shot)
        this.bullets = scene.physics.add.group({
            defaultKey: 'laserBolts',
            maxSize: 45
        });

        //  Bind both Arrow keys and WASD + Space
        this.cursors = scene.input.keyboard.createCursorKeys();
        this.wasd = scene.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });
        this.fireKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    upgradeWeapon ()
    {
        if (this.weaponLevel < this.maxWeaponLevel)
        {
            this.weaponLevel++;
            return true;
        }

        return false;
    }

    repairShield ()
    {
        if (this.shield < this.maxShield)
        {
            this.shield++;
            return true;
        }

        return false;
    }

    takeDamage (time)
    {
        //  Ignore hits while dead or during post-hit invulnerability frames
        if (!this.isAlive || time < this.invulnerableUntil)
        {
            return false;
        }

        this.shield--;

        //  Taking a hit steps the weapon down one tier
        if (this.weaponLevel > 1)
        {
            this.weaponLevel--;
        }

        if (this.shield <= 0)
        {
            this.kill();
        }
        else
        {
            this.invulnerableUntil = time + 1800;
        }

        return true;
    }

    kill ()
    {
        this.isAlive = false;
        this.setVisible(false);
        this.body.enable = false;
        this.setVelocity(0, 0);
    }

    disableBullet (bullet)
    {
        bullet.setActive(false).setVisible(false);
        bullet.body.enable = false;
        bullet.setVelocity(0, 0);
    }

    fire (time)
    {
        const y = this.y - 24;

        if (this.weaponLevel === 1)
        {
            //  Single center laser
            this.spawnBolt(this.x, y, 0, -560);
        }
        else if (this.weaponLevel === 2)
        {
            //  Twin wing cannons
            this.spawnBolt(this.x - 10, y, 0, -580);
            this.spawnBolt(this.x + 10, y, 0, -580);
        }
        else
        {
            //  Triple spread fan
            this.spawnBolt(this.x, y - 4, 0, -600);
            this.spawnBolt(this.x - 12, y + 2, -95, -570);
            this.spawnBolt(this.x + 12, y + 2, 95, -570);
        }

        this.scene.sound.play('laser', { volume: 0.25 });
        this.nextFireTime = time + (this.weaponLevel >= 3 ? 145 : 175);
    }

    spawnBolt (x, y, vx, vy)
    {
        const bolt = this.bullets.get(x, y);

        if (!bolt)
        {
            return;
        }

        bolt.setActive(true).setVisible(true);
        bolt.body.enable = true;
        bolt.setPosition(x, y);
        bolt.setScale(2).setDepth(3);
        bolt.body.setSize(6, 12);
        bolt.body.setOffset(5, 2);
        bolt.play('playerBolt');
        bolt.setVelocity(vx, vy);
    }

    updateBanking (vx)
    {
        //  Interpolate bank angle smoothly so the ship tilts progressively as you strafe
        const targetBank = vx < 0 ? -1 : (vx > 0 ? 1 : 0);
        this.bankAmount = Phaser.Math.Linear(this.bankAmount, targetBank, 0.2);

        let animKey = 'shipCenter';

        if (this.bankAmount < -0.6)
        {
            animKey = 'shipHardLeft';
        }
        else if (this.bankAmount < -0.2)
        {
            animKey = 'shipLeft';
        }
        else if (this.bankAmount > 0.6)
        {
            animKey = 'shipHardRight';
        }
        else if (this.bankAmount > 0.2)
        {
            animKey = 'shipRight';
        }

        if (this.anims.currentAnim?.key !== animKey)
        {
            this.play(animKey);
        }
    }

    preUpdate (time, delta)
    {
        super.preUpdate(time, delta);

        //  Recycle player bolts that have flown past the screen edges
        //  Note: Group.children is a native Set in Phaser 4
        this.bullets.children.forEach((bolt) =>
        {
            if (bolt.active && (bolt.y < -20 || bolt.x < -20 || bolt.x > 532))
            {
                this.disableBullet(bolt);
            }
        });

        if (!this.isAlive)
        {
            return;
        }

        //  8-directional movement with normalized diagonal speed
        let vx = 0;
        let vy = 0;

        if (this.cursors.left.isDown || this.wasd.left.isDown)
        {
            vx = -this.speed;
        }
        else if (this.cursors.right.isDown || this.wasd.right.isDown)
        {
            vx = this.speed;
        }

        if (this.cursors.up.isDown || this.wasd.up.isDown)
        {
            vy = -this.speed;
        }
        else if (this.cursors.down.isDown || this.wasd.down.isDown)
        {
            vy = this.speed;
        }

        if (vx !== 0 && vy !== 0)
        {
            vx *= 0.7071;
            vy *= 0.7071;
        }

        this.setVelocity(vx, vy);
        this.updateBanking(vx);

        //  Continuous firing while Space is held
        if (this.fireKey.isDown && time >= this.nextFireTime)
        {
            this.fire(time);
        }

        //  Flash transparency during invulnerability frames
        if (time < this.invulnerableUntil)
        {
            this.setAlpha(Math.floor(time / 80) % 2 === 0 ? 0.35 : 1);
        }
        else if (this.alpha !== 1)
        {
            this.setAlpha(1);
        }
    }
}
