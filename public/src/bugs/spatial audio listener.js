//  Only a sound with a spatial `source` should go through the spatial PannerNode, so moving
//  the listener shouldn't change the level of the music, or of any other sound without one.
//  The music plays without a source, and the listener follows the pointer. The meter shows the
//  level of the game's audio output, which should stay the same wherever the pointer is.
//  Before the fix, every sound went through the PannerNode, at (0, 0), so the music faded out
//  as the pointer moved away from the top left.
//  Click to play a growl with a source at the red dot. It should be quieter the further the
//  pointer is from the dot.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.audio('jungle', [ 'assets/audio/jungle.ogg', 'assets/audio/jungle.mp3' ]);
        this.load.audio('growl', [ 'assets/audio/monsters/growl1.ogg', 'assets/audio/monsters/growl1.mp3' ]);
    }

    create ()
    {
        this.music = this.sound.add('jungle', { loop: true });
        this.growl = this.sound.add('growl');

        this.add.circle(400, 300, 8, 0xff0000);

        //  Measure the level of the game's audio output
        this.analyser = this.sound.context.createAnalyser();
        this.analyser.fftSize = 2048;
        this.samples = new Float32Array(this.analyser.fftSize);
        this.level = 0;

        this.sound.masterVolumeNode.connect(this.analyser);

        this.meter = this.add.rectangle(20, 560, 0, 24, 0x00ff00).setOrigin(0, 0.5);
        this.text = this.add.text(20, 20, '', { fontSize: '18px' });

        if (this.sound.locked)
        {
            this.sound.once('unlocked', () => this.music.play());
        }
        else
        {
            this.music.play();
        }

        this.input.on('pointerdown', () =>
        {
            this.growl.play({ source: { x: 400, y: 300, refDistance: 50 } });
        });
    }

    update ()
    {
        const pointer = this.input.activePointer;

        this.sound.setListenerPosition(pointer.x, pointer.y);

        this.analyser.getFloatTimeDomainData(this.samples);

        let sum = 0;

        for (const sample of this.samples)
        {
            sum += sample * sample;
        }

        //  Hold the peak, so the meter is easy to read
        this.level = Math.max(Math.sqrt(sum / this.samples.length), this.level * 0.97);

        const db = (this.level > 0) ? 20 * Math.log10(this.level) : -Infinity;

        this.meter.width = Phaser.Math.Clamp((db + 60) / 60, 0, 1) * 760;

        this.text.setText([
            this.sound.locked ? 'Click to start the music' : 'The listener follows the pointer.',
            'Click to play a growl from the red dot.',
            '',
            `listener: ${Math.round(pointer.x)}, ${Math.round(pointer.y)}`,
            `music.isSpatial: ${this.music.isSpatial}`,
            `growl.isSpatial: ${this.growl.isSpatial}`,
            '',
            `output level: ${db.toFixed(1)} dB`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d2d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
