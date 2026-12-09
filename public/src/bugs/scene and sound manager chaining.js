//  game.scene.run(key) now returns the Scene Manager when it starts, wakes or resumes the Scene, so calls to it can
//  be chained. Before, it only returned it when the Scene wasn't found, so game.scene.run('A').run('B') threw an error.
//  The setRate, setDetune, setMute and setVolume methods of the No Audio Sound Manager, used with noAudio: true or on
//  a device with no audio, now return the manager, as the other Sound Managers do. Before, they returned nothing.

class Panel extends Phaser.Scene
{
    create (data)
    {
        this.add.rectangle(data.x, 500, 300, 100, data.color);
        this.add.text(data.x, 500, this.sys.settings.key, { fontFamily: 'Courier', fontSize: '24px' }).setOrigin(0.5);
    }
}

class SceneA extends Panel
{
    constructor ()
    {
        super('SceneA');
    }
}

class SceneB extends Panel
{
    constructor ()
    {
        super('SceneB');
    }
}

class Example extends Phaser.Scene
{
    constructor ()
    {
        super('Example');
    }

    create ()
    {
        const manager = this.game.scene;
        const errors = [];

        const attempt = (name, fn) =>
        {
            try
            {
                return fn();
            }
            catch (error)
            {
                errors.push(`${name} threw: ${error.message}`);
            }
        };

        //  Start both Scenes with run
        const started = attempt('run to start', () => manager.run('SceneA', { x: 200, color: 0x8040c0 }).run('SceneB', { x: 600, color: 0x40a040 }));

        const sound = attempt('sound setters', () => this.sound.setVolume(0.5).setMute(false).setRate(1.2).setDetune(50));

        this.time.delayedCall(100, () =>
        {
            const checks = [
                { label: 'run returned the Scene Manager when starting', pass: started === manager },
                { label: 'both Scenes are running', pass: manager.isActive('SceneA') && manager.isActive('SceneB') }
            ];

            manager.sleep('SceneA');
            manager.pause('SceneB');

            //  Wake and resume them with run
            const woken = attempt('run to wake and resume', () => manager.run('SceneA').run('SceneB'));

            checks.push(
                { label: 'run returned the Scene Manager when waking', pass: woken === manager },
                { label: 'SceneA was woken', pass: manager.isActive('SceneA') && !manager.isSleeping('SceneA') },
                { label: 'SceneB was resumed', pass: manager.isActive('SceneB') && !manager.isPaused('SceneB') },
                { label: 'the game uses the No Audio Sound Manager', pass: this.sound instanceof Phaser.Sound.NoAudioSoundManager },
                { label: 'the chained sound setters returned the manager', pass: sound === this.sound }
            );

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(errors);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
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
    audio: { noAudio: true },
    scene: [ Example, SceneA, SceneB ]
};

const game = new Phaser.Game(config);
