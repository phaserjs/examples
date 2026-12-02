class Example extends Phaser.Scene
{
    create ()
    {
        //  An Arc which is a full circle, an Ellipse, a rounded Rectangle and a Line are each drawn as a single quad.
        //  A shader works out which pixels are inside the shape, so the edge is smooth however big it gets.
        const circle = this.add.circle(160, 160, 20, 0xffcc00).setStrokeStyle(2, 0xffffff);
        const ellipse = this.add.ellipse(560, 160, 60, 30, 0xff0066);
        const rectangle = this.add.rectangle(160, 440, 50, 30, 0x33ccff).setRounded(8).setStrokeStyle(2, 0xffffff);
        const line = this.add.line(560, 440, 0, 0, 50, 20, 0x66ff66).setLineWidth(1.5);

        this.tweens.add({
            targets: [ circle, ellipse, rectangle, line ],
            scale: 6,
            duration: 3000,
            ease: 'Sine.easeInOut',
            yoyo: true,
            repeat: -1
        });

        this.tweens.add({
            targets: [ ellipse, rectangle, line ],
            angle: 360,
            duration: 12000,
            repeat: -1
        });

        //  The same Shapes, very small. They fade as they shrink, rather than breaking up.
        for (let i = 0; i < 16; i++)
        {
            const size = 0.25 + i * 0.25;

            this.add.circle(250 + i * 20, 290, size, 0xffffff);
            this.add.rectangle(250 + i * 20, 310, size * 3, size * 2, 0x33ccff).setRounded(size * 0.6);
        }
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
