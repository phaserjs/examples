//  Phaser.Math.HashCell now reads its noiseWrap and noiseVariation config.
//  noiseWrap: true, the documented default, now wraps the cells at noiseCells. Before, it gave the same number for
//  every input, 2.83 for a 2D input. noiseWrap: false now stops the cells repeating. Before, it was the same as true.
//  noiseVariation now sets how far the cell centers move away from a perfect grid. Before, it was never read.
//  The three panels below show the noise with a variation of 1, 0.5 and 0. At 0 the cells are a perfect grid.

class Example extends Phaser.Scene
{
    create ()
    {
        const HashCell = Phaser.Math.HashCell;

        const input = [ 0.31, 0.72 ];

        const checks = [
            { label: 'noiseWrap: true gives the same result as the default', pass: HashCell(input, { noiseWrap: true }) === HashCell(input) },
            { label: 'noiseWrap: true doesn\'t give the same number for all', pass: HashCell([ 0.1, 0.2 ], { noiseWrap: true }) !== HashCell([ 0.6, 0.3 ], { noiseWrap: true }) },
            { label: 'with wrapping, 0.3 and 1.3 match with 4 cells', pass: Math.abs(HashCell(0.3, { noiseCells: [ 4 ] }) - HashCell(1.3, { noiseCells: [ 4 ] })) < 1e-9 },
            { label: 'noiseWrap: false stops them matching', pass: Math.abs(HashCell(0.3, { noiseCells: [ 4 ], noiseWrap: false }) - HashCell(1.3, { noiseCells: [ 4 ], noiseWrap: false })) > 1e-3 },
            { label: 'noiseVariation: [ 0 ] puts the cells on a grid', pass: Math.abs(HashCell(0.3, { noiseCells: [ 4 ], noiseVariation: [ 0 ] }) - 0.2) < 1e-9 },
            { label: 'noiseVariation changes the result', pass: HashCell(input, { noiseVariation: [ 0.5, 0.5 ] }) !== HashCell(input) }
        ];

        //  Draw the noise with three variations
        const graphics = this.add.graphics();
        const size = 200;
        const step = 5;

        [ 1, 0.5, 0 ].forEach((variation, panel) =>
        {
            const left = 50 + panel * (size + 50);
            const config = { noiseCells: [ 4, 4 ], noiseVariation: [ variation, variation ] };

            for (let y = 0; y < size; y += step)
            {
                for (let x = 0; x < size; x += step)
                {
                    const value = Phaser.Math.Clamp(HashCell([ x / size, y / size ], config), 0, 1);
                    const shade = Math.floor(value * 255);

                    graphics.fillStyle(Phaser.Display.Color.GetColor(shade, shade, shade));
                    graphics.fillRect(left + x, 340 + y, step, step);
                }
            }

            this.add.text(left, 550, `variation ${variation}`, { fontFamily: 'Courier', fontSize: '16px' });
        });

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
