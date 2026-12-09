//  PathFollower.startFollow now calls the onStart callback of its config when startAt is given, and no longer
//  changes the config you pass it. Each startFollow destroys the last path tween, and destroying a follower
//  destroys its path tween, so neither stays in the Tween Manager.
//  The top ball starts half way, and the middle ball, given the same config, starts at the beginning.
//  Before the fix, onStart was never called for the top ball, startFollow wrote from, to, persist and onStart
//  into the config, so the middle ball started half way too, the bottom ball left a tween in the Tween Manager
//  for each of its 5 startFollow calls, and the tween of the destroyed follower kept running.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('ball', 'assets/sprites/blue_ball.png');
    }

    create ()
    {
        const graphics = this.add.graphics().lineStyle(2, 0xffffff, 0.5);

        const paths = [ 250, 350, 450 ].map(y =>
        {
            const path = this.add.path(100, y).lineTo(700, y);

            path.draw(graphics);

            return path;
        });

        const top = this.add.follower(paths[0], 0, 0, 'ball');
        const middle = this.add.follower(paths[1], 0, 0, 'ball');
        const bottom = this.add.follower(paths[2], 0, 0, 'ball');

        const started = [];

        const shared = {
            duration: 4000,
            positionOnPath: true,
            yoyo: true,
            repeat: -1,
            onStart: (tween) =>
            {
                started.push(tween === top.pathTween ? 'top' : 'middle');
            }
        };

        top.startFollow(shared, 0.5);
        middle.startFollow(shared);

        const sharedKeys = Object.keys(shared).join(', ');

        for (let i = 0; i < 5; i++)
        {
            bottom.startFollow({ duration: 4000, positionOnPath: true, yoyo: true, repeat: -1 });
        }

        const gone = this.add.follower(paths[2], 0, 0, 'ball');

        gone.startFollow({ duration: 1000, repeat: -1 });

        const goneTween = gone.pathTween;

        gone.destroy();

        //  The followers jump to startAt as their tweens start, so look after a short while
        this.time.delayedCall(500, () =>
        {
            const tweens = this.tweens.getTweens();

            const checks = [
                { label: `onStart was called for the top ball (${started.join(', ')})`, pass: started.includes('top') },
                { label: `the top ball started half way (x ${Math.round(top.x)})`, pass: top.x > 400 },
                { label: `the middle ball started at the beginning (x ${Math.round(middle.x)})`, pass: middle.x < 300 },
                { label: `the shared config is unchanged (${sharedKeys})`, pass: sharedKeys === 'duration, positionOnPath, yoyo, repeat, onStart' },
                { label: `the Tween Manager has 3 tweens, one for each ball (${tweens.length})`, pass: tweens.length === 3 },
                { label: 'the destroyed follower destroyed its tween', pass: !tweens.includes(goneTween) && goneTween.isDestroyed() }
            ];

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '15px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        });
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
