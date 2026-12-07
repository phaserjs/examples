//  #7439: Text.setFont, and the font property of a Text style, now keep a font family with spaces or quotes in it.
//  Everything before the font size is the style and everything after it is the family. A string without a size
//  sets only the family. Before, the string was split on spaces and only three parts were kept, so
//  'bold 32px "Times New Roman"' set the family to '"Times', and 'Arial Black' was used as the font size.

class Example extends Phaser.Scene
{
    create ()
    {
        const tests = [
            { font: 'bold 32px "Times New Roman"', style: 'bold', size: '32px', family: '"Times New Roman"' },
            { font: 'bold 32px Times New Roman', style: 'bold', size: '32px', family: 'Times New Roman' },
            { font: '32px "Comic Sans MS", cursive', style: '', size: '32px', family: '"Comic Sans MS", cursive' },
            { font: 'italic bold 32px Georgia', style: 'italic bold', size: '32px', family: 'Georgia' },
            { font: 'Arial Black', style: '', size: '32px', family: 'Arial Black' },
            { font: 'bold 32px Arial', style: 'bold', size: '32px', family: 'Arial' }
        ];

        const results = [];

        tests.forEach((test, i) =>
        {
            const text = this.add.text(20, 20 + i * 62, test.font, { fontSize: '32px' });

            text.setFont(test.font);

            const style = text.style;
            const pass = style.fontStyle === test.style && style.fontSize === test.size && style.fontFamily === test.family;

            results.push(`${pass ? 'PASS' : 'FAIL'}: style '${style.fontStyle}', size '${style.fontSize}', family '${style.fontFamily}'`);

            this.add.text(20, 58 + i * 62, results[i], { fontFamily: 'Courier', fontSize: '14px', color: pass ? '#80ff80' : '#ff8080' });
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
