class Example extends Phaser.Scene
{
    graphics;

    create ()
    {
        this.graphics = this.add.graphics();

        this.add.text(16, 16, 'A gradient runs across the whole of a shape', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const graphics = this.graphics;
        const t = time / 8000;

        graphics.clear();

        //  A fill gradient takes a color for each corner: top-left, top-right, bottom-left, bottom-right
        for (let i = 0; i < 5; i++)
        {
            const h = t + i * 0.11;

            graphics.fillGradientStyle(this.hue(h), this.hue(h + 0.1), this.hue(h + 0.3), this.hue(h + 0.45), 1);
            graphics.fillCircle(100 + i * 150, 140, 62);
        }

        //  Light at the top, dark at the bottom
        for (let i = 0; i < 3; i++)
        {
            const top = this.hue(t + 0.5 + i * 0.17, 0.7, 1);
            const bottom = this.hue(t + 0.62 + i * 0.17, 0.9, 0.35);

            graphics.fillGradientStyle(top, top, bottom, bottom, 1);
            graphics.fillRoundedRect(40 + i * 250, 240, 220, 130, 32);
        }

        //  The alpha can change across the shape, too. These fade to nothing at the bottom.
        for (let i = 0; i < 3; i++)
        {
            const color = this.hue(t + 0.2 + i * 0.3);

            graphics.fillGradientStyle(color, color, color, color, 1, 1, 0, 0);
            graphics.fillCircle(620 + i * 60, 490, 50);
        }

        //  A line gradient works in the same way, on anything you stroke
        graphics.lineGradientStyle(14, this.hue(t), this.hue(t + 0.25), this.hue(t + 0.75), this.hue(t + 0.5), 1);
        graphics.strokeCircle(100, 490, 56);
        graphics.strokeRoundedRect(200, 434, 200, 112, 40);

        graphics.lineGradientStyle(8, this.hue(t + 0.6), this.hue(t + 0.9), this.hue(t + 0.6), this.hue(t + 0.9), 1);
        graphics.lineBetween(440, 440, 540, 540);
        graphics.lineBetween(440, 540, 540, 440);
    }

    hue (h, s = 0.85, v = 1)
    {
        return Phaser.Display.Color.HSVToRGB(h - Math.floor(h), s, v).color;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#1c2333',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
