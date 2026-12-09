//  group.createMultiple now returns an empty array when given an empty array, such as a list of configs built
//  while the game runs, and makes nothing. The Group below should still have its three mushrooms. Before the
//  fix, it threw 'Cannot read properties of undefined (reading 'key')', as it read the key of the first config
//  without checking that there was one.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const group = this.add.group();

        group.createMultiple({ key: 'mushroom', quantity: 3, setXY: { x: 250, y: 350, stepX: 150 } });

        //  A list of configs that, this time, has nothing in it
        const configs = [];

        let created = null;
        let error = null;

        try
        {
            created = group.createMultiple(configs);
        }
        catch (e)
        {
            error = e;
        }

        const checks = [
            { label: `createMultiple([]) did not throw${error ? ` (threw: ${error.message})` : ''}`, pass: error === null },
            { label: `it returned an empty array (got ${JSON.stringify(created)})`, pass: Array.isArray(created) && created.length === 0 },
            { label: `the Group still has 3 members (got ${group.getLength()})`, pass: group.getLength() === 3 }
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
