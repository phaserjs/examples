//  WebAudioSoundManager.destroy now removes the listeners which unlock adds to the document body, to resume the Audio
//  Context on the first touch, click or key press, and unlock adds them once, however often it's called. Before, they
//  were only removed once the Audio Context had resumed, so a Sound Manager destroyed before the first click left them
//  behind, and each call to unlock added five more.
//
//  This example makes a second Web Audio Sound Manager of its own, counts the listeners it adds to and removes from
//  the document body, and destroys it. Don't click before it shows its results.

class Example extends Phaser.Scene
{
    create ()
    {
        const body = document.body;
        const addEventListener = body.addEventListener;
        const removeEventListener = body.removeEventListener;
        const types = [ 'touchstart', 'touchend', 'mousedown', 'mouseup', 'keydown' ];

        let added = 0;
        let removed = 0;

        body.addEventListener = function (type, listener, options)
        {
            if (types.includes(type))
            {
                added++;
            }

            return addEventListener.call(this, type, listener, options);
        };

        body.removeEventListener = function (type, listener, options)
        {
            if (types.includes(type))
            {
                removed++;
            }

            return removeEventListener.call(this, type, listener, options);
        };

        const manager = new Phaser.Sound.WebAudioSoundManager(this.game);

        manager.unlock();
        manager.unlock();

        const addedByUnlock = added;

        manager.destroy();

        //  Put the body back as it was
        body.addEventListener = addEventListener;
        body.removeEventListener = removeEventListener;

        const checks = [
            { label: 'unlock added its five listeners once', pass: addedByUnlock === 5 },
            { label: 'destroy removed every listener unlock added', pass: removed === added }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

        results.push(`Added: ${added}, removed: ${removed}`);

        results.forEach((line, i) =>
        {
            const color = line.startsWith('PASS') ? '#80ff80' : line.startsWith('FAIL') ? '#ff8080' : '#ffffff';

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color });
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
    audio: {
        noAudio: true
    },
    scene: Example
};

const game = new Phaser.Game(config);
