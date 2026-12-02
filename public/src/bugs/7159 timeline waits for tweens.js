//  #7159: A Timeline now completes, or loops, once all of its events have run and the Tweens they started have finished.
//  The top block's Timeline should complete when its tween ends. The bottom block's Timeline loops twice,
//  and its tween should reach the right before each loop starts.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('block', 'assets/sprites/block.png');
    }

    create ()
    {
        const results = [];

        const text = this.add.text(10, 10, 'Waiting for the Timelines ...');

        const show = () => text.setText(results);

        //  The Timeline from the issue
        const top = this.add.image(100, 200, 'block');

        const timeline = this.add.timeline([
            {
                at: 0,
                run: () => console.log('Start!')
            },
            {
                at: 100,
                tween: {
                    targets: top,
                    x: 700,
                    duration: 3000
                }
            }
        ]);

        timeline.on('complete', () =>
        {
            results.push(`${top.x === 700 ? 'PASS' : 'FAIL'}: the Timeline completed after its tween, at x ${top.x}`);

            show();
        });

        timeline.play();

        //  A looping Timeline, which shouldn't restart until its tween has finished
        const bottom = this.add.image(100, 450, 'block');

        const loopStarts = [];

        const looping = this.add.timeline([
            {
                at: 0,
                run: () => loopStarts.push(bottom.x)
            },
            {
                at: 100,
                tween: {
                    targets: bottom,
                    x: { from: 100, to: 700 },
                    duration: 1500
                }
            }
        ]);

        looping.on('complete', () =>
        {
            //  The first loop starts at 100, the next ones after the tween reached 700
            const pass = loopStarts.length === 3 && loopStarts[1] === 700 && loopStarts[2] === 700 && bottom.x === 700;

            results.push(`${pass ? 'PASS' : 'FAIL'}: each loop started after the tween finished, at x ${loopStarts.join(', ')}`);

            show();
        });

        looping.repeat(2).play();

        window.auditResults = results;
        window.timelines = [ timeline, looping ];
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
