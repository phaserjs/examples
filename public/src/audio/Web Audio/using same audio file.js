class Example extends Phaser.Scene
{
    sound1;
    sound2;
    decks = [];

    preload ()
    {
        this.load.audio('synth1', [
            'assets/audio/tech/synth1.ogg',
            'assets/audio/tech/synth1.mp3'
        ]);
    }

    create ()
    {
        this.add.text(400, 24, 'Web Audio: Two Instances Sharing One Audio File', {
            fontFamily: 'monospace',
            fontSize: '19px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5, 0);

        this.add.text(400, 52, "Both sounds use the same cached 'synth1' key with independent playback, rate, and seek", {
            fontFamily: 'monospace',
            fontSize: '11.5px',
            color: '#9bb3cc'
        }).setOrigin(0.5, 0);

        this.sound1 = this.sound.add('synth1', { loop: true, rate: 1.0 });
        this.sound2 = this.sound.add('synth1', { loop: true, rate: 1.25, volume: 0.75 });

        this.sound1.play();

        this.buildDeck(this.sound1, 210, 'INSTANCE 1', 'Key: synth1  |  Rate: 1.00x', 0x38bdf8, '#38bdf8', '1');
        this.buildDeck(this.sound2, 590, 'INSTANCE 2', 'Key: synth1  |  Rate: 1.25x', 0xf472b6, '#f472b6', '2');

        this.add.text(400, 558, 'Click either deck (or press 1 / 2) to toggle Play / Pause independently', {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-ONE', () => { this.toggleSound(this.sound1); });
        this.input.keyboard.on('keydown-TWO', () => { this.toggleSound(this.sound2); });
    }

    buildDeck (sound, cx, title, subtitle, color, hex, keyLabel)
    {
        const card = this.add.rectangle(cx, 310, 336, 404, 0x161f30)
            .setStrokeStyle(2, color, 0.8)
            .setInteractive({ useHandCursor: true });

        card.on('pointerdown', () =>
        {
            this.toggleSound(sound);
        });

        this.add.text(cx, 134, title, {
            fontFamily: 'monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: hex
        }).setOrigin(0.5);

        this.add.text(cx, 166, subtitle, {
            fontFamily: 'monospace',
            fontSize: '12px',
            color: '#9bb3cc'
        }).setOrigin(0.5);

        const bars = [];
        for (let i = 0; i < 12; i++)
        {
            const bx = cx - 110 + i * 20;
            const bar = this.add.rectangle(bx, 312, 12, 24, color, 0.85).setOrigin(0.5, 1);
            bars.push(bar);
        }

        //  Seek progress track.
        this.add.rectangle(cx, 360, 272, 14, 0x0f172a).setStrokeStyle(1, 0x334155);
        const seekFill = this.add.rectangle(cx - 134, 360, 0, 10, color).setOrigin(0, 0.5);

        const stateText = this.add.text(cx, 408, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        const btn = this.add.rectangle(cx, 466, 210, 38, color, 0.2)
            .setStrokeStyle(1.5, color, 0.9);
        const btnText = this.add.text(cx, 466, `CLICK / KEY ${keyLabel}: TOGGLE`, {
            fontFamily: 'monospace',
            fontSize: '12px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.decks.push({ sound, bars, seekFill, stateText, btn, btnText, color });
    }

    toggleSound (sound)
    {
        if (sound.isPlaying)
        {
            sound.pause();
        }
        else if (sound.isPaused)
        {
            sound.resume();
        }
        else
        {
            sound.play();
        }
    }

    update (time)
    {
        const t = time * 0.008;

        for (let d = 0; d < this.decks.length; d++)
        {
            const deck = this.decks[d];
            const snd = deck.sound;
            const playing = snd.isPlaying;
            const dur = snd.duration || 1;
            const seek = snd.seek || 0;
            const ratio = Phaser.Math.Clamp(seek / dur, 0, 1);

            deck.seekFill.width = 268 * ratio;
            deck.stateText.setText(
                (playing ? 'PLAYING' : (snd.isPaused ? 'PAUSED' : 'STOPPED')) +
                `   ${seek.toFixed(2)}s / ${dur.toFixed(2)}s`
            );
            deck.stateText.setColor(playing ? '#4ade80' : '#94a3b8');

            for (let i = 0; i < deck.bars.length; i++)
            {
                const wave = playing
                    ? 24 + Math.abs(Math.sin(t * (1 + d * 0.25) + i * 0.65)) * 88
                    : 14;
                deck.bars[i].setDisplaySize(12, wave);
                deck.bars[i].fillAlpha = playing ? 0.9 : 0.25;
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    backgroundColor: '#0e1420',
    scene: Example
};

const game = new Phaser.Game(config);
