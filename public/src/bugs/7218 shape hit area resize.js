//  #7218: Changing the size of a Shape, such as the radius of an Arc, should also change
//  the size of its default hit area. The circle grows from a radius of 20 to 100. Click
//  near its edge: the click count should go up once the circle has grown that far.

class Example extends Phaser.Scene
{
    clicks = 0;

    create ()
    {
        const circle = this.add.circle(250, 300, 20, 0x6666ff).setInteractive();

        const ellipse = this.add.ellipse(550, 300, 40, 20, 0xff6666).setInteractive();

        const text = this.add.text(10, 10, '');

        const updateText = () => text.setText([
            `circle radius: ${Math.round(circle.radius)}  hit area: ${Math.round(circle.input.hitArea.width)} x ${Math.round(circle.input.hitArea.height)}`,
            `ellipse size: ${Math.round(ellipse.width)} x ${Math.round(ellipse.height)}  hit area: ${Math.round(ellipse.input.hitArea.width)} x ${Math.round(ellipse.input.hitArea.height)}`,
            `clicks: ${this.clicks}`
        ]);

        circle.on('pointerdown', () =>
        {
            this.clicks++;
            updateText();
        });

        ellipse.on('pointerdown', () =>
        {
            this.clicks++;
            updateText();
        });

        this.tweens.add({
            targets: circle,
            radius: 100,
            duration: 1000,
            onUpdate: updateText
        });

        this.tweens.addCounter({
            from: 40,
            to: 200,
            duration: 1000,
            onUpdate: tween =>
            {
                const value = tween.getValue();

                ellipse.setSize(value, value / 2);

                updateText();
            }
        });

        updateText();
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
