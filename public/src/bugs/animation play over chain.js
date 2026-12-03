//  Playing an animation over a running one should stop it, and keep the chain queued.
//  The alien walks, with 'idle' chained. Click to play 'turn' over 'walk'.
//  The log should show 'walk' stop and 'turn' start, then 'idle' start once 'turn' completes.
//  Before the fix, 'idle' started and was replaced by 'turn' at once, so after 'turn'
//  the chain was empty, and the alien stopped on the last frame of 'turn'.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('alien', 'assets/animations/alien.png', 'assets/animations/alien.json');
    }

    create ()
    {
        this.anims.create({ key: 'idle', frames: this.anims.generateFrameNames('alien', { prefix: '01_Idle_', end: 17, zeroPad: 3 }), repeat: -1, frameRate: 18 });
        this.anims.create({ key: 'turn', frames: this.anims.generateFrameNames('alien', { prefix: '02_Turn_to_walk_', end: 3, zeroPad: 3 }), frameRate: 4 });
        this.anims.create({ key: 'walk', frames: this.anims.generateFrameNames('alien', { prefix: '03_Walk_', end: 12, zeroPad: 3 }), repeat: -1, frameRate: 18 });

        const log = [];
        const text = this.add.text(20, 20, '', { fontSize: '18px' });

        const show = () =>
        {
            text.setText([ 'Click to play turn over walk', '', ...log ]);
        };

        const alien = this.add.sprite(600, 300, 'alien');

        [ 'animationstart', 'animationstop', 'animationcomplete' ].forEach(event =>
        {
            alien.on(event, anim =>
            {
                log.push(`${event} ${anim.key}`);
                show();
            });
        });

        alien.play('walk');
        alien.anims.chain('idle');

        show();

        this.input.once('pointerdown', () =>
        {
            log.push('-- play turn --');
            alien.play('turn');
        });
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
