//  #7185: Using setPointerCapture so a drag carries on when the pointer leaves the canvas.
//  Previously this threw an error as soon as the pointer left the canvas.
//  Drag the sprite off the edge of the game and back again.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('eye', 'assets/pics/lance-overdose-loader-eye.png');
    }

    create ()
    {
        const sprite = this.add.sprite(400, 300, 'eye').setInteractive({ draggable: true });

        const text = this.add.text(10, 10, '');

        //  Phaser uses mouse events for the mouse, which don't have a pointerId,
        //  so capture using the DOM pointerdown event instead
        const canvas = this.game.canvas;

        const onPointerDown = event => canvas.setPointerCapture(event.pointerId);

        canvas.addEventListener('pointerdown', onPointerDown);

        this.events.once('shutdown', () => canvas.removeEventListener('pointerdown', onPointerDown));

        sprite.on('drag', (pointer, dragX, dragY) =>
        {
            sprite.setPosition(dragX, dragY);

            text.setText(`drag: ${Math.round(dragX)}, ${Math.round(dragY)}`);
        });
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
