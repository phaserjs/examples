//  Phaser.Actions.FitToRegion should return the array of items it was given.
//  Before the fix, it returned the last item in the array.
//  Given a single Game Object, it returns that Game Object.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('logo', 'assets/sprites/phaser3-logo.png');
    }

    create ()
    {
        const items = [
            this.add.image(0, 0, 'bg'),
            this.add.image(0, 0, 'logo')
        ];

        const region = new Phaser.Geom.Rectangle(100, 100, 600, 300);

        const result = Phaser.Actions.FitToRegion(items, -1, region);

        const single = this.add.image(0, 0, 'logo');

        const singleResult = Phaser.Actions.FitToRegion(single, -1, new Phaser.Geom.Rectangle(600, 450, 180, 120));

        this.add.text(20, 20, [
            `Given an array of 2: returned ${Array.isArray(result) ? `an array of ${result.length}` : 'one item'}, the same array: ${result === items}`,
            `Given one Game Object: returned it: ${singleResult === single}`
        ], { fontSize: '18px', backgroundColor: '#000' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
