class Example extends Phaser.Scene
{
    graphics;
    percent;

    create ()
    {
        //  Everything here is one Graphics object, drawn again every frame.
        //  Every arc and every slice in it is a single quad.
        this.graphics = this.add.graphics();

        const style = { font: '16px Arial', fill: '#8f98aa' };

        this.percent = this.add.text(110, 150, '', { font: 'bold 28px Arial', fill: '#ffffff' }).setOrigin(0.5);

        this.add.text(110, 262, 'arc + strokePath', style).setOrigin(0.5);
        this.add.text(305, 262, 'three arcs', style).setOrigin(0.5);
        this.add.text(500, 262, 'a gauge', style).setOrigin(0.5);
        this.add.text(690, 262, 'slice + fillPath', style).setOrigin(0.5);

        this.add.text(140, 560, 'slices with a gradient', style).setOrigin(0.5);
        this.add.text(410, 560, 'thick arcs', style).setOrigin(0.5);
        this.add.text(660, 560, 'a see-through slice', style).setOrigin(0.5);
    }

    update (time)
    {
        const graphics = this.graphics;
        const turn = Math.PI * 2;
        const top = -Math.PI / 2;

        graphics.clear();

        //  A ring of progress: a circle, and an arc drawn over it
        const progress = (time % 5000) / 5000;

        graphics.lineStyle(18, 0x283044, 1);
        graphics.strokeCircle(110, 150, 72);

        graphics.lineGradientStyle(18, 0x33ccff, 0x3ddc84, 0x33ccff, 0x3ddc84, 1);
        graphics.beginPath();
        graphics.arc(110, 150, 72, top, top + turn * progress);
        graphics.strokePath();

        this.percent.setText(`${Math.floor(progress * 100)}%`);

        //  A spinner: three arcs, which turn at different speeds
        [ 0xff0066, 0xffcc00, 0x33ccff ].forEach((color, i) =>
        {
            const start = time * 0.002 * (i + 1) * ((i === 1) ? -1 : 1);

            graphics.lineStyle(8, color, 1);
            graphics.beginPath();
            graphics.arc(305, 150, 72 - i * 20, start, start + 1.5 + Math.sin(time * 0.003 + i) * 1.2);
            graphics.strokePath();
        });

        //  A gauge: an arc of three quarters of a turn, and a needle
        const value = 0.5 + Math.sin(time * 0.0012) * 0.35 + Math.sin(time * 0.02) * 0.01;
        const from = Math.PI * 0.75;
        const sweep = Math.PI * 1.5;

        graphics.lineStyle(14, 0x283044, 1);
        graphics.beginPath();
        graphics.arc(500, 160, 72, from, from + sweep);
        graphics.strokePath();

        graphics.lineStyle(14, (value > 0.75) ? 0xe63946 : 0x3ddc84, 1);
        graphics.beginPath();
        graphics.arc(500, 160, 72, from, from + sweep * value);
        graphics.strokePath();

        graphics.lineStyle(4, 0xffffff, 1);
        graphics.lineBetween(500, 160, 500 + Math.cos(from + sweep * value) * 56, 160 + Math.sin(from + sweep * value) * 56);
        graphics.fillStyle(0xffffff, 1);
        graphics.fillCircle(500, 160, 8);

        //  A slice which opens and closes its mouth
        const mouth = 0.02 + Math.abs(Math.sin(time * 0.006)) * 0.7;

        graphics.fillStyle(0xffdd33, 1);
        graphics.slice(690, 150, 76, mouth, turn - mouth);
        graphics.fillPath();

        //  A pie chart. The gradient runs across the whole circle, not across each slice.
        const parts = [ 0.34, 0.24, 0.18, 0.14, 0.1 ];
        const colors = [ 0xff0066, 0xff9933, 0xffdd33, 0x3ddc84, 0x33ccff ];
        const chosen = Math.floor(time / 1200) % parts.length;

        let angle = top;

        parts.forEach((part, i) =>
        {
            //  The chosen slice moves out from the middle
            const out = (i === chosen) ? 14 : 0;
            const middle = angle + turn * part / 2;
            const color = Phaser.Display.Color.ValueToColor(colors[i]).darken(35).color;

            graphics.fillGradientStyle(colors[i], colors[i], color, color, 1);
            graphics.slice(140 + Math.cos(middle) * out, 420 + Math.sin(middle) * out, 104, angle, angle + turn * part);
            graphics.fillPath();

            angle += turn * part;
        });

        //  A doughnut chart is the same thing with thick arcs. The gaps are 0.04 radians.
        angle = top + time * 0.0003;

        parts.forEach((part, i) =>
        {
            graphics.lineStyle((i === chosen) ? 56 : 40, colors[i], 1);
            graphics.beginPath();
            graphics.arc(410, 420, 82, angle + 0.02, angle + turn * part - 0.02);
            graphics.strokePath();

            angle += turn * part;
        });

        //  A cooldown: a see-through slice, over a circle
        const cooldown = (time % 3000) / 3000;

        graphics.fillGradientStyle(0xaa66ff, 0xaa66ff, 0x4a2a8a, 0x4a2a8a, 1);
        graphics.fillCircle(660, 420, 96);

        graphics.fillStyle(0x12151f, 0.7);
        graphics.slice(660, 420, 96, top + turn * cooldown, top + turn);
        graphics.fillPath();

        graphics.lineStyle(4, 0xffffff, 1);
        graphics.strokeCircle(660, 420, 96);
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
