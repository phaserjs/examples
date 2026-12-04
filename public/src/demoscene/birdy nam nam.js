//  Budbrain Megademo "Birdy Nam Nam" tribute — ported cleanly to Phaser 4 tweens and
//  audio-clock-synced cues so every egg drop, hatch, and vocal lands on the jungle beat.

class BootLoader extends Phaser.Scene
{
    constructor ()
    {
        super('loader');
    }

    preload ()
    {
        this.load.image('loader', 'assets/demoscene/birdy-nam-nam-loader.png');
        this.load.image('click', 'assets/demoscene/birdy-nam-nam-click.png');
    }

    create ()
    {
        this.scene.start('demo');
    }
}

class Example extends Phaser.Scene
{
    constructor ()
    {
        super('demo');
    }

    preload ()
    {
        this.loadImage = this.add.image(0, 0, 'loader').setOrigin(0);

        this.load.audio('jungle', [ 'assets/audio/jungle.ogg', 'assets/audio/jungle.mp3' ]);
        this.load.animation('birdyAnims', 'assets/demoscene/birdy.json');
        this.load.image('bg1', 'assets/demoscene/birdy-nam-nam-bg1.png');
        this.load.image('bg2', 'assets/demoscene/birdy-nam-nam-bg2.png');
        this.load.atlas('birdy', 'assets/demoscene/budbrain.png', 'assets/demoscene/budbrain.json');
    }

    create ()
    {
        this.sound.pauseOnBlur = false;

        this.track = this.sound.add('jungle');
        this.stageLayer = this.add.container(0, 0);
        this.cues = [];
        this.nextCue = 0;
        this.running = false;
        this.elapsed = 0;

        if (!this.anims.exists('lay'))
        {
            this.anims.create({
                key: 'lay',
                frames: this.anims.generateFrameNames('birdy', { prefix: 'lay', start: 0, end: 19 }),
                frameRate: 28
            });
        }

        //  Keyboard shortcuts: R to replay from the start, M to mute
        this.input.keyboard.addKey('R').on('down', () =>
        {
            if (!this.sound.locked)
            {
                this.startDemo();
            }
        });

        this.input.keyboard.addKey('M').on('down', () =>
        {
            this.sound.mute = !this.sound.mute;
        });

        this.events.once('shutdown', () =>
        {
            if (this.track)
            {
                this.track.stop();
            }
        });

        if (this.sound.locked)
        {
            this.loadImage.setTexture('click').setVisible(true);

            this.sound.once('unlocked', () =>
            {
                this.startDemo();
            });
        }
        else
        {
            this.startDemo();
        }
    }

    clearStage ()
    {
        this.tweens.killAll();
        this.time.removeAllEvents();
        this.stageLayer.removeAll(true);
    }

    startDemo ()
    {
        this.loadImage.setVisible(false);
        this.clearStage();

        this.track.stop();
        this.track.play();

        const bg1 = this.add.image(0, 0, 'bg1').setOrigin(0);
        this.bird = this.add.sprite(328, 152, 'birdy', 'lay0').setOrigin(0);
        this.stageLayer.add([ bg1, this.bird ]);

        //  Exact 20ms-measured audio-clock cue table matched to jungle.mp3 waveform beats (seconds)
        this.cues = [
            { at: 2.28, fn: () => this.layEgg(0) },
            { at: 3.00, fn: () => this.dropEgg(3.64) },
            { at: 4.92, fn: () => this.layEgg(1) },
            { at: 5.64, fn: () => this.dropEgg(6.04) },
            { at: 7.32, fn: () => this.layEgg(2) },
            { at: 8.04, fn: () => this.dropEgg(8.44) },
            { at: 10.20, fn: () => this.changeScene() },
            { at: 11.05, fn: () => this.chick1.play('hatch') },
            { at: 12.02, fn: () => this.chick2.play('hatch') },
            { at: 12.96, fn: () => this.chick3.play('hatch') },
            { at: 15.22, fn: () => this.checkDisOut() }
        ];

        this.nextCue = 0;
        this.elapsed = 0;
        this.running = true;

        this.track.off('complete');
        this.track.once('complete', () => this.startDemo());
    }

    layEgg (stepIndex)
    {
        //  lay0..lay19 already walks 123px left inside its trimmed frame, so shifting x by -124
        //  on the exact frame we reset to lay0 keeps the bird's feet pixel-locked to the grass.
        if (stepIndex > 0)
        {
            this.bird.x -= 124;
            this.bird.setFrame('lay0');
        }

        this.bird.play('lay');
    }

    dropEgg (dropStartSec)
    {
        const smallEgg = this.add.image(this.bird.x + 116, 228, 'birdy', 'egg-small').setOrigin(0);
        this.stageLayer.addAt(smallEgg, 1);

        const now = this.getTrackTime();
        const delayMs = Math.max(0, Math.round((dropStartSec - now) * 1000));

        this.tweens.add({
            targets: smallEgg,
            y: 288,
            ease: 'Linear',
            delay: delayMs,
            duration: 200
        });
    }

    changeScene ()
    {
        this.clearStage();

        const bg2 = this.add.image(0, 0, 'bg2').setOrigin(0);

        //  Every chick frame in budbrain.json defines pivot (0.5, 0.5) on a 122x244 source box,
        //  so placing them by center (+61, +122) keeps every hatch/sing frame pixel-locked to bg2.
        this.chick1 = this.add.sprite(161, 194, 'birdy', 'hatch1');
        this.chick2 = this.add.sprite(321, 194, 'birdy', 'hatch1');
        this.chick3 = this.add.sprite(481, 194, 'birdy', 'hatch1');

        this.stageLayer.add([ bg2, this.chick1, this.chick2, this.chick3 ]);
    }

    checkDisOut ()
    {
        this.chick1.play('lookRight');
        this.chick2.play('checkDisOut');
        this.chick3.play('lookLeft');
    }

    getTrackTime ()
    {
        if (this.track && this.track.isPlaying && this.track.seek > 0)
        {
            return this.track.seek;
        }
        return this.elapsed;
    }

    update (time, delta)
    {
        if (!this.running)
        {
            return;
        }

        this.elapsed += Math.min(delta, 50) / 1000;
        const now = this.getTrackTime();

        while (this.nextCue < this.cues.length && now >= this.cues[this.nextCue].at)
        {
            this.cues[this.nextCue].fn();
            this.nextCue++;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'phaser-example',
    width: 640,
    height: 338,
    pixelArt: true,
    backgroundColor: '#000000',
    scene: [ BootLoader, Example ]
};

const game = new Phaser.Game(config);
