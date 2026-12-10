const STEPS = [
    'A stack of 64 sprites',
    'Scaled from the bottom of the stack to the top',
    'Every sprite at 0.075 alpha',
    'Every sprite at 0.075 alpha, except the top one',
    'Scaled up, with an alpha of 1 / i',
    'A different image'
];

class Example extends Phaser.Scene
{
    step = 6;

    preload ()
    {
        this.load.setPath('assets/games/interphase/super-fake-3d/');

        this.load.image('logo', 'logo.png');
        this.load.image('blur', 'blur.png');
    }

    create ()
    {
        this.stack = this.add.group();

        this.label = this.add.text(400, 28, '', { fontFamily: 'Arial', fontSize: '20px', color: '#ffffff' });
        this.label.setOrigin(0.5);
        this.label.setDepth(1);

        const help = this.add.text(400, 570, 'Press 1 to 6, or click, to change the step', { fontFamily: 'Arial', fontSize: '16px', color: '#999999' });
        help.setOrigin(0.5);
        help.setDepth(1);

        //  The 1 to 6 keys pick a step
        [ 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX' ].forEach((key, index) =>
        {
            this.input.keyboard.on('keydown-' + key, () => this.buildStack(index + 1));
        });

        //  A click moves on to the next step
        this.input.on('pointerdown', () => this.buildStack((this.step % 6) + 1));

        this.buildStack(this.step);
    }

    buildStack (step)
    {
        this.step = step;

        //  Remove and destroy the sprites from the last step
        this.stack.clear(true, true);

        const x = 400;
        const y = 300 + 64;

        const m = 1 / 64;

        //  Step 6 swaps the drawing for an image of some candy, a panda and a melon
        const key = (step === 6) ? 'blur' : 'logo';

        for (let i = 0; i < 64; i++)
        {
            //  Each sprite is 1 pixel higher than the one before it, and drawn over it
            const sprite = this.stack.create(x, y - i, key);

            if (step === 2)
            {
                //  Small at the bottom of the stack, full size at the top
                sprite.setScale(0.2 + m * i);
            }
            else if (step === 3)
            {
                sprite.setAlpha(0.075);
            }
            else if (step === 4 && i < 63)
            {
                //  Every sprite except the top one
                sprite.setAlpha(0.075);
            }
            else if (step === 5)
            {
                sprite.setScale(1 + m * i);

                //  When i is 0 this is Infinity, which alpha clamps to 1
                sprite.setAlpha(1 / i);
            }
            else if (step === 6 && i < 63)
            {
                sprite.setAlpha(1 / i);
            }
        }

        this.label.setText('Step ' + step + ' of 6: ' + STEPS[step - 1]);
    }

    update (time, delta)
    {
        //  Rotate every sprite in the stack around its own centre, by 60 degrees a second
        this.stack.angle(0.06 * delta);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
