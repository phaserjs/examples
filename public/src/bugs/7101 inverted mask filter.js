//  #7101: A dark overlay with a hole cut in it by an inverted mask, which is redrawn every frame.
//  In Phaser 3 this used a Geometry Mask with `invertAlpha`, and broke in a minified build.
//  In Phaser 4 a Geometry Mask is only for Canvas, and WebGL uses the Mask filter, with `invert` set.
//  Move the pointer to move the hole.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('pic', 'assets/pics/a-new-link-to-the-past-by-ptimm.jpg');
    }

    create ()
    {
        this.add.image(400, 300, 'pic');

        //  The black overlay.
        const overlay = this.add.graphics();

        overlay.fillStyle(0x000000, 0.8);
        overlay.fillRect(0, 0, 800, 600);

        //  The shape of the hole. It isn't on the display list, so it's only drawn by the mask.
        this.hole = this.make.graphics();

        overlay.enableFilters();
        overlay.filters.internal.addMask(this.hole, true);

        this.add.text(10, 10, 'Move the pointer to move the hole', { font: '16px Courier', fill: '#ffffff' });
    }

    update ()
    {
        const pointer = this.input.activePointer;

        this.hole.clear();
        this.hole.fillStyle(0xffffff);
        this.hole.fillRect(pointer.x - 100, pointer.y - 100, 200, 200);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
