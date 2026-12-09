//  Destroying a Video now removes its video texture, and its snapshot texture, from the Texture Manager, unless
//  they were saved with saveTexture or saveSnapshotTexture. Before, both were left there, so each Video in a
//  Scene leaked its texture each time the Scene ran. A key saved by a Video in one run of a Scene also threw an
//  error in the next, on the first frame of a Video which saved under the same key, and that Video never showed.
//  Now that first frame destroys the texture saved in the run before, and the Video plays under the key. With
//  false as the new overwrite argument of saveTexture, the old texture keeps the key, 'Texture key already in use'
//  is logged as a warning, and the Video plays under a key of its own.
//  The console shows one 'Texture key already in use' warning, which is expected.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.video('pumpkins', 'assets/video/pumpkins.mp4', true);
    }

    create ()
    {
        this.run();
    }

    //  Resolves with true when the first frame of the video is ready, or with false after 5 seconds.
    firstFrame (video)
    {
        return new Promise(resolve =>
        {
            const timer = this.time.delayedCall(5000, () => resolve(false));

            video.once('textureready', () =>
            {
                timer.remove();
                resolve(true);
            });
        });
    }

    async run ()
    {
        const textures = this.textures;
        const checks = [];

        //  A Video which saves nothing
        const first = this.add.video(400, 380, 'pumpkins');

        first.play(true);

        if (await this.firstFrame(first))
        {
            const key = first.videoTexture.key;
            const snapshotKey = first.snapshot().key;

            first.destroy();

            checks.push({ label: 'destroying a Video removed its video texture', pass: !textures.exists(key) });
            checks.push({ label: 'destroying a Video removed its snapshot texture', pass: !textures.exists(snapshotKey) });
        }
        else
        {
            checks.push({ label: 'the first Video played', pass: false });
        }

        //  A Video which saves its texture, as one run of a Scene might
        const saved = this.add.video(400, 380, 'pumpkins');

        saved.saveTexture('intro');
        saved.play(true);

        let savedTexture = null;

        if (await this.firstFrame(saved))
        {
            savedTexture = saved.videoTexture;

            saved.destroy();

            checks.push({ label: 'a saved video texture outlived its Video', pass: textures.get('intro') === savedTexture });
        }
        else
        {
            checks.push({ label: 'the saved Video played', pass: false });
        }

        //  The next run saves under the same key, without overwriting
        const kept = this.add.video(400, 380, 'pumpkins');

        kept.saveTexture('intro', true, false);
        kept.play(true);

        const keptPlayed = await this.firstFrame(kept);

        checks.push({ label: 'with overwrite false, the Video played, under a key of its own', pass: keptPlayed && kept.videoTexture.key !== 'intro' });
        checks.push({ label: 'with overwrite false, the saved texture kept its key', pass: textures.get('intro') === savedTexture && savedTexture.manager === textures });

        kept.destroy();

        //  The next run saves under the same key
        const next = this.add.video(400, 380, 'pumpkins');

        next.saveTexture('intro');
        next.play(true);

        const played = await this.firstFrame(next);

        checks.push({ label: 'a Video saving under a key in use played, under that key', pass: played && next.videoTexture.key === 'intro' && textures.get('intro') === next.videoTexture });
        checks.push({ label: 'the texture saved in the run before was destroyed', pass: savedTexture !== null && savedTexture.manager === null });

        if (played)
        {
            next.setDisplaySize(320, 180);
        }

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
