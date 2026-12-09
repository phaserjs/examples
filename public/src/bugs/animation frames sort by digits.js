//  anims.create({ frames: textureKey }) now sorts the frames numerically when one of the frame names has no digits.
//  The texture here has the frames walk10, idle, walk2, jump and walk1, in that order. The animation should play
//  idle, jump, walk1, walk2, walk10. Before, the names with no digits broke the sort, so the frames were left out of
//  order, such as walk10, idle, walk1, walk2, jump. Phaser.Utils.Array.SortByDigits, which does the sort, now puts
//  names with no digits first, in the order they were in.

class Example extends Phaser.Scene
{
    create ()
    {
        const names = [ 'walk10', 'idle', 'walk2', 'jump', 'walk1' ];
        const colors = [ '#e04040', '#40a0e0', '#e0a040', '#a040e0', '#40e080' ];
        const size = 120;

        //  A canvas texture with one frame per name, each with its name drawn on it
        const texture = this.textures.createCanvas('strip', size * names.length, size);
        const context = texture.context;

        names.forEach((name, i) =>
        {
            context.fillStyle = colors[i];
            context.fillRect(i * size, 0, size, size);
            context.fillStyle = '#ffffff';
            context.font = '24px Courier';
            context.textAlign = 'center';
            context.fillText(name, i * size + size / 2, size / 2 + 8);

            texture.add(name, 0, i * size, 0, size, size);
        });

        texture.refresh();

        const animation = this.anims.create({ key: 'walk', frames: 'strip', frameRate: 2, repeat: -1 });

        const order = animation.frames.map(frame => frame.textureFrame).join(' ');

        this.add.sprite(400, 420, 'strip', 'idle').play('walk');

        const checks = [
            { label: `the animation frames are ${order}`, pass: order === 'idle jump walk1 walk2 walk10' },
            { label: 'SortByDigits sorts [ run3, __x, run1, run2 ]', pass: Phaser.Utils.Array.SortByDigits([ 'run3', '__x', 'run1', 'run2' ]).join(' ') === '__x run1 run2 run3' }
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
