//  this.make.layer now adds every Game Object in the children of its config to the Layer. The Layer is set to
//  half alpha, so all three mushrooms should be faded. Before the fix, the Creator picked one child at random,
//  so the Layer held one of them, a different one each time, and the other two stayed on the Scene's display
//  list, drawn at full alpha.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const a = this.add.image(250, 350, 'mushroom');
        const b = this.add.image(400, 350, 'mushroom');
        const c = this.add.image(550, 350, 'mushroom');

        const layer = this.make.layer({ children: [ a, b, c ], alpha: 0.5 });

        const onScene = [ a, b, c ].filter(child => this.children.exists(child)).length;

        const checks = [
            { label: `the Layer holds all 3 children (got ${layer.list.length})`, pass: layer.list.length === 3 },
            { label: `in the order given (${[ a, b, c ].map(child => layer.getIndex(child)).join(', ')})`, pass: layer.getIndex(a) === 0 && layer.getIndex(b) === 1 && layer.getIndex(c) === 2 },
            { label: `none is left on the Scene's display list (got ${onScene})`, pass: onScene === 0 }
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
