class OrbitDrone extends Phaser.GameObjects.Sprite
{
    constructor (scene, centerX, centerY, radius, speed, angleOffset, texture)
    {
        super(scene, centerX, centerY, texture);

        this.centerX = centerX;
        this.centerY = centerY;
        this.radius = radius;
        this.speed = speed;
        this.orbitAngle = angleOffset;

        this.setScale(1.4);

        //  Register with the Scene's DisplayList and UpdateList so preUpdate runs automatically
        scene.add.existing(this);
    }

    preUpdate (time, delta)
    {
        //  Always call super.preUpdate so Sprite animations continue to run
        super.preUpdate(time, delta);

        this.orbitAngle += this.speed * (delta / 1000);

        this.x = this.centerX + Math.cos(this.orbitAngle) * this.radius;
        this.y = this.centerY + Math.sin(this.orbitAngle) * this.radius;

        //  Point tangent to the orbit path
        this.rotation = this.orbitAngle + Math.PI / 2;
    }
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Custom Sprite Subclass with preUpdate()', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Draw orbital rings
        const rings = this.add.graphics();
        rings.lineStyle(1, 0x4488cc, 0.35);
        rings.strokeCircle(400, 315, 100);
        rings.strokeCircle(400, 315, 165);
        rings.strokeCircle(400, 315, 225);

        this.add.sprite(400, 315, 'star').setScale(0.7);

        //  Spawn self-updating OrbitDrone sprites — no Scene update() loop needed!
        const configs = [
            { radius: 100, speed: 1.9, count: 3, tint: 0x66eeff },
            { radius: 165, speed: -1.25, count: 5, tint: 0xffcc44 },
            { radius: 225, speed: 0.85, count: 7, tint: 0xff66aa }
        ];

        for (const ring of configs)
        {
            for (let i = 0; i < ring.count; i++)
            {
                const angle = (i / ring.count) * Math.PI * 2;
                const drone = new OrbitDrone(this, 400, 315, ring.radius, ring.speed, angle, 'ship');
                drone.setTint(ring.tint);
            }
        }

        this.add.text(400, 565, 'Each OrbitDrone updates itself inside preUpdate(time, delta) — Scene has no update()', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ccff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
