//  #7131: TweenChain.remove has been renamed to removeTween, which removes a Tween from the chain.
//  TweenChain.remove now removes the chain from the Tween Manager, as it does for a Tween.
//  The block should move around a square, without spinning or fading.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('block', 'assets/sprites/block.png');
    }

    create ()
    {
        const block = this.add.image(150, 450, 'block');

        const chain = this.tweens.chain({
            targets: block,
            loop: -1,
            tweens: [
                { x: 650, duration: 1000 },
                { angle: 360, duration: 1000 },
                { y: 150, duration: 1000 },
                { x: 150, duration: 1000 },
                { alpha: 0, duration: 1000 },
                { y: 450, duration: 1000 }
            ]
        });

        const results = [];

        const check = (pass, name) => results.push(`${pass ? 'PASS' : 'FAIL'}: ${name}`);

        //  Remove the spin from the chain
        const spin = chain.data[1];

        chain.removeTween(spin);

        check(chain.data.length === 5 && chain.data.indexOf(spin) === -1, 'removeTween removes a Tween from the chain');

        //  A Tween in the chain removes itself from the chain, not the Tween Manager
        const fade = chain.data[3];

        fade.remove();

        check(chain.data.length === 4 && chain.data.indexOf(fade) === -1 && this.tweens.has(chain), 'Tween.remove removes a chained Tween from its chain');

        //  A Tween Chain removes itself from the Tween Manager
        const other = this.tweens.chain({ targets: block, paused: true, tweens: [ { scale: 2, duration: 500 } ] });

        other.remove();

        check(!this.tweens.has(other) && this.tweens.has(chain), 'TweenChain.remove removes the chain from the Tween Manager');

        this.add.text(10, 10, results.join('\n'));

        window.auditResults = results;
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
