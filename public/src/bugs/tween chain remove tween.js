//  TweenChain.removeTween should be able to remove the Tween which is playing.
//  Click to remove the playing Tween. The box should go straight on to the next
//  Tween in the list, and when the last one is removed the chain should complete.
//  Before the fix, the chain skipped a Tween, threw an error when there was one
//  Tween left after the removed one, or kept playing the last Tween once removed.

class Example extends Phaser.Scene
{
    create ()
    {
        const box = this.add.rectangle(100, 100, 60, 60, 0x3399ff);

        const text = this.add.text(20, 20, '', { fontSize: '18px' });

        let complete = false;

        const chain = this.tweens.chain({
            targets: box,
            tweens: [
                { x: 700, duration: 3000 },
                { y: 500, duration: 3000 },
                { x: 100, duration: 3000 },
                { y: 100, duration: 3000 }
            ],
            onComplete: () => { complete = true; }
        });

        const names = new Map(chain.data.map((tween, i) => [ tween, [ 'right', 'down', 'left', 'up' ][i] ]));

        this.input.on('pointerdown', () =>
        {
            if (!complete && chain.currentTween)
            {
                chain.removeTween(chain.currentTween);
            }
        });

        this.events.on('update', () =>
        {
            if (complete)
            {
                text.setText('Chain complete');

                return;
            }

            const list = chain.data.map(tween => (tween === chain.currentTween) ? `[${names.get(tween)}]` : names.get(tween));

            text.setText([ 'Click to remove the playing Tween', `Tweens: ${list.join(' ')}` ]);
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
