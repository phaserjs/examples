//  A RandomDataGenerator, and the `seed` game config, should take a single string or number
//  seed, as well as an array of seeds. Each seed should give its own sequence.
//  Before the fix, a single seed was ignored, so every one gave the same sequence.

class Example extends Phaser.Scene
{
    create ()
    {
        const sequence = rnd => [ 0, 1, 2, 3 ].map(() => rnd.between(1, 100)).join(', ');

        const lines = [
            'Each seed gives its own sequence, the same every time:',
            ''
        ];

        [ 'level1', 'level2', [ 'level1' ], 42, 43 ].forEach(seed =>
        {
            lines.push(`${JSON.stringify(seed).padEnd(12)} ${sequence(new Phaser.Math.RandomDataGenerator(seed))}`);
        });

        lines.push('', `Phaser.Math.RND, with seed: 'abc' in the game config:`, sequence(Phaser.Math.RND));

        this.add.text(20, 20, lines, { fontFamily: 'monospace', fontSize: '18px' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 400,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example,
    seed: 'abc'
};

const game = new Phaser.Game(config);
