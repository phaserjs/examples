//  Removing a GradientMap filter, which destroys it, now destroys the ColorRamp it made, and the data texture of
//  the ramp, so the Texture Manager and the WebGL Renderer hold as many textures as they did before it was
//  added. Before, the ramp and its texture stayed until the game ended, so each GradientMap added and removed
//  left a texture behind. A ColorRamp given in the config of the filter isn't destroyed with it, as it may be
//  used elsewhere. The picture keeps a GradientMap of its own, to show the effect.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('pic', 'assets/pics/sukasuka-chtholly.png');
    }

    create ()
    {
        const image = this.add.image(400, 300, 'pic').setScale(0.6).enableFilters();

        image.filters.internal.addGradientMap({ ramp: { colorStart: 0x200040, colorEnd: 0xffe080 } });

        const renderer = this.renderer;
        const textures = this.textures;

        const count = () => ({
            textures: Object.keys(textures.list).length,
            wrappers: renderer.glTextureWrappers.length
        });

        //  Count them after the first frame, so whatever it made is counted.
        this.game.events.once('postrender', () =>
        {
            const before = count();
            const filters = image.filters.internal;

            //  Filters which make their own ColorRamp
            for (let i = 0; i < 10; i++)
            {
                filters.remove(filters.addGradientMap());
                filters.remove(filters.addGradientMap({ ramp: { colorStart: 0xff0000, colorEnd: 0x0000ff } }));
            }

            const after = count();

            //  A filter given a ColorRamp
            const ramp = new Phaser.Display.ColorRamp(this, { colorStart: 0x000000, colorEnd: 0xffffff }, true);

            filters.remove(filters.addGradientMap({ ramp }));

            const kept = textures.exists(ramp.dataTexture.key);

            ramp.destroy();

            const checks = [
                { label: `removed filters left no textures behind (${after.textures - before.textures} left)`, pass: after.textures === before.textures },
                { label: `removed filters left no WebGL textures behind (${after.wrappers - before.wrappers} left)`, pass: after.wrappers === before.wrappers },
                { label: 'a ColorRamp given to a filter outlived it', pass: kept }
            ];

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080', backgroundColor: '#000000' });
            });

            window.auditResults = results;
        });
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
