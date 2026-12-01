//  #7175: Pointer coordinates should be correct when the canvas, or one of its parents,
//  has a CSS transform, such as rotating the game 90 degrees to force landscape in a
//  portrait-locked WebView. Move the pointer over the boxes: the one under the pointer
//  should highlight, and the pointer coordinates should match the box positions.

class Example extends Phaser.Scene
{
    create ()
    {
        //  Rotate the canvas, keeping it on screen
        this.game.canvas.style.transform = 'translate(0px, 60px) rotate(90deg)';

        //  The Scale Manager caches the canvas bounds and CSS transform, so refresh it after changing them
        this.scale.refresh();

        const positions = [
            { label: 'top left', x: 40, y: 40 },
            { label: 'top right', x: 360, y: 40 },
            { label: 'bottom left', x: 40, y: 260 },
            { label: 'bottom right', x: 360, y: 260 },
            { label: 'center', x: 200, y: 150 }
        ];

        this.boxes = positions.map(pos =>
        {
            const box = this.add.rectangle(pos.x, pos.y, 50, 50, 0x6666ff).setInteractive();

            box.label = pos.label;

            this.add.text(pos.x, pos.y, pos.label, { fontSize: '10px' }).setOrigin(0.5);

            return box;
        });

        this.text = this.add.text(200, 100, '', { align: 'center' }).setOrigin(0.5);

        this.over = 'none';

        this.input.on('gameobjectover', (pointer, box) =>
        {
            box.setFillStyle(0xff6600);
            this.over = box.label;
        });

        this.input.on('gameobjectout', (pointer, box) =>
        {
            box.setFillStyle(0x6666ff);
            this.over = 'none';
        });
    }

    update ()
    {
        const pointer = this.input.activePointer;

        this.text.setText(`x: ${Math.round(pointer.x)} y: ${Math.round(pointer.y)}\nover: ${this.over}`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 400,
    height: 300,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
