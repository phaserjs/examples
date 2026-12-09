//  An Arcade Physics body's setSize(), with no size, should use the size of a Game Object which has no texture frame,
//  such as a Zone or a Rectangle, and setGameObject() should size the body to the Game Object it is given. The debug
//  outline of each body should match its Game Object. Before the fix, both made the size of the body NaN, so its
//  outline vanished, it never collided, and the Zone given to setGameObject() moved to NaN too.

class Example extends Phaser.Scene
{
    create ()
    {
        //  A dynamic body on a Zone, sized to something else, then reset
        const zone = this.add.zone(150, 300, 120, 80);

        this.physics.add.existing(zone);

        zone.body.setSize(10, 10);
        zone.body.setSize();

        //  A static body on a Rectangle Shape, reset
        const rect = this.add.rectangle(380, 300, 100, 60, 0x00aa00);

        this.physics.add.existing(rect, true);

        rect.body.setSize();

        //  A body made on its own, then given to a Zone
        const body = this.physics.add.body(0, 0, 32, 32);
        const zone2 = this.add.zone(620, 300, 90, 140);

        body.setGameObject(zone2);

        this.time.delayedCall(250, () =>
        {
            const checks = [
                { label: 'zone.body.setSize() used the size of the Zone, 120 x 80', pass: zone.body.width === 120 && zone.body.height === 80 },
                { label: 'rect.body.setSize() used the size of the Rectangle, 100 x 60', pass: rect.body.width === 100 && rect.body.height === 60 },
                { label: 'setGameObject(zone2) sized the body to the Zone, 90 x 140', pass: body.width === 90 && body.height === 140 },
                { label: 'the bodies have a center which is a number', pass: !isNaN(zone.body.center.x) && !isNaN(rect.body.center.x) && !isNaN(body.center.y) },
                { label: 'zone2 is still at 620 x 300', pass: zone2.x === 620 && zone2.y === 300 }
            ];

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 24, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            debug: true,
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
