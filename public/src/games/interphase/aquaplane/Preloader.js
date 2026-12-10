export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.load.setPath('assets/games/interphase/');

        this.load.bitmapFont('fat-and-tiny', 'fonts/fat-and-tiny.png', 'fonts/fat-and-tiny.xml');

        this.load.setPath('assets/games/interphase/aquaplane/');

        this.load.image('logo', 'logo.png');
        this.load.image('sea', 'sea.png');
        this.load.image('boat', 'boat.png');
        this.load.image('skier', 'skier.png');
        this.load.image('pole', 'pole.png');
        this.load.image('rock', 'rock.png');
        this.load.image('shark', 'shark.png');

        this.load.spritesheet('waves', 'waves.png', { frameWidth: 16, frameHeight: 6 });
    }

    create ()
    {
        //  The texture every particle in the boat's wake uses: a 2 x 2 white square
        const graphics = this.make.graphics({ add: false });

        graphics.fillStyle(0xffffff);
        graphics.fillRect(0, 0, 2, 2);
        graphics.generateTexture('water', 2, 2);
        graphics.destroy();

        this.scene.start('MainMenu');
    }
}
