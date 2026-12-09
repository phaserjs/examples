//  video.changeSource(key) now returns the Video, so calls to it can be chained, such as
//  video.changeSource('train').setLoop(true). Before, it returned nothing, so a chained call threw an error.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.video('train', 'assets/video/train512x256.mp4', true);
        this.load.video('underwater', 'assets/video/underwater.mp4', true);
    }

    create ()
    {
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

        const video = this.add.video(400, 420, 'train');

        //  The same key: nothing is loaded
        const same = attempt('changeSource to the same key', () => video.changeSource('train', false));

        //  A new key: the new video is loaded
        const other = attempt('changeSource to a new key', () => video.changeSource('underwater', false));
        const otherKey = video.getVideoKey();

        //  A chained call
        attempt('chained changeSource', () => video.changeSource('train', false).setLoop(true).setMute(true));

        const checks = [
            { label: 'changeSource to the same key returned the Video', pass: same === video },
            { label: 'changeSource to a new key returned the Video', pass: other === video },
            { label: 'the new video was loaded', pass: otherKey === 'underwater' },
            { label: 'a call chained on changeSource ran', pass: video.getLoop() && video.isMuted() },
            { label: 'the video is back on the train', pass: video.getVideoKey() === 'train' }
        ];

        video.play(true);

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(errors);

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
