//  The `loader.prefix` Game Config setting is the default prefix for the Loader in every Scene.
//  The image is loaded with the key 'logo', so it is stored in the Texture Manager as 'MENU.logo'.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('logo', 'assets/sprites/phaser3-logo.png');
    }

    create ()
    {
        const pass = this.textures.exists('MENU.logo');

        this.add.image(400, 300, 'MENU.logo');

        this.add.text(10, 10, `${pass ? 'PASS' : 'FAIL'}: loader.prefix is used as the default prefix`);

        window.auditResults = [ `${pass ? 'PASS' : 'FAIL'}: loader.prefix` ];
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    loader: {
        prefix: 'MENU.'
    },
    scene: Example
};

const game = new Phaser.Game(config);
