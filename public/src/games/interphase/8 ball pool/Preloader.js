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

        this.load.setPath('assets/games/interphase/8-ball-pool/');

        //  With no URL, each file is loaded from its key: logo.png, table.png and so on
        this.load.image('logo');
        this.load.image('table');
        this.load.image('cushions');
        this.load.image('cue');
        this.load.image('fill');

        this.load.spritesheet('balls', 'balls.png', { frameWidth: 26, frameHeight: 26 });

        //  The table's physics shapes, exported from Physics Editor
        this.load.json('table');
    }

    create ()
    {
        //  The bitmap font is pixel art, so keep it crisp
        this.textures.get('fat-and-tiny').setFilter(Phaser.Textures.FilterMode.NEAREST);

        this.scene.start('MainMenu');
    }
}
