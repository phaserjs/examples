export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        this.load.setPath('assets/games/interphase/');

        this.load.image('logo', 'slalom/logo.png');
        this.load.image('skis', 'slalom/skis.png');
        this.load.image('snow', 'slalom/snow.png');
        this.load.image('tree', 'slalom/tree.png');

        this.load.spritesheet('skier', 'slalom/skier.png', { frameWidth: 32, frameHeight: 32 });
        this.load.spritesheet('flags', 'slalom/flags.png', { frameWidth: 16, frameHeight: 16 });

        this.load.bitmapFont('fat-and-tiny', 'fonts/fat-and-tiny.png', 'fonts/fat-and-tiny.xml');
    }

    create ()
    {
        this.scene.start('MainMenu');
    }
}
