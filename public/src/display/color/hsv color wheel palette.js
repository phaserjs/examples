class Example extends Phaser.Scene
{
    create ()
    {
        this.add.text(400, 28, 'Phaser.Display.Color.HSVColorWheel() & Swatch Modifiers', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Generate the built-in 360-step HSV color wheel
        const wheel = Phaser.Display.Color.HSVColorWheel(0.95, 1.0);
        const cx = 255;
        const cy = 305;
        const g = this.add.graphics();

        for (let i = 0; i < 360; i += 2)
        {
            const a0 = Phaser.Math.DegToRad(i);
            const a1 = Phaser.Math.DegToRad(i + 3);
            g.fillStyle(wheel[i].color, 1);
            g.beginPath();
            g.moveTo(cx, cy);
            g.arc(cx, cy, 160, a0, a1, false);
            g.closePath();
            g.fillPath();
        }

        //  Inner hole to turn the wheel into a ring
        this.add.circle(cx, cy, 70, 0x161822);
        this.selectedPreview = this.add.circle(cx, cy, 52, wheel[200].color).setStrokeStyle(3, 0xffffff);

        //  Interactive swatch strip on the right showing darken / base / lighten / brighten
        this.swatches = [];
        const labels = [ 'darken(35)', 'darken(15)', 'Base Color', 'lighten(20)', 'lighten(40)' ];

        labels.forEach((label, i) =>
        {
            const y = 155 + i * 76;
            const rect = this.add.rectangle(605, y, 250, 56, 0xffffff).setStrokeStyle(2, 0xffffff);
            const txt = this.add.text(605, y, label, {
                fontFamily: 'monospace',
                fontSize: '15px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5);
            this.swatches.push({ rect, txt, label });
        });

        this.hexLabel = this.add.text(400, 558, 'Move pointer or click on the wheel to inspect HSV hues & derived shades', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.applyHue(200, wheel);

        this.input.on('pointermove', (pointer) =>
        {
            const dist = Phaser.Math.Distance.Between(cx, cy, pointer.x, pointer.y);
            if (dist >= 65 && dist <= 165)
            {
                let deg = Math.round(Phaser.Math.RadToDeg(Phaser.Math.Angle.Between(cx, cy, pointer.x, pointer.y)));
                if (deg < 0) deg += 360;
                this.applyHue(deg % 360, wheel);
            }
        });
    }

    applyHue (deg, wheel)
    {
        const base = wheel[deg];
        const makeColor = () => new Phaser.Display.Color(base.r, base.g, base.b);
        this.selectedPreview.setFillStyle(base.color);

        const variants = [
            makeColor().darken(35),
            makeColor().darken(15),
            makeColor(),
            makeColor().lighten(20),
            makeColor().lighten(40)
        ];

        variants.forEach((col, i) =>
        {
            const hex = '#' + col.color.toString(16).padStart(6, '0');
            this.swatches[i].rect.setFillStyle(col.color);
            this.swatches[i].txt.setText(`${this.swatches[i].label}: ${hex}`);
        });

        this.hexLabel.setText(`Hue: ${deg}°  |  Base RGB(${base.r}, ${base.g}, ${base.b})  —  Move pointer over wheel`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#161822',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
