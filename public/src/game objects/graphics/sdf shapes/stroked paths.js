class Example extends Phaser.Scene
{
    graphics;

    create ()
    {
        //  Stripes to show through the paths
        const stripes = this.add.graphics();

        for (let i = 0; i < 20; i++)
        {
            stripes.fillStyle((i % 2) ? 0x1c2233 : 0x283048, 1);
            stripes.fillRect(i * 40, 0, 40, 600);
        }

        //  One Graphics object, drawn again every frame.
        //  Each line of a path is a single quad, and the joins are drawn by the shader.
        this.graphics = this.add.graphics();

        this.add.text(16, 16, 'Stroked paths: pointed joins, and no overlaps where you can see through', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const graphics = this.graphics;

        graphics.clear();

        //  A star which turns. Its points stay sharp, and its line is one even
        //  shade, because no pixel is drawn by two lines.
        const star = [];
        const turn = time * 0.0004;

        for (let i = 0; i < 14; i++)
        {
            const radius = (i % 2) ? 60 : 130 + Math.sin(time * 0.002) * 20;
            const angle = turn + i * Math.PI / 7;

            star.push({ x: 180 + Math.cos(angle) * radius, y: 230 + Math.sin(angle) * radius });
        }

        graphics.lineStyle(18, 0xff0066, 0.5);
        graphics.strokePoints(star, true, true);

        //  A thick curve. It is 120 short lines, and looks like one.
        graphics.lineStyle(34, 0x33ccff, 0.5);
        graphics.beginPath();

        for (let i = 0; i <= 120; i++)
        {
            const x = 380 + i * 3.3;
            const y = 170 + Math.sin(i * 0.09 + time * 0.002) * 70 * Math.sin(i * 0.026);

            if (i === 0)
            {
                graphics.moveTo(x, y);
            }
            else
            {
                graphics.lineTo(x, y);
            }
        }

        graphics.strokePath();

        //  Triangles, from fat to thin. The join at a sharp corner is a long point.
        for (let i = 0; i < 4; i++)
        {
            const squeeze = 0.5 + 0.5 * Math.sin(time * 0.001 + i * 0.6);
            const x = 420 + i * 95;

            graphics.lineStyle(8 - i * 2 + 1, 0xffcc00, 1);
            graphics.strokeTriangle(x - 10 - 30 * squeeze, 380, x + 10 + 30 * squeeze, 380, x, 290);
        }

        //  A graph, 2 pixels wide, with a wide line you can see through behind it
        const graph = [];

        for (let i = 0; i <= 38; i++)
        {
            const noise = Math.sin(i * 12.9898 + Math.floor(time * 0.004 + i) * 78.233) * 43758.5453;

            graph.push({ x: 20 + i * 20, y: 500 + (noise - Math.floor(noise) - 0.5) * 110 });
        }

        graphics.lineStyle(14, 0x3ddc84, 0.3);
        graphics.strokePoints(graph);

        graphics.lineStyle(2, 0x3ddc84, 1);
        graphics.strokePoints(graph);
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
