//  #6806: A Game Object with a filter, drawn to a Dynamic Texture the size of the object and
//  its glow, should look the same as it does in the Scene, rather than being cropped or moved.
//  Left: the sprite in the Scene. Middle: drawn to a texture the size of the game.
//  Right: drawn to a texture only as large as the sprite and its glow.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const padding = 24;

        const sprite = this.add.image(150, 300, 'mushroom').setScale(2);

        sprite.enableFilters();
        sprite.filters.internal.addGlow(0xffff00, 4, 0, 1, false, 10, padding / 2);

        //  A texture the size of the game, with the sprite drawn where it is in the Scene.
        const large = this.textures.addDynamicTexture('large', 800, 600);

        large.draw(sprite);
        large.render();

        this.add.image(250, 0, 'large').setOrigin(0);

        //  A texture only as large as the sprite and its glow. The x and y given to `draw`
        //  are added to the position of the sprite, so this moves it to the middle of the texture.
        const width = sprite.displayWidth + padding * 2;
        const height = sprite.displayHeight + padding * 2;

        const small = this.textures.addDynamicTexture('small', width, height);

        small.draw(sprite, width / 2 - sprite.x, height / 2 - sprite.y);
        small.render();

        this.add.image(650, 300, 'small');

        //  An outline of the small texture.
        this.add.rectangle(650, 300, width, height).setStrokeStyle(1, 0xffffff, 0.5);

        this.add.text(10, 10, 'Left: in the Scene. Middle: drawn to an 800 x 600 texture.\nRight: drawn to a texture the size of the sprite and its glow.', { font: '16px Courier', fill: '#ffffff' });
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
