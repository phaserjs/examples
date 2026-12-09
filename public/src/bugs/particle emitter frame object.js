//  A Particle Emitter frame given as a Texture Frame, as an array of them, or in the frames of a frame config,
//  now gives its particles that frame: red on the left, green and yellow in the middle, white on the right.
//  Before the fix, all three used the first frame of the texture, blue, and the array and the frame config
//  warned 'Texture "flares" has no frame "[object Object]"' for each particle.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        const texture = this.textures.get('flares');

        const flow = { lifespan: 2000, frequency: 100, speed: { min: 40, max: 120 }, scale: { start: 0.4, end: 0 }, blendMode: 'ADD' };

        const one = this.add.particles(140, 350, 'flares', { ...flow, frame: texture.get('red') });

        const many = this.add.particles(400, 350, 'flares', { ...flow, frame: [ texture.get('green'), texture.get('yellow') ] });

        const frameConfig = this.add.particles(660, 350, 'flares', { ...flow, frame: { frames: [ texture.get('white') ] } });

        const label = (x, text) => this.add.text(x, 500, text, { fontFamily: 'Courier', fontSize: '14px', align: 'center' }).setOrigin(0.5, 0);

        label(140, 'frame: Frame');
        label(400, 'frame: [ Frame, Frame ]');
        label(660, 'frame: { frames: [ Frame ] }');

        //  Emit some particles from each, and read their frames
        const names = (emitter) =>
        {
            const out = new Set();

            for (let i = 0; i < 20; i++)
            {
                out.add(emitter.emitParticle(1).frame.name);
            }

            return [ ...out ].sort().join(', ');
        };

        const oneNames = names(one);
        const manyNames = names(many);
        const configNames = names(frameConfig);

        const checks = [
            { label: `frame: Frame gives red (got ${oneNames})`, pass: oneNames === 'red' },
            { label: `frame: [ Frame, Frame ] gives green, yellow (got ${manyNames})`, pass: manyNames === 'green, yellow' },
            { label: `frame: { frames: [ Frame ] } gives white (got ${configNames})`, pass: configNames === 'white' },
            { label: 'emitter.frames holds the frame names', pass: one.frames[0] === 'red' }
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
