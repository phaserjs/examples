class Example extends Phaser.Scene
{
    create ()
    {
        const graphics = this.add.graphics();
        const colors = [ 0xff0066, 0xff9933, 0xffdd33, 0x66ff66, 0x33ccff, 0xaa66ff ];

        //  30 rings, drawn once. Each is one and a half times the size of the one inside it.
        //  The smallest has a radius of 0.02 pixels. The largest, 1500.
        for (let i = -10; i < 20; i++)
        {
            const radius = Math.pow(1.5, i);
            const color = colors[(i + 12) % 6];

            graphics.lineStyle(radius * 0.16, color, 1);
            graphics.strokeCircle(0, 0, radius);

            //  A moon on each ring, a sixth of a turn round from the last
            const angle = i * Math.PI / 3;

            graphics.fillStyle(0xffffff, 1);
            graphics.fillCircle(Math.cos(angle) * radius, Math.sin(angle) * radius, radius * 0.14);

            graphics.fillStyle(color, 1);
            graphics.fillCircle(Math.cos(angle) * radius, Math.sin(angle) * radius, radius * 0.08);
        }

        this.cameras.main.centerOn(0, 0);

        //  The text has a camera of its own, which stays still
        const text = this.add.text(16, 16, 'One Graphics, drawn once. Only the camera moves.', { font: '16px Courier', fill: '#ffffff' });

        this.cameras.main.ignore(text);
        this.cameras.add(0, 0, 800, 600).ignore(graphics);
    }

    update (time)
    {
        //  The colors repeat every 6 rings, so zooming in by 6 rings brings you back to where you began
        const t = (time % 12000) / 12000;
        const camera = this.cameras.main;

        camera.setZoom(Math.pow(1.5, 6 * t));
        camera.setRotation(t * Math.PI * 2);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#12151f',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
