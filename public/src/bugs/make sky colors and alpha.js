//  this.make.sky now passes the config key of its config to the Sky as it is, as this.add.sky does. The left Sky
//  should be a gradient of three colors, red, green and blue, the middle one a gradient from red at the top to
//  blue at the bottom, given as two color stops, and the right one should be faded, with the alpha of its Sky
//  config. Before the fix, the Creator picked one color at random from an array, so the left Sky was one flat
//  color, a different one each time, a single color stop was read as two colors, and the alpha of a Sky config
//  was set back to 1.

class Example extends Phaser.Scene
{
    create ()
    {
        const three = this.make.sky({ x: 0, y: 140, width: 260, height: 440, origin: 0, config: [ 0xff0000, 0x00ff00, 0x0000ff ] });

        const stops = this.make.sky({ x: 270, y: 140, width: 260, height: 440, origin: 0, config: [ [ 0xff0000, 0 ], [ 0x0000ff, 100 ] ] });

        const faded = this.make.sky({ x: 540, y: 140, width: 260, height: 440, origin: 0, config: { colors: 'sunset', alpha: 0.4 } });

        const colorOf = stop => (stop.r << 16 | stop.g << 8 | stop.b).toString(16).padStart(6, '0');

        const checks = [
            { label: `array of 3 colors gives 3 stops (got ${three.stops.length}: ${three.stops.map(colorOf).join(', ')})`, pass: three.stops.length === 3 && colorOf(three.stops[0]) === 'ff0000' && colorOf(three.stops[2]) === '0000ff' },
            { label: `2 color stops give 2 stops (got ${stops.stops.length}: ${stops.stops.map(colorOf).join(', ')})`, pass: stops.stops.length === 2 && colorOf(stops.stops[0]) === 'ff0000' && colorOf(stops.stops[1]) === '0000ff' },
            { label: `alpha of the Sky config is kept (got ${faded.alpha})`, pass: faded.alpha === 0.4 }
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
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
