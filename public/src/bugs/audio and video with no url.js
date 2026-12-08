//  this.load.audio('key') and this.load.video('key'), with no URL, now warn that no URL for the key can play on this
//  device and skip the file, and the rest of the queue loads. Before, both threw 'Cannot read properties of undefined
//  (reading 'indexOf')' from preload, so the Scene never reached create and nothing loaded.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.errors = [];

        const tryLoad = (name, load) =>
        {
            try
            {
                load();
            }
            catch (error)
            {
                this.errors.push(`${name} threw: ${error.message}`);
            }
        };

        tryLoad('load.audio', () => this.load.audio('music'));
        tryLoad('load.video', () => this.load.video('clip'));

        //  These have URLs, and should load as usual
        this.load.audio('blaster', 'assets/audio/SoundEffects/blaster.mp3');
        this.load.image('mushroom', 'assets/sprites/mushroom.png');
    }

    create ()
    {
        const checks = [
            { label: 'load.audio(\'music\') did not throw', pass: !this.errors.some(e => e.startsWith('load.audio')) },
            { label: 'load.video(\'clip\') did not throw', pass: !this.errors.some(e => e.startsWith('load.video')) },
            { label: 'the audio with a URL loaded', pass: this.cache.audio.exists('blaster') },
            { label: 'the image with a URL loaded', pass: this.textures.exists('mushroom') },
            { label: 'no audio was added for \'music\'', pass: !this.cache.audio.exists('music') }
        ];

        const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`).concat(this.errors);

        results.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        this.add.image(400, 450, 'mushroom');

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
