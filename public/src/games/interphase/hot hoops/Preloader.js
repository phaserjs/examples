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

        this.load.setPath('assets/games/interphase/hot-hoops/');

        //  The 10 player frames, packed into one atlas with Texture Packer
        this.load.atlas('player', 'player.png', 'player.json');

        //  The sides of the net and the sensor, in Physics Editor's format for Phaser
        this.load.json('shapes', 'basket.json');

        this.load.image('logo', 'logo.png');
        this.load.image('ball', 'ball.png');
        this.load.image('board', 'board.png');
        this.load.image('basket', 'basket.png');
    }

    create ()
    {
        this.scene.start('MainMenu');
    }
}
