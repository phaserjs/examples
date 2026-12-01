//  #7402: Game Objects with filters should render in the same place as those without,
//  when the camera is zoomed and its origin isn't 0.5. Each pair of rectangles should
//  line up: the left one has no filter, the right one has a grayscale filter, and the
//  outline shows where it should be. Click to toggle the zoom, press space to toggle the origin.

class Example extends Phaser.Scene
{
    create ()
    {
        const cam = this.cameras.main.setZoom(2).setOrigin(0, 0);

        this.add.rectangle(20, 20, 80, 60, 0x3399ff).setOrigin(0, 0);

        const filtered = this.add.rectangle(120, 20, 80, 60, 0x3399ff).setOrigin(0, 0);

        filtered.enableFilters().filters.internal.addColorMatrix().colorMatrix.grayscale();

        this.add.rectangle(120, 20, 80, 60).setOrigin(0, 0).setStrokeStyle(2, 0xff0000);

        const text = this.add.text(20, 90, '', { fontSize: '10px' });

        const updateText = () => text.setText(`zoom: ${cam.zoom}  origin: ${cam.originX}, ${cam.originY}`);

        updateText();

        this.input.on('pointerdown', () =>
        {
            this.tweens.add({ targets: cam, zoom: (cam.zoom > 1.5) ? 1 : 2, duration: 1000, onUpdate: updateText });
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            cam.setOrigin((cam.originX === 0) ? 0.8 : 0, (cam.originY === 0) ? 0.1 : 0);
            updateText();
        });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 400,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
