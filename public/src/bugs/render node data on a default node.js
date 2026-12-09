//  setRenderNodeData now works on a Game Object's default render nodes, which have no data object until one is
//  set: it makes the data object when it sets a value, and does nothing when it removes one. Before, it threw
//  'Cannot set properties of undefined', or 'Cannot convert undefined or null to object' when removing a key.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const errors = [];

        const attempt = (name, fn) =>
        {
            try
            {
                return fn();
            }
            catch (error)
            {
                errors.push(`${name} threw: ${error.message}`);
            }
        };

        const image = this.add.image(400, 420, 'mushroom').setScale(2);
        const roles = Object.keys(image.defaultRenderNodes);
        const submitter = image.defaultRenderNodes.Submitter.name;

        //  Another default node, with no data
        const other = image.defaultRenderNodes[roles.find(role => role !== 'Submitter')].name;

        const hadData = image.renderNodeData[submitter] !== undefined;

        const fromSet = attempt('setting a value', () => image.setRenderNodeData(submitter, 'myValue', 42));
        const stored = image.renderNodeData[submitter] && image.renderNodeData[submitter].myValue;

        attempt('removing the value', () => image.setRenderNodeData(submitter, 'myValue'));

        const removed = image.renderNodeData[submitter] && !('myValue' in image.renderNodeData[submitter]);

        const fromRemove = attempt('removing from a node with no data', () => image.setRenderNodeData(other, 'myValue'));

        const checks = [
            { label: `the default ${submitter} node had no data object`, pass: !hadData },
            { label: 'setRenderNodeData set the value on it', pass: stored === 42 },
            { label: 'setRenderNodeData returned the Image', pass: fromSet === image },
            { label: 'removing the value removed it', pass: removed },
            { label: `removing a value from ${other} did nothing`, pass: fromRemove === image && image.renderNodeData[other] === undefined }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(errors);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
