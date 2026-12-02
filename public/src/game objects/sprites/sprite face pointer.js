class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.image('arrow', 'assets/sprites/arrow.png');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 34, 'Sprite Smoothly Facing Pointer (Angle.RotateTo)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Create a ring of ships that smoothly turn to face the target
        this.ships = [];

        for (let i = 0; i < 8; i++)
        {
            const a = (i / 8) * Math.PI * 2;
            const x = 400 + Math.cos(a) * 190;
            const y = 310 + Math.sin(a) * 150;

            const ship = this.add.sprite(x, y, 'ship').setScale(1.4);
            this.ships.push(ship);
        }

        //  Center turret arrow rotates slightly slower to contrast turn speeds
        this.turret = this.add.sprite(400, 310, 'arrow').setScale(1.2);

        this.reticle = this.add.graphics();
        this.target = new Phaser.Math.Vector2(560, 220);
        this.usePointer = false;

        this.input.on('pointermove', (pointer) =>
        {
            this.usePointer = true;
            this.target.set(pointer.x, pointer.y);
        });

        this.add.text(400, 560, 'Move pointer anywhere — ships smoothly turn with Phaser.Math.Angle.RotateTo()', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ddff'
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        if (!this.usePointer)
        {
            this.target.x = 400 + Math.cos(time * 0.0016) * 280;
            this.target.y = 310 + Math.sin(time * 0.0023) * 180;
        }

        const step = 0.006 * delta;

        for (const ship of this.ships)
        {
            const desired = Phaser.Math.Angle.Between(ship.x, ship.y, this.target.x, this.target.y);
            ship.rotation = Phaser.Math.Angle.RotateTo(ship.rotation, desired, step);
        }

        const turretAngle = Phaser.Math.Angle.Between(this.turret.x, this.turret.y, this.target.x, this.target.y);
        this.turret.rotation = Phaser.Math.Angle.RotateTo(this.turret.rotation, turretAngle, step * 0.6);

        //  Draw target crosshair
        this.reticle.clear();
        this.reticle.lineStyle(2, 0x44ffcc, 0.9);
        this.reticle.strokeCircle(this.target.x, this.target.y, 14);
        this.reticle.lineBetween(this.target.x - 20, this.target.y, this.target.x + 20, this.target.y);
        this.reticle.lineBetween(this.target.x, this.target.y - 20, this.target.x, this.target.y + 20);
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
