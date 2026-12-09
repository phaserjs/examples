//  A Tween Chain now calls its onActive callback, and emits its 'active' event, when it's added to the Tween Manager,
//  and again when it restarts, as a Tween does. Before, neither ever happened for a chain.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        const mushroom = this.add.image(200, 400, 'mushroom');

        let callbacks = 0;
        let events = 0;

        const chain = this.tweens.chain({
            targets: mushroom,
            delay: 500,
            persist: true,
            onActive: () => callbacks++,
            tweens: [
                { x: 600, duration: 1000, ease: 'Sine.easeInOut' },
                { y: 200, duration: 600, ease: 'Bounce.easeOut' },
                { x: 200, y: 400, duration: 1000, ease: 'Sine.easeInOut' }
            ]
        });

        //  Too late for the first time, but in time for the restart
        chain.on(Phaser.Tweens.Events.TWEEN_ACTIVE, () => events++);

        const checks = [];

        checks.push({ label: 'onActive was called when the chain was added', pass: callbacks === 1 });

        chain.restart();

        checks.push({ label: 'onActive was called again on restart', pass: callbacks === 2 });
        checks.push({ label: 'the active event was emitted on restart', pass: events === 1 });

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
