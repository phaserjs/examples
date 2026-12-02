//  #7125: setFixedRotation(false) lets a Matter body rotate again, and the new setInertia method sets its inertia.
//  Click to toggle the fixed rotation of the crates as they tumble down the slope.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.matter.world.setBounds();

        //  A slope for the crates to tumble down
        this.matter.add.rectangle(400, 380, 760, 20, { isStatic: true, angle: 0.35 });

        const crates = [];

        for (let i = 0; i < 4; i++)
        {
            crates.push(this.matter.add.image(120 + i * 90, 60, 'crate'));
        }

        //  Check that fixed rotation can be undone, and that setInertia works
        const crate = crates[0];
        const inertia = crate.body.inertia;

        crate.setFixedRotation();

        const fixedOk = crate.body.inertia === Infinity;

        crate.setFixedRotation(false);

        const restoredOk = Math.abs(crate.body.inertia - inertia) < 0.000001;

        crate.setInertia(inertia * 4);

        const inertiaOk = crate.body.inertia === inertia * 4;

        crate.setInertia(inertia);

        const results = [
            `${fixedOk ? 'PASS' : 'FAIL'}: setFixedRotation() stops the crate rotating`,
            `${restoredOk ? 'PASS' : 'FAIL'}: setFixedRotation(false) restores its inertia`,
            `${inertiaOk ? 'PASS' : 'FAIL'}: setInertia sets its inertia`
        ];

        let fixed = false;

        const text = this.add.text(10, 10, '');

        const updateText = () =>
        {
            text.setText([ ...results, '', `Fixed rotation: ${fixed} (click to toggle)` ]);
        };

        updateText();

        this.input.on('pointerdown', () =>
        {
            fixed = !fixed;

            crates.forEach(c => c.setFixedRotation(fixed));

            updateText();
        });

        window.auditResults = results;
        window.crates = crates;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    physics: {
        default: 'matter'
    },
    scene: Example
};

const game = new Phaser.Game(config);
