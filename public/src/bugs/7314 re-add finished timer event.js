//  #7314: When a Timer Event finishes, the Clock destroys it, removing its callback.
//  Adding it again as it is logs a warning, as it won't do anything.
//  Calling reset with a config first lets you reuse it.
//  Press 1 to add the finished event as it is (warns), or 2 to reset and add it (fires).

class Example extends Phaser.Scene
{
    create ()
    {
        const text = this.add.text(10, 10, '', { lineSpacing: 8 });

        const log = [];

        const addLog = (line) =>
        {
            log.push(line);
            text.setText(log);
            window.timerLog = log;
        };

        const config = {
            delay: 500,
            callback: () => addLog(`fired at ${Math.round(this.time.now)}ms`)
        };

        this.timer = this.time.addEvent(config);

        this.time.delayedCall(1000, () => addLog(`finished, isDestroyed: ${this.timer.isDestroyed}`));

        this.input.keyboard.on('keydown-ONE', () =>
        {
            addLog('adding the finished event (check the console for a warning)');
            this.time.addEvent(this.timer);
        });

        this.input.keyboard.on('keydown-TWO', () =>
        {
            addLog('resetting and adding the event');
            this.time.addEvent(this.timer.reset(config));
        });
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
