//  A Scene plugin from the game config should be in the Scene Systems of every Scene under its `key`, such as
//  this.sys.scoreKeeper, and in the Scene itself under its `mapping`, such as this.scores. One with no `mapping` should
//  be in the Scene Systems only. Before the fix, it was in the Scene Systems under its `mapping`, with the `mapping`
//  as its `pluginKey`, and one with no `mapping` was at this.sys.null and this.null. Both Scenes run the same checks.

class ScoreKeeper extends Phaser.Plugins.ScenePlugin
{
    constructor (scene, pluginManager, pluginKey)
    {
        super(scene, pluginManager, pluginKey);

        this.score = 0;
    }

    add (points)
    {
        this.score += points;

        return this.score;
    }
}

class Helper extends Phaser.Plugins.ScenePlugin
{
    constructor (scene, pluginManager, pluginKey)
    {
        super(scene, pluginManager, pluginKey);
    }
}

const runChecks = (scene, x) =>
{
    const name = scene.sys.settings.key;

    const checks = [
        { label: `${name}: this.sys.scoreKeeper is the plugin`, pass: scene.sys.scoreKeeper instanceof ScoreKeeper },
        { label: `${name}: this.scores is the same plugin`, pass: scene.scores === scene.sys.scoreKeeper },
        { label: `${name}: its pluginKey is 'scoreKeeper'`, pass: scene.scores.pluginKey === 'scoreKeeper' },
        { label: `${name}: this.sys.scores isn't set`, pass: scene.sys.scores === undefined },
        { label: `${name}: this.sys.helper is the plugin with no mapping`, pass: scene.sys.helper instanceof Helper },
        { label: `${name}: nothing was added under 'null'`, pass: !('null' in scene) && !('null' in scene.sys) }
    ];

    const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

    results.forEach((line, i) =>
    {
        const pass = line.startsWith('PASS');

        scene.add.text(x, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '14px', color: pass ? '#80ff80' : '#ff8080' });
    });

    return results;
};

class SceneA extends Phaser.Scene
{
    constructor ()
    {
        super('SceneA');
    }

    create ()
    {
        this.scores.add(10);

        this.results = runChecks(this, 20);

        this.scene.launch('SceneB');
    }
}

class SceneB extends Phaser.Scene
{
    constructor ()
    {
        super('SceneB');
    }

    create ()
    {
        this.scores.add(20);

        //  Draw the checks of this Scene below those of SceneA
        this.cameras.main.setViewport(0, 300, 800, 300);

        const results = runChecks(this, 20);

        window.auditResults = this.scene.get('SceneA').results.concat(results);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    plugins: {
        scene: [
            { key: 'scoreKeeper', plugin: ScoreKeeper, mapping: 'scores' },
            { key: 'helper', plugin: Helper }
        ]
    },
    scene: [ SceneA, SceneB ]
};

const game = new Phaser.Game(config);
