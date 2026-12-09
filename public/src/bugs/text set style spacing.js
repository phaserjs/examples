//  text.setStyle now sets the padding, lineSpacing and letterSpacing of the style it is given, as this.add.text
//  does, so the two texts below should be the same size, with the same margin, line spacing and letter spacing.
//  Before the fix, setStyle ignored all three, so the right text had no margin and its lines and letters were
//  closer together.

class Example extends Phaser.Scene
{
    create ()
    {
        const style = {
            fontFamily: 'Arial',
            fontSize: '32px',
            backgroundColor: '#5050a0',
            padding: { x: 24, y: 12 },
            lineSpacing: 16,
            letterSpacing: 6
        };

        const made = this.add.text(60, 260, 'Hello\nPhaser', style);

        const set = this.add.text(440, 260, 'Hello\nPhaser').setStyle(style);

        this.add.text(60, 220, 'this.add.text(x, y, text, style)', { fontFamily: 'Courier', fontSize: '14px' });
        this.add.text(440, 220, 'text.setStyle(style)', { fontFamily: 'Courier', fontSize: '14px' });

        const checks = [
            { label: `padding 24, 12 (got ${set.padding.left}, ${set.padding.top})`, pass: set.padding.left === 24 && set.padding.right === 24 && set.padding.top === 12 && set.padding.bottom === 12 },
            { label: `lineSpacing 16 (got ${set.lineSpacing})`, pass: set.lineSpacing === 16 },
            { label: `letterSpacing 6 (got ${set.letterSpacing})`, pass: set.letterSpacing === 6 },
            { label: `same size as this.add.text (${set.width} x ${set.height}, ${made.width} x ${made.height})`, pass: set.width === made.width && set.height === made.height }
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
