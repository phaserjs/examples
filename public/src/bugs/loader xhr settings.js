//  The Loader's XHR settings in the game config, such as `timeout` and `withCredentials`,
//  should be used by every file which doesn't set its own. Before the fix, each file's
//  own defaults, such as a timeout of 0, were used instead, so the Loader's were ignored.
//  The text shows the timeout each request was sent with.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.requests = [];

        this.load.on('load', file =>
        {
            this.requests.push(`${file.key}: timeout ${file.xhrLoader.timeout}`);
        });

        this.load.image('logo', 'assets/sprites/phaser3-logo.png');
        this.load.image('ship', 'assets/sprites/ship.png', { timeout: 2000 });
    }

    create ()
    {
        this.add.text(20, 20, [
            'The Loader timeout is 5000.',
            'logo should use it. ship sets its own timeout of 2000.',
            '',
            ...this.requests.sort()
        ], { fontSize: '18px' });
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 400,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example,
    loader: {
        timeout: 5000
    }
};

const game = new Phaser.Game(config);
