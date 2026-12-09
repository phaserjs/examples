//  Two Layer fixes:
//
//  1. Destroying a Layer which has a child with ignoreDestroy set now destroys the other children and removes that one
//     from the Layer. Before, Layer.destroy tried to destroy the same child forever, and the browser tab hung. This
//     example stops the loop itself after 10 tries, so it can show a FAIL rather than hang.
//  2. The data events of a Layer, such as 'setdata', are now emitted from the Layer. Before, they were emitted from the
//     Scene, and destroying the Layer removed every 'setdata', 'changedata' and 'removedata' listener from the Scene,
//     so this.data stopped telling anyone when it changed.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const checks = [];

        //  1. A Layer with a child which has ignoreDestroy set
        const layer = this.add.layer();
        const first = this.add.image(200, 400, 'mushroom');
        const kept = this.add.image(400, 400, 'mushroom');
        const last = this.add.image(600, 400, 'mushroom');

        kept.ignoreDestroy = true;

        layer.add([ first, kept, last ]);

        //  Stop the old endless loop after 10 tries
        const destroy = kept.destroy;
        let tries = 0;

        kept.destroy = function (fromScene)
        {
            tries++;

            if (tries > 10)
            {
                throw new Error('Layer.destroy tried to destroy the kept child more than 10 times');
            }

            destroy.call(this, fromScene);
        };

        let error = null;

        try
        {
            layer.destroy();
        }
        catch (e)
        {
            error = e.message;
        }

        checks.push({ label: 'Layer.destroy finished', pass: error === null });
        checks.push({ label: 'the other children were destroyed', pass: !first.scene && !last.scene });
        checks.push({ label: 'the kept child was not destroyed', pass: kept.scene === this });
        checks.push({ label: 'the kept child is on no display list', pass: !kept.displayList });

        //  Put it back in the Scene, to show it survived
        this.add.existing(kept);

        //  2. Layer data events
        let sceneChanges = 0;
        let layerSets = 0;

        this.events.on(Phaser.Data.Events.CHANGE_DATA, () => sceneChanges++);

        this.data.set('score', 0);

        const dataLayer = this.add.layer();

        dataLayer.on(Phaser.Data.Events.SET_DATA, () => layerSets++);

        dataLayer.setData('level', 1);

        checks.push({ label: 'the Layer emitted its own setdata event', pass: layerSets === 1 });

        dataLayer.destroy();

        this.data.set('score', 10);

        checks.push({ label: 'the Scene data still emits changedata after the Layer was destroyed', pass: sceneChanges === 1 });

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        if (error)
        {
            results.push(error);
        }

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
