//  #7028: The dragX and dragY values of the dragend event should be the position the
//  Game Object was dragged to, as they are for the drag event. Drag the boxes and let go:
//  each should snap to the nearest point of its grid, close to where you let go.
//  The green box is in a Container which is rotated and scaled, and so is its grid.

class Example extends Phaser.Scene
{
    create ()
    {
        const grid = this.add.graphics();

        this.drawGrid(grid, 0, 50, 350, 550);

        //  An origin of 0 puts the top left of each box on a point of the grid.
        const red = this.add.rectangle(100, 100, 50, 50, 0xff0000).setOrigin(0).setInteractive({ draggable: true });
        const blue = this.add.rectangle(200, 300, 50, 50, 0x4cc9f0).setOrigin(0).setInteractive({ draggable: true });

        const container = this.add.container(590, 320).setRotation(0.4).setScale(1.2);
        const innerGrid = this.add.graphics();

        this.drawGrid(innerGrid, -125, -125, 250, 250);

        const green = this.add.rectangle(-25, -25, 50, 50, 0x38b000).setOrigin(0).setInteractive({ draggable: true });

        container.add([ innerGrid, green ]);

        [ red, blue, green ].forEach(box =>
        {
            box.on('drag', (pointer, dragX, dragY) =>
            {
                box.setPosition(dragX, dragY);
            });

            //  dragX and dragY are in the same space as the position of the Game Object,
            //  so they can be snapped to the grid it is on.
            box.on('dragend', (pointer, dragX, dragY) =>
            {
                box.setPosition(Phaser.Math.Snap.To(dragX, 50), Phaser.Math.Snap.To(dragY, 50));
            });
        });

        this.add.text(16, 16, 'Drag the boxes, they snap to the grid when you let go', { font: '16px Courier', fill: '#ffffff' });
    }

    drawGrid (graphics, x, y, width, height)
    {
        graphics.lineStyle(1, 0xffffff, 0.3);

        for (let gx = x; gx <= x + width; gx += 50)
        {
            graphics.lineBetween(gx, y, gx, y + height);
        }

        for (let gy = y; gy <= y + height; gy += 50)
        {
            graphics.lineBetween(x, gy, x + width, gy);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
