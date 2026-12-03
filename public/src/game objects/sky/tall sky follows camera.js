class Example extends Phaser.Scene
{
    create ()
    {
        //  The world is 3000 pixels tall. The Sky is only as tall as the game,
        //  and never moves, but its colors cover the height of the world.
        //  As the Camera moves down, the Sky darkens. Moving sideways changes nothing.
        //  Use the cursor keys to move.
        const worldHeight = 3000;

        this.sky = this.add.sky([
            [ 0x9be7ff, 0 ],
            [ 0x3a7bd5, 30 ],
            [ 0x1b2a6b, 55 ],
            [ 0x0b1026, 80 ],
            [ 0x000000, 100 ]
        ]);

        //  The colors cover the whole world, and follow all of the Camera's vertical scroll
        this.sky.setGradientHeight(worldHeight, 1);

        //  Some ledges, so you can see the world move
        for (let y = 200; y < worldHeight; y += 200)
        {
            this.add.rectangle(Phaser.Math.Between(200, 1400), y, 240, 24, 0x2d6a4f);
        }

        this.cameras.main.setBounds(0, 0, 1600, worldHeight);

        this.cursors = this.input.keyboard.createCursorKeys();

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' }).setScrollFactor(0);
    }

    update (time, delta)
    {
        const camera = this.cameras.main;
        const speed = 0.6 * delta;

        if (this.cursors.left.isDown) { camera.scrollX -= speed; }
        if (this.cursors.right.isDown) { camera.scrollX += speed; }
        if (this.cursors.up.isDown) { camera.scrollY -= speed; }
        if (this.cursors.down.isDown) { camera.scrollY += speed; }

        this.text.setText([
            'Cursor keys move the Camera',
            `Camera scroll: ${Math.round(camera.scrollX)}, ${Math.round(camera.scrollY)}`,
            `Sky position: ${this.sky.x}, ${this.sky.y}. It shows colors ${Math.round(camera.scrollY)} to ${Math.round(camera.scrollY + this.sky.height)} of ${this.sky.gradientHeight}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
