class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('bullet', 'assets/sprites/bullet.png');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 30, 'Container getWorldTransformMatrix() — Firing From Nested Turret', {
            fontFamily: 'Arial',
            fontSize: '20px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Parent ship Container
        const hull = this.add.rectangle(0, 0, 120, 64, 0x2c5282).setStrokeStyle(3, 0x63b3ed);
        const cockpit = this.add.circle(26, 0, 16, 0x90cdf4);

        //  Child turret Container mounted inside the ship Container
        const base = this.add.circle(0, 0, 18, 0x4a5568).setStrokeStyle(2, 0xe2e8f0);
        const barrel = this.add.rectangle(24, 0, 44, 12, 0xf6ad55).setStrokeStyle(2, 0xffffff);
        //  Invisible marker right at the tip of the barrel
        this.muzzle = this.add.circle(48, 0, 4, 0xff5555);

        this.turret = this.add.container(-14, 0, [ barrel, base, this.muzzle ]);
        this.ship = this.add.container(400, 310, [ hull, cockpit, this.turret ]);

        this.bullets = [];
        this.worldMatrix = new Phaser.GameObjects.Components.TransformMatrix();
        this.muzzleWorld = new Phaser.Math.Vector2();

        //  Fire periodically from the exact world position of the nested muzzle!
        this.time.addEvent({
            delay: 240,
            loop: true,
            callback: () => this.fireFromMuzzle()
        });

        this.add.text(400, 560, 'muzzle.getWorldTransformMatrix() gives exact world (x, y) & rotation even inside nested Containers', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#aaddff'
        }).setOrigin(0.5);
    }

    fireFromMuzzle ()
    {
        //  Compute the muzzle's true world transform across both parent Containers
        this.muzzle.getWorldTransformMatrix(this.worldMatrix);
        this.worldMatrix.transformPoint(0, 0, this.muzzleWorld);
        const worldAngle = this.worldMatrix.rotation;

        const b = this.add.sprite(this.muzzleWorld.x, this.muzzleWorld.y, 'bullet')
            .setScale(1.8)
            .setTint(0xffee55)
            .setRotation(worldAngle + Math.PI / 2);

        this.bullets.push({
            sprite: b,
            vx: Math.cos(worldAngle) * 340,
            vy: Math.sin(worldAngle) * 340
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Orbit and rotate the parent ship while spinning the nested turret independently
        this.ship.x = 400 + Math.cos(time * 0.0012) * 140;
        this.ship.y = 310 + Math.sin(time * 0.0018) * 90;
        this.ship.rotation = Math.sin(time * 0.001) * 0.7;
        this.turret.rotation += 2.2 * dt;

        for (let i = this.bullets.length - 1; i >= 0; i--)
        {
            const b = this.bullets[i];
            b.sprite.x += b.vx * dt;
            b.sprite.y += b.vy * dt;

            if (b.sprite.x < -20 || b.sprite.x > 820 || b.sprite.y < -20 || b.sprite.y > 620)
            {
                b.sprite.destroy();
                this.bullets.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
