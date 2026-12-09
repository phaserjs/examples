//  this.make.bitmapText and this.make.dynamicBitmapText now show every line of a text array, as
//  this.add.bitmapText does, so both texts below should show three lines. Before the fix, both Creators
//  picked one line at random, so each showed one of the three, a different one each time.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.bitmapFont('atari', 'assets/fonts/bitmap/atari-classic.png', 'assets/fonts/bitmap/atari-classic.xml');
    }

    create ()
    {
        const lines = [ 'FIRST LINE', 'SECOND LINE', 'THIRD LINE' ];

        const added = this.add.bitmapText(60, 240, 'atari', lines, 16);

        const made = this.make.bitmapText({ x: 60, y: 360, font: 'atari', text: lines, size: 16 });

        const dynamic = this.make.dynamicBitmapText({ x: 420, y: 360, font: 'atari', text: lines, size: 16 });

        this.add.text(60, 210, 'this.add.bitmapText', { fontFamily: 'Courier', fontSize: '14px' });
        this.add.text(60, 330, 'this.make.bitmapText', { fontFamily: 'Courier', fontSize: '14px' });
        this.add.text(420, 330, 'this.make.dynamicBitmapText', { fontFamily: 'Courier', fontSize: '14px' });

        const expected = lines.join('\n');

        const checks = [
            { label: `make.bitmapText shows 3 lines (got ${JSON.stringify(made.text)})`, pass: made.text === expected },
            { label: `make.dynamicBitmapText shows 3 lines (got ${JSON.stringify(dynamic.text)})`, pass: dynamic.text === expected },
            { label: 'both match this.add.bitmapText', pass: made.text === added.text && dynamic.text === added.text }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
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
