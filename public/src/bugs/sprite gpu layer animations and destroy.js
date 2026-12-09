//  A SpriteGPULayer given animations by two calls to setAnimations now plays the frames of each animation.
//  The top row of mummies plays 'walk', from the first call, and the bottom row plays 'walk back', from the
//  second, so the two rows walk in opposite directions. Before, the second call stored its frames over those of
//  the first, so 'walk back' played the frames of 'walk', and both rows walked the same way.
//  Destroying a SpriteGPULayer now deletes its frame data texture, and the buffers and Vertex Array Objects of
//  its Submitter Render Node, so the WebGL Renderer holds as many of them as it did before the layer was made.
//  Before, they stayed until the game ended. And setAnimations no longer leaves the old frame data texture,
//  destroyed, on the renderer's list of textures, which made the restore of a lost WebGL context throw.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.spritesheet('mummy', 'assets/sprites/metalslug_mummy37x45.png', { frameWidth: 37, frameHeight: 45 });
    }

    create ()
    {
        const renderer = this.renderer;

        const walk = { name: 'walk', duration: 800, frames: [ 0, 1, 2, 3, 4, 5, 6, 7 ] };
        const walkBack = { name: 'walk back', duration: 800, frames: [ 7, 6, 5, 4, 3, 2, 1, 0 ] };

        const layer = this.add.spriteGPULayer('mummy', 20);

        layer.setAnimations([ walk ]);
        layer.setAnimations([ walkBack ]);

        for (let i = 0; i < 10; i++)
        {
            layer.addMember({ x: 80 + i * 70, y: 380, animation: 'walk' });
            layer.addMember({ x: 80 + i * 70, y: 480, animation: 'walk back' });
        }

        const first = layer.animationDataNames['walk'];
        const second = layer.animationDataNames['walk back'];

        //  Count the renderer's resources, then make a layer, draw it, and destroy it.
        const count = () => ({
            textures: renderer.glTextureWrappers.length,
            buffers: renderer.glBufferWrappers.length,
            vaos: renderer.glVAOWrappers.length
        });

        //  Count them after the first frame, so whatever it made is counted.
        this.game.events.once('postrender', () =>
        {
            const before = count();

            const temporary = this.add.spriteGPULayer('mummy', 1000);

            temporary.setAnimations([ walk ]);
            temporary.setAnimations([ walkBack ]);
            temporary.addMember({ x: 400, y: 200, animation: 'walk' });

            this.game.events.once('postrender', () => this.check(temporary, before, count, first, second));
        });
    }

    check (temporary, before, count, first, second)
    {
        const during = count();

        temporary.destroy();

        const after = count();

        const checks = [
            { label: 'the frames of \'walk back\' come after those of \'walk\'', pass: second.index === first.index + first.frameCount },
            { label: 'a layer, drawn, made textures, buffers and Vertex Array Objects', pass: during.textures > before.textures && during.buffers > before.buffers && during.vaos > before.vaos },
            { label: `destroying it deleted its textures (${after.textures} of ${before.textures})`, pass: after.textures === before.textures },
            { label: `destroying it deleted its buffers (${after.buffers} of ${before.buffers})`, pass: after.buffers === before.buffers },
            { label: `destroying it deleted its Vertex Array Objects (${after.vaos} of ${before.vaos})`, pass: after.vaos === before.vaos },
            { label: 'no destroyed texture is left on the renderer\'s list', pass: this.renderer.glTextureWrappers.every(wrapper => wrapper.renderer) }
        ];

        this.report(checks);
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
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
