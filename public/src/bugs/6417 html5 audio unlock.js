//  #6417: HTML5 Audio on a touch device, such as an iPhone or iPad. Each Scene loads its own sound.
//  The first tap unlocks the sounds loaded so far, and the sounds of a later Scene are unlocked by
//  the next tap. Tap to play the sound of this Scene. The text shows whether its audio is unlocked.

class SceneA extends Phaser.Scene
{
    constructor ()
    {
        super('SceneA');
    }

    preload ()
    {
        this.load.audio('meow', [ 'assets/audio/SoundEffects/meow1.mp3' ]);
    }

    create ()
    {
        makeScene(this, 'meow', 'Scene A', 'SceneB', 0x204060);
    }
}

class SceneB extends Phaser.Scene
{
    constructor ()
    {
        super('SceneB');
    }

    preload ()
    {
        this.load.audio('blaster', [ 'assets/audio/SoundEffects/blaster.mp3' ]);
    }

    create ()
    {
        makeScene(this, 'blaster', 'Scene B', 'SceneA', 0x402040);
    }
}

function makeScene (scene, key, title, next, color)
{
    scene.cameras.main.setBackgroundColor(color);

    const sound = scene.sound.add(key);

    const info = scene.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });

    const button = scene.add.text(10, 300, `Start ${next}`, { font: '20px Courier', fill: '#ffff00', backgroundColor: '#000000', padding: { x: 8, y: 8 } });

    button.setInteractive();

    button.on('pointerup', (pointer, x, y, event) =>
    {
        event.stopPropagation();

        scene.scene.start(next);
    });

    scene.input.on('pointerup', (pointer, over) =>
    {
        if (over.length === 0)
        {
            sound.play();
        }
    });

    scene.events.on('update', () =>
    {
        const tag = scene.cache.audio.get(key)[0];

        info.setText([
            title,
            `Touch device: ${'ontouchstart' in window}`,
            `Sound Manager locked: ${scene.sound.locked}`,
            `'${key}' audio locked: ${tag.dataset.locked}`,
            `'${key}' is playing: ${sound.isPlaying}`,
            '',
            'Tap to play the sound'
        ]);
    });
}

const config = {
    type: Phaser.AUTO,
    width: 360,
    height: 400,
    parent: 'phaser-example',
    audio: {
        disableWebAudio: true
    },
    scene: [ SceneA, SceneB ]
};

const game = new Phaser.Game(config);
