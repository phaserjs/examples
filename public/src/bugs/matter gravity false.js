//  `gravity: false` in the Matter config should turn gravity off, so the crate floats for a second, then setGravity
//  turns gravity on, and it falls to the floor. Before the fix, `gravity: false` made the position of every body NaN
//  after the first step, so the crate vanished, and setGravity couldn't bring it back.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.matter.world.setBounds();

        const crate = this.matter.add.image(400, 200, 'crate');

        const results = [];

        const check = (label, pass) => results.push(`${pass ? 'PASS' : 'FAIL'}: ${label}`);

        const show = () =>
        {
            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        };

        this.time.delayedCall(1000, () =>
        {
            const gravity = this.matter.world.engine.gravity;

            check('the engine gravity is 0', gravity.x === 0 && gravity.y === 0);
            check('the crate position is not NaN', !isNaN(crate.x) && !isNaN(crate.y));
            check('the crate has not moved', crate.x === 400 && crate.y === 200);

            this.matter.world.setGravity(0, 1);

            this.time.delayedCall(1500, () =>
            {
                check('setGravity(0, 1) made the crate fall', crate.y > 400);
                check('the crate position is still not NaN', !isNaN(crate.x) && !isNaN(crate.y));

                show();
            });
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
        default: 'matter',
        matter: {
            gravity: false,
            debug: true
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
