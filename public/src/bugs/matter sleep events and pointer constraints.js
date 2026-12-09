//  Two Matter fixes:
//
//  1. setSleepEvents, setSleepStartEvent(true) and setSleepEndEvent(true) now add one listener to the body, however
//     often they're called, so the World emits 'sleepstart' and 'sleepend' once. Before, each call added another, and
//     the box below, which calls setSleepEvents three times, made the World emit each event three times.
//  2. Destroying a Pointer Constraint now only removes its own World 'beforeupdate' listener. Before, it removed the
//     listener of every Pointer Constraint, so the others stopped following the Pointer.
//
//  Wait for the box to land and go to sleep. Then you can drag it about.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('block', 'assets/sprites/block.png');
    }

    create ()
    {
        this.checks = [];

        this.matter.world.setBounds();

        //  1. Sleep events
        this.box = this.matter.add.image(400, 100, 'block');

        this.box.setSleepEvents(true, true);
        this.box.setSleepEvents(true, true);
        this.box.setSleepEvents(true, true);

        this.starts = 0;
        this.ends = 0;
        this.slept = false;

        this.matter.world.on(Phaser.Physics.Matter.Events.SLEEP_START, event =>
        {
            if (event.source === this.box.body)
            {
                this.starts++;
            }
        });

        this.matter.world.on(Phaser.Physics.Matter.Events.SLEEP_END, event =>
        {
            if (event.source === this.box.body)
            {
                this.ends++;
            }
        });

        //  In case it never settles
        this.time.delayedCall(8000, () =>
        {
            if (!this.slept)
            {
                this.box.setToSleep();
            }
        });

        //  2. Two Pointer Constraints, then destroy one
        const listeners = this.matter.world.listenerCount(Phaser.Physics.Matter.Events.BEFORE_UPDATE);

        const first = this.matter.add.pointerConstraint({ length: 1, stiffness: 0.6 });

        this.matter.add.pointerConstraint({ length: 1, stiffness: 0.6 });

        first.destroy();

        this.check('the other Pointer Constraint kept its beforeupdate listener', this.matter.world.listenerCount(Phaser.Physics.Matter.Events.BEFORE_UPDATE) === listeners + 1);

        this.status = this.add.text(20, 130, 'Waiting for the box to sleep', { fontFamily: 'Courier', fontSize: '16px', color: '#ffffff' });
    }

    update ()
    {
        if (this.slept || !this.box.body.isSleeping)
        {
            return;
        }

        this.slept = true;

        this.check('sleepstart was emitted once', this.starts === 1);

        this.box.setAwake();

        this.check('sleepend was emitted once', this.ends === 1);

        this.status.setText(`sleepstart: ${this.starts}, sleepend: ${this.ends}. Drag the box about.`);

        this.checks.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = this.checks;
    }

    check (label, pass)
    {
        this.checks.push(`${pass ? 'PASS' : 'FAIL'}: ${label}`);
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
            enableSleeping: true
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
