//  Destroying a TileSprite in Canvas now removes its display texture, which it draws its tiles to, from the
//  Texture Manager. Before, each TileSprite made and destroyed left a texture behind, until the game ended.
//  Destroying a game in Canvas now gives back the canvases of the TileSprite which the Texture Manager keeps for
//  Dynamic Textures. Before, its fill canvas stayed in the Canvas Pool, which every game on the page shares, so a
//  page which made and destroyed games grew the pool by a canvas for each. This example makes and destroys a
//  second game, with no canvas of its own on the page, to show it.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const checks = [];

        //  TileSprites made and destroyed
        const count = Object.keys(this.textures.list).length;

        for (let i = 0; i < 20; i++)
        {
            this.add.tileSprite(400, 300, 200, 200, 'mushroom').destroy();
        }

        const after = Object.keys(this.textures.list).length;

        checks.push({ label: `destroyed TileSprites left no textures behind (${after - count} left)`, pass: after === count });

        this.add.tileSprite(400, 420, 600, 200, 'mushroom');

        //  A second game, made and destroyed
        const CanvasPool = Phaser.Display.Canvas.CanvasPool;
        const total = CanvasPool.total();

        const second = new Phaser.Game({
            type: Phaser.CANVAS,
            width: 64,
            height: 64,
            canvas: document.createElement('canvas'),
            parent: null,
            audio: { noAudio: true },
            banner: false,
            scene: {
                create: () => second.destroy(true)
            }
        });

        second.events.once('destroy', () =>
        {
            //  The game finishes destroying itself after this event
            setTimeout(() =>
            {
                const left = CanvasPool.total() - total;

                checks.push({ label: `a destroyed game left no canvases in the pool (${left} left)`, pass: left === 0 });

                this.report(checks);
            }, 0);
        });
    }

    report (checks)
    {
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
    type: Phaser.CANVAS,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
