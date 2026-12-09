//  A Group made with this.make.group is now added to the Update List of the Scene, as one made with
//  this.add.group is, so runChildUpdate works. Both rows of mushrooms have an update method that spins them, so
//  both rows should spin. Before the fix, the Creator didn't add the Group to the Update List, so the Group never
//  called update on its members, and the bottom row stood still.

class Spinner extends Phaser.GameObjects.Image
{
    constructor (scene, x, y)
    {
        super(scene, x, y, 'mushroom');

        this.updates = 0;
    }

    update ()
    {
        this.updates++;
        this.rotation += 0.05;
    }
}

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const groupConfig = { classType: Spinner, key: 'mushroom', quantity: 4, runChildUpdate: true };

        this.added = this.add.group({ ...groupConfig, setXY: { x: 200, y: 260, stepX: 130 } });
        this.made = this.make.group({ ...groupConfig, setXY: { x: 200, y: 440, stepX: 130 } });

        this.add.text(20, 200, 'this.add.group', { fontFamily: 'Courier', fontSize: '14px' });
        this.add.text(20, 380, 'this.make.group', { fontFamily: 'Courier', fontSize: '14px' });

        this.time.delayedCall(500, () => this.report());
    }

    report ()
    {
        const addedUpdates = this.added.getChildren()[0].updates;
        const madeUpdates = this.made.getChildren()[0].updates;
        const updateList = this.sys.updateList;

        const checks = [
            { label: `make.group is on the Update List (${updateList.isActive(this.made)})`, pass: updateList.isActive(this.made) },
            { label: `make.group members are updated (${madeUpdates} times, add.group ${addedUpdates})`, pass: madeUpdates > 0 && Math.abs(madeUpdates - addedUpdates) <= 1 }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
