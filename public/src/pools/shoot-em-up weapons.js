//  A bullet is freed once its centre leaves this area: the screen plus a 64 pixel margin
const BULLET_BOUNDS = new Phaser.Geom.Rectangle(-64, -64, 928, 728);

//  Every weapon fires these. The Weapon's Arcade Physics Group makes them as they're needed.
class Bullet extends Phaser.Physics.Arcade.Image
{
    constructor (scene, x, y, key, frame)
    {
        super(scene, x, y, key, frame);

        //  Rotate to face the way it's moving, as it moves
        this.tracking = false;

        //  How much the scale grows per second (0 = it doesn't)
        this.scaleSpeed = 0;
    }

    fire (x, y, angle, speed, gx = 0, gy = 0)
    {
        this.setScale(1);
        this.setAngle(angle);

        this.enableBody(true, x, y, true, true);

        this.scene.physics.velocityFromAngle(angle, speed, this.body.velocity);

        //  Gravity for this bullet alone: it bends the shot as it travels
        this.setGravity(gx, gy);
    }

    kill ()
    {
        this.disableBody(true, true);
    }

    update (time, delta)
    {
        if (this.tracking)
        {
            this.setRotation(this.body.velocity.angle());
        }

        if (this.scaleSpeed > 0)
        {
            this.setScale(this.scale + this.scaleSpeed * delta / 1000);
        }

        if (!BULLET_BOUNDS.contains(this.x, this.y))
        {
            this.kill();
        }
    }
}

//  A Weapon owns a pool of Bullets and decides when, and where, to fire them.
//  On its own it fires one bullet straight ahead: Single Bullet, Beam and Scale Bullet need nothing more.
class Weapon
{
    constructor (scene, config)
    {
        this.name = config.name;
        this.speed = config.speed;
        this.rate = config.rate;
        this.nextFire = 0;

        this.bullets = scene.physics.add.group({
            classType: Bullet,
            defaultKey: config.key,
            maxSize: config.size,
            runChildUpdate: true,
            createCallback: (bullet) =>
            {
                bullet.tracking = config.tracking || false;
                bullet.scaleSpeed = config.scaleSpeed || 0;
            }
        });
    }

    fire (source, time)
    {
        if (time < this.nextFire)
        {
            return;
        }

        this.shoot(source.x + 20, source.y);

        this.nextFire = time + this.rate;
    }

    shoot (x, y)
    {
        this.spawn(x, y, 0);
    }

    spawn (x, y, angle, gx = 0, gy = 0)
    {
        //  The first inactive bullet, or a new one if the pool isn't full yet, or null
        const bullet = this.bullets.get();

        if (bullet)
        {
            bullet.fire(x, y, angle, this.speed, gx, gy);
        }
    }
}

class FrontAndBack extends Weapon
{
    shoot (x, y)
    {
        this.spawn(x, y, 0);
        this.spawn(x, y, 180);
    }
}

class ThreeWay extends Weapon
{
    shoot (x, y)
    {
        this.spawn(x, y, 270);
        this.spawn(x, y, 0);
        this.spawn(x, y, 90);
    }
}

class EightWay extends Weapon
{
    shoot (x, y)
    {
        for (let angle = 0; angle < 360; angle += 45)
        {
            this.spawn(x - 20, y, angle);
        }
    }
}

class ScatterShot extends Weapon
{
    shoot (x, y)
    {
        this.spawn(x, y + Phaser.Math.Between(-10, 10), 0);
    }
}

class SplitShot extends Weapon
{
    shoot (x, y)
    {
        this.spawn(x, y, 0, 0, -500);
        this.spawn(x, y, 0, 0, 0);
        this.spawn(x, y, 0, 0, 500);
    }
}

class Pattern extends Weapon
{
    constructor (scene, config)
    {
        super(scene, config);

        //  -800 up to 600, then 800 down to -600: a wave of vertical gravity, 16 steps long
        this.pattern = Phaser.Utils.Array.NumberArrayStep(-800, 800, 200);
        this.pattern = this.pattern.concat(Phaser.Utils.Array.NumberArrayStep(800, -800, -200));

        this.patternIndex = 0;
    }

    shoot (x, y)
    {
        this.spawn(x, y, 0, 0, this.pattern[this.patternIndex]);

        this.patternIndex = (this.patternIndex + 1) % this.pattern.length;
    }
}

class Rockets extends Weapon
{
    shoot (x, y)
    {
        this.spawn(x, y, 0, 0, -700);
        this.spawn(x, y, 0, 0, 700);
    }
}

//  A Combo has no bullets of its own: it pulls the trigger of every weapon it holds
class Combo
{
    constructor (name, weapons)
    {
        this.name = name;
        this.weapons = weapons;
    }

    fire (source, time)
    {
        this.weapons.forEach((weapon) => weapon.fire(source, time));
    }
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('space', 'assets/skies/deep-space.jpg');
        this.load.image('stars', 'assets/skies/starfield.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('boom', 'assets/sprites/shmup-boom.png');

        for (let i = 1; i <= 11; i++)
        {
            this.load.image(`bullet${i}`, `assets/sprites/bullets/bullet${i}.png`);
        }
    }

    create ()
    {
        this.space = this.add.tileSprite(400, 300, 800, 600, 'space').setTint(0x8090b0);
        this.stars = this.add.tileSprite(400, 300, 800, 600, 'stars').setBlendMode(Phaser.BlendModes.ADD);

        const single = new Weapon(this, { name: 'Single Bullet', key: 'bullet5', speed: 600, rate: 100, size: 24 });
        const threeWay = new ThreeWay(this, { name: 'Three Way', key: 'bullet7', speed: 600, rate: 100, size: 64 });
        const pattern = new Pattern(this, { name: 'Pattern', key: 'bullet4', speed: 600, rate: 40, size: 48 });
        const rockets = new Rockets(this, { name: 'Rockets', key: 'bullet10', speed: 400, rate: 250, size: 16, tracking: true });

        this.weapons = [
            single,
            new FrontAndBack(this, { name: 'Front and Back', key: 'bullet5', speed: 600, rate: 100, size: 32 }),
            threeWay,
            new EightWay(this, { name: 'Eight Way', key: 'bullet5', speed: 600, rate: 100, size: 96 }),
            new ScatterShot(this, { name: 'Scatter Shot', key: 'bullet5', speed: 600, rate: 40, size: 48 }),
            new Weapon(this, { name: 'Beam', key: 'bullet11', speed: 1000, rate: 45, size: 32 }),
            new SplitShot(this, { name: 'Split Shot', key: 'bullet8', speed: 700, rate: 40, size: 96 }),
            pattern,
            rockets,
            new Weapon(this, { name: 'Scale Bullet', key: 'bullet9', speed: 800, rate: 100, size: 16, scaleSpeed: 3 }),
            new Combo('Combo One', [ single, rockets ]),
            new Combo('Combo Two', [ pattern, threeWay, rockets ])
        ];

        this.currentWeapon = 0;

        this.ship = this.physics.add.image(160, 300, 'ship').setDepth(2);
        this.ship.setCollideWorldBounds(true);

        //  Something to shoot at, from a pool of its own
        this.baddies = this.physics.add.group({ defaultKey: 'baddie', maxSize: 16 });
        this.booms = this.add.particles(0, 0, 'boom', {
            lifespan: 400,
            scale: { start: 0.5, end: 2 },
            alpha: { start: 1, end: 0 },
            emitting: false
        }).setDepth(1);

        for (let i = 0; i < 6; i++)
        {
            this.launchBaddie(Phaser.Math.Between(440, 800));
        }

        this.time.addEvent({ delay: 450, loop: true, callback: () => this.launchBaddie(840) });

        //  One overlap check for every pool of bullets against the baddies
        const pools = this.weapons.filter((weapon) => weapon instanceof Weapon).map((weapon) => weapon.bullets);

        this.physics.add.overlap(pools, this.baddies, (bullet, baddie) => this.hitBaddie(bullet, baddie));

        this.hits = 0;

        const style = { fontFamily: 'Arial', fontSize: '16px', color: '#ffffff', stroke: '#000000', strokeThickness: 3 };

        this.add.text(400, 28, 'Shoot-em-up Weapons', { ...style, fontSize: '24px', fontStyle: 'bold', strokeThickness: 4 }).setOrigin(0.5).setDepth(3);
        this.weaponText = this.add.text(16, 470, '', { ...style, fontSize: '20px', fontStyle: 'bold' }).setDepth(3);
        this.poolText = this.add.text(16, 498, '', { ...style, color: '#9fd3ff' }).setDepth(3);
        this.hitText = this.add.text(784, 474, '', style).setOrigin(1, 0).setDepth(3);
        this.add.text(400, 572, 'Arrows / WASD: fly     Q / E or click: change weapon     Fire is automatic', { ...style, fontSize: '15px', color: '#cccccc' }).setOrigin(0.5).setDepth(3);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.input.keyboard.on('keydown-E', () => this.changeWeapon(1));
        this.input.keyboard.on('keydown-Q', () => this.changeWeapon(-1));
        this.input.on('pointerdown', () => this.changeWeapon(1));

        //  Fly and switch weapons by itself, until the player takes over
        this.demo = true;
        this.input.keyboard.on('keydown', () =>
        {
            this.demo = false;
        });
        this.input.on('pointerdown', () =>
        {
            this.demo = false;
        });

        this.time.addEvent({
            delay: 2200,
            loop: true,
            callback: () =>
            {
                if (this.demo)
                {
                    this.changeWeapon(1);
                }
            }
        });
    }

    changeWeapon (step)
    {
        this.currentWeapon = Phaser.Math.Wrap(this.currentWeapon + step, 0, this.weapons.length);
    }

    launchBaddie (x)
    {
        const baddie = this.baddies.get();

        if (baddie)
        {
            baddie.enableBody(true, x, Phaser.Math.Between(70, 470), true, true);
            baddie.setVelocity(Phaser.Math.Between(-200, -110), Phaser.Math.Between(-30, 30));
        }
    }

    hitBaddie (bullet, baddie)
    {
        bullet.kill();
        baddie.disableBody(true, true);

        this.booms.explode(1, baddie.x, baddie.y);

        this.hits++;
    }

    update (time, delta)
    {
        this.space.tilePositionX += 0.02 * delta;
        this.stars.tilePositionX += 0.06 * delta;

        const speed = 300;
        const ship = this.ship;

        if (this.demo)
        {
            //  Ease towards a point that drifts on a slow figure of eight
            const tx = 170 + Math.sin(time * 0.0006) * 90;
            const ty = 290 + Math.sin(time * 0.0012) * 170;

            ship.setVelocity((tx - ship.x) * 4, (ty - ship.y) * 4);
        }
        else
        {
            ship.setVelocity(0);

            if (this.cursors.left.isDown || this.wasd.A.isDown)
            {
                ship.setVelocityX(-speed);
            }
            else if (this.cursors.right.isDown || this.wasd.D.isDown)
            {
                ship.setVelocityX(speed);
            }

            if (this.cursors.up.isDown || this.wasd.W.isDown)
            {
                ship.setVelocityY(-speed);
            }
            else if (this.cursors.down.isDown || this.wasd.S.isDown)
            {
                ship.setVelocityY(speed);
            }
        }

        const weapon = this.weapons[this.currentWeapon];

        weapon.fire(ship, time);

        //  Free any baddie that has flown off the screen
        this.baddies.children.forEach((baddie) =>
        {
            if (baddie.active && !BULLET_BOUNDS.contains(baddie.x, baddie.y))
            {
                baddie.disableBody(true, true);
            }
        });

        const firing = (weapon instanceof Combo) ? weapon.weapons : [ weapon ];

        this.weaponText.setText(`${this.currentWeapon + 1} / ${this.weapons.length}   ${weapon.name}`);
        this.poolText.setText(firing.map((gun) => `${gun.name}:  in flight ${gun.bullets.countActive()},  made ${gun.bullets.getLength()} of ${gun.bullets.maxSize}`));
        this.hitText.setText(`Hits: ${this.hits}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    pixelArt: true,
    physics: {
        default: 'arcade'
    },
    scene: Example
};

const game = new Phaser.Game(config);
