class Example extends Phaser.Scene
{
    create ()
    {
        //  3D stars fly out from a point on the Sky, growing and brightening as they near.
        //  Move the pointer to move that point. Hold the pointer down to go faster.
        const sky = this.add.sky([ 0x000000, 0x05051a ]);

        this.stars = sky.addStars({
            is3D: true,
            count: 600,
            speedZ: 0.3,
            size: 4,
            farSize: 1,
            color: 0xffffff,
            farColor: 0x6688ff,
            farAlpha: 0.4
        });

        //  The point the stars come from, from 0 to 1 across the Sky. It starts in the middle.
        this.input.on('pointermove', pointer =>
        {
            this.stars.originX = Phaser.Math.Clamp(pointer.x / 800, 0, 1);
            this.stars.originY = Phaser.Math.Clamp(pointer.y / 600, 0, 1);
        });

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update ()
    {
        const pointer = this.input.activePointer;
        const stars = this.stars;

        stars.speedZ = Phaser.Math.Linear(stars.speedZ, pointer.isDown ? 1.5 : 0.3, 0.05);

        this.text.setText([
            'Move the pointer to steer. Hold it down for warp speed',
            `origin: ${stars.originX.toFixed(2)}, ${stars.originY.toFixed(2)}   speedZ: ${stars.speedZ.toFixed(2)}`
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
