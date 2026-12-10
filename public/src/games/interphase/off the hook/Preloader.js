export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        //  One of the two bitmap fonts every Interphase game shares
        this.load.setPath('assets/games/interphase/fonts/');

        this.load.bitmapFont('fat-and-tiny');

        this.load.setPath('assets/games/interphase/off-the-hook/');

        //  An array of keys loads logo.png, bubble1.png and so on
        this.load.image([ 'logo', 'bubble1', 'bubble2', 'fish', 'hook', 'undersea', 'worm1', 'worm2', 'cave', 'bones', 'back' ]);
    }

    create ()
    {
        this.scene.start('MainMenu');
    }
}
