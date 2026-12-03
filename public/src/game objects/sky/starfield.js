class Example extends Phaser.Scene
{
    create ()
    {
        //  One line gives you a night sky full of stars, in 3 layers.
        //  The stars follow the Camera, the furthest layer the slowest.
        //  Use the cursor keys to move the Camera.
        this.stars = this.add.sky('night').addStars();

        //  Something in the world, to compare the stars against
        for (let i = 0; i < 40; i++)
        {
            this.add.rectangle(Phaser.Math.Between(-2000, 2000), Phaser.Math.Between(-2000, 2000), 48, 48, 0x3d5a80);
        }

        this.cursors = this.input.keyboard.createCursorKeys();

        this.text = this.add.text(16, 16, '', { font: '16px Courier', fill: '#ffffff' }).setScrollFactor(0);
    }

    update (time, delta)
    {
        const camera = this.cameras.main;
        const stars = this.stars;
        const speed = 0.5 * delta;

        if (this.cursors.left.isDown) { camera.scrollX -= speed; }
        if (this.cursors.right.isDown) { camera.scrollX += speed; }
        if (this.cursors.up.isDown) { camera.scrollY -= speed; }
        if (this.cursors.down.isDown) { camera.scrollY += speed; }

        this.text.setText([
            'Cursor keys move the Camera',
            `${stars.count} stars in ${stars.layers} layers`,
            `Camera scroll: ${Math.round(camera.scrollX)}, ${Math.round(camera.scrollY)}`,
            `Nearest stars have moved: ${Math.round(-camera.scrollX * stars.cameraFactorX)}, ${Math.round(-camera.scrollY * stars.cameraFactorY)}`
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
