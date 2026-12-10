export default class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        //  The two bitmap fonts every Interphase game shares
        this.load.setPath('assets/games/interphase/fonts/');

        this.load.bitmapFont('fat-and-tiny');
        this.load.bitmapFont('interfont');

        this.load.setPath('assets/games/interphase/mined-out/');

        //  An array of keys loads logo.png, player.png and so on
        this.load.image([ 'logo', 'player', 'tiles', 'mine', 'bubble' ]);

        //  All four levels, exported from Tiled as JSON
        this.load.tilemapTiledJSON('levels', 'levels.json');
    }

    create ()
    {
        this.scene.start('MainMenu');
    }
}
