class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ship', 'assets/sprites/fmship.png');
    }

    create ()
    {
        //  A starfield for a vertical shooter. The Camera never moves,
        //  so the stars are given a speed of their own.
        const sky = this.add.sky([ 0x000000, 0x0a0a2a, 0x1a0a3a ]);

        //  Lots of small dim stars, drifting slowly
        this.far = sky.addStars({ count: 400, layers: 4, speedY: 60, color: 0x8899ff, farAlpha: 0.2 });

        //  A few big bright ones, rushing past
        this.near = sky.addStars({ count: 30, layers: 2, speedY: 500, size: 3, farSize: 2, color: 0xffffff, farColor: 0xffcc66 });

        this.ship = this.add.image(400, 500, 'ship');

        this.input.on('pointermove', pointer =>
        {
            //  Fly faster as the pointer moves up the screen
            const boost = 1 + (600 - pointer.y) / 150;

            this.far.speedY = 60 * boost;
            this.near.speedY = 500 * boost;

            this.ship.x = Phaser.Math.Clamp(pointer.x, 40, 760);
        });

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update ()
    {
        this.text.setText([
            'Move the pointer up to fly faster',
            `Far stars: ${this.far.count} at ${Math.round(this.far.speedY)} pixels per second`,
            `Near stars: ${this.near.count} at ${Math.round(this.near.speedY)} pixels per second`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
