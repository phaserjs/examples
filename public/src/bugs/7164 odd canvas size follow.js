//  #7164: With roundPixels on (pixelArt sets it), a Camera following a sprite in a game
//  with an odd width or height should not make the sprite flicker by a pixel.
//  The red square is followed by the Camera, so it should stay still on the screen.
//  The text shows the x position on screen of the left edge of the square, and how many
//  times it has changed. It should stay at 392, and the count at 0.

class Example extends Phaser.Scene
{
    create ()
    {
        const graphics = this.make.graphics();

        graphics.fillStyle(0xff0000).fillRect(0, 0, 16, 16);
        graphics.generateTexture('player', 16, 16);

        graphics.clear().fillStyle(0x00ff00).fillRect(0, 0, 8, 8);
        graphics.generateTexture('marker', 8, 8);

        for (let x = 0; x < 6000; x += 64)
        {
            this.add.image(x, 300, 'marker');
        }

        this.player = this.add.image(100, 300, 'player');

        //  The second argument is `roundPixels`. If false, the default, it turns roundPixels off.
        this.cameras.main.startFollow(this.player, true);

        this.info = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setScrollFactor(0);

        this.screenX = null;
        this.changes = 0;

        //  The game's postrender event comes after the Camera has moved and everything is drawn.
        //  This works out where the left edge of the square was drawn, rounded as its vertices are.
        this.game.events.on('postrender', () =>
        {
            const camera = this.cameras.main;
            const screenX = Math.round(camera.matrix.getX(this.player.x - 8, this.player.y));

            if (this.screenX !== null && screenX !== this.screenX)
            {
                this.changes++;
            }

            this.screenX = screenX;
        });
    }

    update ()
    {
        this.player.x += 1.37;

        this.info.setText(`Game size: ${this.scale.width} x ${this.scale.height}\nSquare x on screen: ${this.screenX}\nTimes it changed: ${this.changes}`);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 801,
    height: 601,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
