//  this.make.zone now reads every key of its config, and adds the Zone to the display list, as this.add.zone
//  does. The green outline shows the bounds of the Zone, made with origin: 0, so its top-left corner should be
//  on the red dot, at 200 x 250. Before the fix, the Creator read only x, y, width and height, so the origin
//  stayed at 0.5, putting the Zone's center on the dot, its depth and scale were ignored, and the Zone was never
//  added to the Scene. A second argument of false, or add: false, keeps it off the display list.

class Example extends Phaser.Scene
{
    create ()
    {
        const zone = this.make.zone({ x: 200, y: 250, width: 200, height: 100, origin: 0, depth: 5, scale: 2 });

        const detached = this.make.zone({ x: 100, y: 100, width: 50 }, false);

        const bounds = zone.getBounds();

        const graphics = this.add.graphics();

        graphics.lineStyle(2, 0x80ff80);
        graphics.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
        graphics.fillStyle(0xff4040);
        graphics.fillCircle(200, 250, 6);

        const checks = [
            { label: `on the display list (${this.children.exists(zone)})`, pass: this.children.exists(zone) },
            { label: `origin 0 (got ${zone.originX}, ${zone.originY})`, pass: zone.originX === 0 && zone.originY === 0 },
            { label: `depth 5 (got ${zone.depth})`, pass: zone.depth === 5 },
            { label: `scale 2, so 400 x 200 on screen (got ${bounds.width} x ${bounds.height})`, pass: bounds.width === 400 && bounds.height === 200 },
            { label: `addToScene false keeps it off the display list (${this.children.exists(detached)})`, pass: !this.children.exists(detached) },
            { label: `height defaults to the width (got ${detached.height})`, pass: detached.height === 50 }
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
