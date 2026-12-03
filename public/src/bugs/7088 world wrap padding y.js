//  #7088: `this.physics.world.wrap` takes an optional `paddingY`, so an object which isn't square
//  can be wrapped as soon as it has fully left the world, on both axes.
//  Both platforms use half of their width as the padding. The red one uses it for y as well, so it
//  stays off the top and bottom for a long time. The green one passes half of its height as `paddingY`.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('platform', 'assets/sprites/platform.png');
    }

    create ()
    {
        this.red = this.physics.add.image(200, 150, 'platform').setScale(0.5).setTint(0xff4040);
        this.green = this.physics.add.image(600, 450, 'platform').setScale(0.5).setTint(0x40ff40);

        this.red.setVelocity(100, 140);
        this.green.setVelocity(100, 140);

        this.info = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update ()
    {
        const red = this.red;
        const green = this.green;

        //  padding only, so y is padded by half of the width too.
        this.physics.world.wrap(red, red.displayWidth / 2);

        //  padding and paddingY.
        this.physics.world.wrap(green, green.displayWidth / 2, green.displayHeight / 2);

        this.info.setText([
            `Red, wrap(red, ${red.displayWidth / 2}): y ${Math.round(red.y)}`,
            `Green, wrap(green, ${green.displayWidth / 2}, ${green.displayHeight / 2}): y ${Math.round(green.y)}`
        ]);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#204060',
    parent: 'phaser-example',
    physics: {
        default: 'arcade'
    },
    scene: Example
};

const game = new Phaser.Game(config);
