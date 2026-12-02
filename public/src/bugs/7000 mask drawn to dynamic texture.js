//  #7000: Drawing a Game Object to a Dynamic Texture at a different position.
//  The x and y given to `draw` are added to the position of the Game Object.
//  A Game Object used by a Mask filter is placed in the world, as it is in the Scene,
//  so it doesn't move with the offset. To keep the mask on the object, move the mask
//  Game Object by the same amount until the texture is rendered.

class Example extends Phaser.Scene
{
    create ()
    {
        const width = this.scale.width;
        const height = this.scale.height;

        //  The Game Object used for the mask
        const maskObject = this.make.graphics().fillStyle(0xffffff).fillCircle(width / 2, height / 2, 100);

        //  The Game Object to mask
        const objectToMask = this.add.rectangle(width / 2, height / 2, 400, 100, 0x00ff00);

        objectToMask.enableFilters();
        objectToMask.filters.internal.addMask(maskObject);

        //  Draw it in the middle of a Dynamic Texture, 800 x 200
        const offsetX = 400 - objectToMask.x;
        const offsetY = 100 - objectToMask.y;

        const dt = this.textures.addDynamicTexture('test1', 800, 200);

        dt.fill(0xffffff);

        //  Move the mask with the object, render, then put it back
        maskObject.x += offsetX;
        maskObject.y += offsetY;

        dt.draw(objectToMask, offsetX, offsetY);
        dt.render();

        maskObject.x -= offsetX;
        maskObject.y -= offsetY;

        this.add.image(0, 0, 'test1').setOrigin(0);

        //  The same with a Render Texture
        const rt = this.add.renderTexture(0, height - 200, 800, 200).setOrigin(0);

        rt.fill(0xffffff);

        maskObject.x += offsetX;
        maskObject.y += offsetY;

        rt.draw(objectToMask, offsetX, offsetY);
        rt.render();

        maskObject.x -= offsetX;
        maskObject.y -= offsetY;

        this.add.text(10, 210, 'The rectangle in the middle is masked by a circle.\nEach texture should show the same shape: a rectangle with round ends.', { font: '16px Courier', fill: '#ffffff' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
