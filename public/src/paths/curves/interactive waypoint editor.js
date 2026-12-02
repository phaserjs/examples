class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Interactive Draggable SplineCurve Waypoint Editor', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const pts = [
            new Phaser.Math.Vector2(110, 410),
            new Phaser.Math.Vector2(250, 150),
            new Phaser.Math.Vector2(420, 440),
            new Phaser.Math.Vector2(570, 175),
            new Phaser.Math.Vector2(690, 380)
        ];

        this.curve = new Phaser.Curves.Spline(pts);
        this.curveGfx = this.add.graphics();
        this.ship = this.add.sprite(pts[0].x, pts[0].y, 'ship').setScale(1.7).setDepth(5);
        this.t = 0;

        //  Draggable golden handles bound directly to the SplineCurve's Vector2 points
        pts.forEach((pt, i) =>
        {
            const handle = this.add.circle(pt.x, pt.y, 14, 0xffbb33)
                .setStrokeStyle(3, 0xffffff)
                .setDepth(10)
                .setInteractive({ draggable: true, useHandCursor: true });

            const label = this.add.text(pt.x, pt.y - 24, `P${i}`, {
                fontFamily: 'monospace',
                fontSize: '14px',
                color: '#ffee88'
            }).setOrigin(0.5).setDepth(11);

            handle.on('drag', (pointer, dragX, dragY) =>
            {
                pt.set(Phaser.Math.Clamp(dragX, 50, 750), Phaser.Math.Clamp(dragY, 80, 520));
                handle.setPosition(pt.x, pt.y);
                label.setPosition(pt.x, pt.y - 24);
                this.redrawCurve();
            });
        });

        this.redrawCurve();

        this.add.text(400, 560, 'Drag any golden waypoint (P0..P4) to reshape the live SplineCurve in real time!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaddff'
        }).setOrigin(0.5);
    }

    redrawCurve ()
    {
        this.curveGfx.clear();

        //  Control polygon guide lines
        this.curveGfx.lineStyle(1, 0x6688aa, 0.4);
        for (let i = 0; i < this.curve.points.length - 1; i++)
        {
            const a = this.curve.points[i];
            const b = this.curve.points[i + 1];
            this.curveGfx.lineBetween(a.x, a.y, b.x, b.y);
        }

        //  Smooth interpolated SplineCurve
        this.curveGfx.lineStyle(4, 0x44eeff, 0.95);
        this.curve.draw(this.curveGfx, 96);
    }

    update (time, delta)
    {
        this.t = (this.t + delta * 0.00022) % 1;
        const pos = this.curve.getPoint(this.t);
        const tangent = this.curve.getTangent(this.t);
        this.ship.setPosition(pos.x, pos.y);
        this.ship.setRotation(tangent.angle());
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
