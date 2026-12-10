// When three or more key events arrive in one frame, the Scene should hear each of them once.
// Before 4.3 the Keyboard Plugin sent the earlier events of the frame again, as each new one
// arrived, so pressing and releasing A, then pressing B and C, fired the A Key's down and up
// events three times each.
// This example sends six key events in one frame, at the start and each time you click,
// and counts what the Scene hears.

class Example extends Phaser.Scene
{
    create ()
    {
        this.text = this.add.text(10, 10, '', { font: '16px Courier', fill: '#00ff00' });

        const keyA = this.input.keyboard.addKey('A');

        this.counts = { keydown: 0, keyup: 0, aDown: 0, aUp: 0 };

        this.input.keyboard.on('keydown', () => this.counts.keydown++);
        this.input.keyboard.on('keyup', () => this.counts.keyup++);

        keyA.on('down', () => this.counts.aDown++);
        keyA.on('up', () => this.counts.aUp++);

        this.input.on('pointerdown', () => this.sendEvents());

        this.sendEvents();
    }

    sendEvents ()
    {
        const send = (type, keyCode) => window.dispatchEvent(new KeyboardEvent(type, { keyCode }));

        this.counts = { keydown: 0, keyup: 0, aDown: 0, aUp: 0 };

        //  All six arrive before the next frame
        send('keydown', 65);
        send('keyup', 65);
        send('keydown', 66);
        send('keydown', 67);
        send('keyup', 66);
        send('keyup', 67);

        const { keydown, keyup, aDown, aUp } = this.counts;

        this.text.setText([
            'Sent in one frame: A down, A up, B down, C down, B up, C up',
            '',
            `keydown events: ${keydown} (should be 3)`,
            `keyup events:   ${keyup} (should be 3)`,
            `Key A down:     ${aDown} (should be 1)`,
            `Key A up:       ${aUp} (should be 1)`,
            '',
            (keydown === 3 && keyup === 3 && aDown === 1 && aUp === 1) ? 'PASS' : 'FAIL',
            '',
            'Click to send them again.'
        ]);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
