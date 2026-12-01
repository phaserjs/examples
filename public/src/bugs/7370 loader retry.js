//  #7370: Files that fail to load because of a network error are retried with exponential backoff.
//  The FILE_LOAD_RETRY event is emitted for each retry, and FILE_LOAD_ERROR receives the error event.
//  Port 9 has nothing listening on it, so every request fails with a network error.
//  Press R during the retries to restart the Scene, which resets the Loader while a retry is waiting.

class Example extends Phaser.Scene
{
    start = 0;
    log = [];

    preload ()
    {
        this.start = performance.now();
        this.log = [];

        this.load.on('loadretry', (file, event, retries) =>
        {
            this.addLog(`retry ${retries} for '${file.key}' (${event.type}), retryAttempts left: ${file.retryAttempts}`);
        });

        this.load.on('loaderror', (file, event) =>
        {
            this.addLog(`loaderror for '${file.key}' (${event && event.type}) after ${file.retries} retries`);
        });

        this.load.image('missing', 'http://127.0.0.1:9/missing.png');

        //  Per-file override via xhrSettings
        this.load.image({ key: 'missing2', url: 'http://127.0.0.1:9/missing2.png', xhrSettings: { maxRetries: 1 } });

        this.load.image('logo', 'assets/sprites/phaser3-logo.png');

        this.input.keyboard.on('keydown-R', () =>
        {
            this.addLog('restarting Scene');
            this.scene.restart();
        });
    }

    create ()
    {
        this.addLog('create');

        this.add.image(400, 500, 'logo').setScale(0.5);
    }

    addLog (text)
    {
        const line = `${Math.round(performance.now() - this.start)}ms: ${text}`;

        console.log(line);

        this.log.push(line);

        window.loaderRetryLog = this.log;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    loader: {
        maxRetries: 5
    },
    scene: Example
};

const game = new Phaser.Game(config);
