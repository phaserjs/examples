class Example extends Phaser.Scene
{
    graphics;

    create ()
    {
        //  One Graphics object, drawn again every frame.
        //  Every ellipse in it is a single quad, however big or thin it is.
        this.graphics = this.add.graphics();

        this.add.text(16, 16, 'fillEllipse and strokeEllipse', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const graphics = this.graphics;
        const colors = [ 0xff0066, 0xffcc00, 0x33ccff, 0x3ddc84 ];

        graphics.clear();

        //  An atom. Each orbit is a stroked ellipse, turned about the middle.
        graphics.save();
        graphics.translateCanvas(260, 310);

        for (let i = 0; i < 4; i++)
        {
            graphics.save();
            graphics.rotateCanvas(i * Math.PI / 4 + time * 0.0002);

            graphics.lineStyle(3, colors[i], 0.8);
            graphics.strokeEllipse(0, 0, 440, 130);

            //  The electron goes round the same ellipse
            const angle = time * 0.002 * (1 + i * 0.3) + i * 2;

            graphics.fillStyle(0xffffff, 1);
            graphics.fillCircle(Math.cos(angle) * 220, Math.sin(angle) * 65, 7);

            graphics.restore();
        }

        //  The nucleus is a pile of see-through ellipses
        for (let i = 0; i < 6; i++)
        {
            const pulse = 1 + Math.sin(time * 0.004 + i) * 0.12;

            graphics.fillStyle(0xaa66ff, 0.25);
            graphics.fillEllipse(0, 0, (30 + i * 10) * pulse, (50 - i * 5) * pulse);
        }

        graphics.restore();

        //  Three balls. Each squashes into an ellipse as it lands, and has
        //  a flat ellipse for a shadow, which fades as the ball rises.
        graphics.lineStyle(2, 0x3a4560, 1);
        graphics.lineBetween(500, 500, 780, 500);

        for (let i = 0; i < 3; i++)
        {
            const x = 550 + i * 90;
            const radius = 26 + i * 6;
            const height = Math.abs(Math.sin(time * 0.003 + i * 0.9)) * (300 - i * 50);
            const squash = 1 - 0.35 * Math.max(0, 1 - height / 40);

            graphics.fillStyle(0x000000, 0.45 - height / 900);
            graphics.fillEllipse(x, 502, radius * (2.4 - height / 250), 12 - height / 40);

            graphics.fillGradientStyle(0xffffff, colors[i], colors[i], colors[i], 1);
            graphics.fillEllipse(x, 500 - height - radius * squash, radius * 2 / squash, radius * 2 * squash);
        }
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
