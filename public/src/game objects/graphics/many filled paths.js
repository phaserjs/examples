class Example extends Phaser.Scene
{
    create ()
    {
        //  400 leaves, each a filled path of 48 points, drawn once.
        //
        //  A filled path is cut into triangles to draw it. The triangles are
        //  kept, and used again every frame, for as long as the points stay
        //  where they are. Moving, turning and scaling the Graphics object
        //  doesn't change them, and neither does its alpha. They are only
        //  made again if the path is drawn at more than twice the size.
        const graphics = this.add.graphics();

        const rnd = new Phaser.Math.RandomDataGenerator([ 'leaves' ]);
        const colors = [ 0x2d6a4f, 0x40916c, 0x52b788, 0x74c69d, 0x95d5b2, 0xd8f3dc, 0xe9c46a, 0xf4a261 ];

        for (let i = 0; i < 400; i++)
        {
            const x = rnd.between(-900, 900);
            const y = rnd.between(-900, 900);
            const length = rnd.between(40, 90);
            const width = length * rnd.realInRange(0.25, 0.45);
            const turn = rnd.rotation();
            const cos = Math.cos(turn);
            const sin = Math.sin(turn);

            const points = [];

            for (let p = 0; p < 48; p++)
            {
                const t = p / 48 * Math.PI * 2;

                //  A leaf: pointed at both ends, with a wavy edge.
                const along = Math.cos(t) * length;
                const across = Math.pow(Math.abs(Math.sin(t)), 1.6) * Math.sign(Math.sin(t)) * width * (1 + Math.sin(t * 9) * 0.12);

                points.push({ x: x + along * cos - across * sin, y: y + along * sin + across * cos });
            }

            graphics.fillStyle(rnd.pick(colors), 0.9);
            graphics.fillPoints(points, true);

            //  The vein down the middle
            graphics.lineStyle(2, 0x1b4332, 0.6);
            graphics.lineBetween(x - length * cos, y - length * sin, x + length * cos, y + length * sin);
        }

        graphics.setPosition(400, 300);

        this.tweens.add({
            targets: graphics,
            rotation: Math.PI * 2,
            duration: 40000,
            repeat: -1
        });

        this.tweens.add({
            targets: graphics,
            scale: { from: 0.45, to: 1.6 },
            duration: 7000,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });

        this.add.rectangle(400, 24, 800, 48, 0x000000, 0.6);
        this.add.text(16, 15, '400 filled paths of 48 points, which keep their triangles between frames', { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#081c15',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
