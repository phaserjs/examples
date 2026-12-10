//  The intro to Interphase 1, the book of eight games Rich Davey and Ilija Melentijevic made in 2015,
//  ported from Phaser 2 to Phaser 4. An oldskool plasma runs behind Ilija's logo, the contents are
//  printed in the book's own bitmap font, and the music plays once you click.

class Boot extends Phaser.Scene
{
    constructor ()
    {
        super('Boot');
    }

    preload ()
    {
        this.load.setPath('assets/games/interphase/intro/');
        this.load.image('disk');
    }

    create ()
    {
        this.scene.start('Preloader');
    }
}

class Preloader extends Phaser.Scene
{
    constructor ()
    {
        super('Preloader');
    }

    preload ()
    {
        //  The disk spins while the rest loads. Tweens run during preload, the Scene's update doesn't
        const disk = this.add.image(400, 300, 'disk');

        this.tweens.add({ targets: disk, angle: 360, duration: 1600, repeat: -1 });

        this.load.setPath('assets/games/interphase/');
        this.load.image('overlay', 'intro/overlay.png');
        this.load.audio('tape', [ 'intro/tape.ogg', 'intro/tape.mp3' ]);
        this.load.bitmapFont('interfont', 'fonts/interfont.png', 'fonts/interfont.xml');
    }

    create ()
    {
        this.scene.start('Intro');
    }
}

//  Oldskool plasma shader. (c) Victor Korsun, bitekas@gmail.com; 1996-2013.
//  Attribution-ShareAlike CC License.
//  Phaser 4 gives a Shader its texture coordinates in `outTexCoord`, 0 to 1 across the quad,
//  so the plasma works them back out to the 800 x 600 pixels it was written for.

const plasma = `
precision mediump float;

uniform float time;

varying vec2 outTexCoord;

//  The size of a plasma 'pixel': values over 1 make it blocky
const int ps = 8;

void main (void)
{
    float x = outTexCoord.x * 800.0;
    float y = outTexCoord.y * 600.0;

    if (ps > 0)
    {
        x = float(int(x / float(ps)) * ps);
        y = float(int(y / float(ps)) * ps);
    }

    float mov0 = x + y + sin(time) * 30.0 + sin(x / 90.0) * 270.0 + time * 4.0;
    float mov1 = (mov0 / 6.0 + sin(mov0 / 15.0)) / 10.0 + time * 3.0;
    float mov2 = mov1 + sin(mov1) * 2.0 + time * 1.0;
    float cl1 = sin(sin(mov1 / 4.0 + time) + mov1);
    float c1 = cl1 + mov2 / 2.0 - mov1 - mov2 + time;
    float c2 = sin(c1 + sin(mov0 / 100.0 + time) + sin(y / 57.0 + time / 50.0) + sin((x + y) / 200.0) * 2.0);
    float c3 = abs(sin(c2 + cos((mov1 + mov2 + c2) / 20.0) + cos((mov2) / 20.0) + sin(x / 180.0)));

    //  Fewer colour steps, for that 16 colour look
    float dc = float(16 - ps);

    if (ps > 0)
    {
        cl1 = float(int(cl1 * dc)) / dc;
        c2 = float(int(c2 * dc)) / dc;
        c3 = float(int(c3 * dc)) / dc;
    }

    gl_FragColor = vec4(cl1, c2, c3, 1.0);
}
`;

class Intro extends Phaser.Scene
{
    constructor ()
    {
        super('Intro');
    }

    create ()
    {
        //  The plasma fills the screen. Its time uniform is how long the game has been running,
        //  in seconds, which is what a Phaser 2 Filter was given
        this.add.shader({
            name: 'plasma',
            fragmentSource: plasma,
            setupUniforms: (setUniform) =>
            {
                setUniform('time', this.game.loop.getDuration());
            }
        }, 400, 300, 800, 600);

        //  The logo, the frame and the menu panel, with see-through holes for the plasma
        this.add.image(0, 0, 'overlay').setOrigin(0);

        const contents = [
            '1 .... 10 SECOND CLICKER',
            '2 .......... 8 BALL POOL',
            '3 ............ AQUAPLANE',
            '4 ............ HOT HOOPS',
            '5 ........... LAZER DASH',
            '6 ............ MINED OUT',
            '7 ......... OFF THE HOOK',
            '8 ............... SLALOM'
        ];

        contents.forEach((line, i) =>
        {
            this.add.bitmapText(208, 224 + i * 20, 'interfont', line, 24).setTint(0xf48f00);
        });

        //  Browsers keep audio locked until the first click or key press. The music is asked
        //  to play now, and starts the moment the lock lifts
        this.sound.play('tape', { loop: true });

        if (this.sound.locked)
        {
            const prompt = this.add.bitmapText(400, 470, 'interfont', 'CLICK FOR MUSIC', 24).setOrigin(0.5).setTint(0x6ae3ff);

            this.tweens.add({ targets: prompt, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });

            this.sound.once('unlocked', () => prompt.destroy());
        }
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    pixelArt: true,
    scene: [ Boot, Preloader, Intro ]
};

const game = new Phaser.Game(config);
