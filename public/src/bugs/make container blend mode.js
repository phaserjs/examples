//  The children of a Container or Layer made with this.make now use their own blend modes, as they do in one made
//  with this.add. Each column holds three overlapping circles with the ADD blend mode, so where they overlap they
//  should glow brighter, in all four columns. Before the fix, BuildGameObject gave the made Container and Layer a
//  blend mode of NORMAL, in place of SKIP_CHECK, so their children were all drawn with NORMAL and didn't glow.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ball', 'assets/sprites/blue_ball.png');
    }

    create ()
    {
        //  A Container has a position, so its circles are placed around 0 x 0, while a Layer has none
        const circles = (x = 0, y = 0) => [ -20, 0, 20 ].map((dx, i) => this.add.image(x + dx, y + i * 20 - 20, 'ball').setScale(2).setBlendMode(Phaser.BlendModes.ADD));

        const addedContainer = this.add.container(130, 400, circles());
        const madeContainer = this.make.container({ x: 310, y: 400 });

        madeContainer.add(circles());

        const addedLayer = this.add.layer(circles(490, 400));
        const madeLayer = this.make.layer({ children: circles(670, 400) });

        const labels = [ 'add.container', 'make.container', 'add.layer', 'make.layer' ];

        labels.forEach((label, i) =>
        {
            this.add.text(130 + i * 180, 480, label, { fontFamily: 'Courier', fontSize: '14px' }).setOrigin(0.5, 0);
        });

        const skip = Phaser.BlendModes.SKIP_CHECK;

        const checks = [
            { label: `make.container has the blend mode of add.container (${madeContainer.blendMode}, ${addedContainer.blendMode})`, pass: madeContainer.blendMode === skip && addedContainer.blendMode === skip },
            { label: `make.layer has the blend mode of add.layer (${madeLayer.blendMode}, ${addedLayer.blendMode})`, pass: madeLayer.blendMode === skip && addedLayer.blendMode === skip },
            { label: `a blendMode in the config is still used (got ${this.make.container({ blendMode: Phaser.BlendModes.MULTIPLY }, false).blendMode})`, pass: this.make.container({ blendMode: Phaser.BlendModes.MULTIPLY }, false).blendMode === Phaser.BlendModes.MULTIPLY },
            { label: `make.image keeps NORMAL (got ${this.make.image({ key: 'ball' }, false).blendMode})`, pass: this.make.image({ key: 'ball' }, false).blendMode === Phaser.BlendModes.NORMAL }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '14px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = results;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
