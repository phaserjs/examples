//  this.make.text now shows every line of a text array, sets the padding of a config with no style, leaves the
//  style object you give it alone, and sets the resolution given in its config. The left text should show three
//  lines, with a margin of 16, the shared style object shouldn't gain a padding, and the right text should be
//  drawn at a resolution of 2. Before the fix, an array showed one line, picked at random, a padding with no
//  style threw 'Cannot set properties of null', a padding was written into your style object, so a Text made
//  with it later had the padding too, and the resolution set a property which nothing read.

class Example extends Phaser.Scene
{
    create ()
    {
        const errors = [];

        let lines = null;

        try
        {
            lines = this.make.text({ x: 60, y: 200, text: [ 'one', 'two', 'three' ], padding: 16 });

            lines.setBackgroundColor('#5050a0');
        }
        catch (error)
        {
            errors.push(`make.text threw: ${error.message}`);
        }

        const style = { fontFamily: 'Arial', fontSize: '24px', backgroundColor: '#a05050' };

        this.make.text({ x: 300, y: 200, text: 'padded', style, padding: { x: 20, y: 10 } });

        const after = this.make.text({ x: 300, y: 280, text: 'made after, no padding', style });

        const sharp = this.make.text({ x: 300, y: 360, text: 'resolution 2', style: { fontFamily: 'Arial', fontSize: '24px' }, resolution: 2 });

        const checks = [
            { label: 'padding with no style did not throw', pass: errors.length === 0 },
            { label: `all three lines of the array (got ${lines ? JSON.stringify(lines.text) : 'nothing'})`, pass: lines !== null && lines.text === 'one\ntwo\nthree' },
            { label: `padding 16 with no style (got ${lines ? lines.padding.left : 'nothing'})`, pass: lines !== null && lines.padding.left === 16 && lines.padding.top === 16 },
            { label: `the style object has no padding (${JSON.stringify(Object.keys(style))})`, pass: style.padding === undefined },
            { label: `a Text made after with the same style has no padding (got ${after.padding.left})`, pass: after.padding.left === 0 && after.padding.top === 0 },
            { label: `resolution 2 (got ${sharp.style.resolution})`, pass: sharp.style.resolution === 2 }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(errors);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 26, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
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
