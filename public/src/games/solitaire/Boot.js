export default class Boot extends Phaser.Scene
{
    constructor ()
    {
        super('Boot');
    }

    create ()
    {
        this.registry.set('wins', 0);

        this.scene.start('Preloader');
    }
}
