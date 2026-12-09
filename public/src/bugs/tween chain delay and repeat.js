//  A Tween Chain should call a function given as its `delay`, `repeat` or `repeatDelay`, and pick a random value given
//  as one, as it does for `loop` and `loopDelay`. So this chain waits half a second, runs twice with a short pause
//  between, then the checks show. Before the fix, the function `delay` was stored as it was, so the chain started at
//  once and its onStart never fired, and the function `repeat` and random `repeatDelay` became NaN, so it never looped.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom.png');
    }

    create ()
    {
        const mushroom = this.add.image(150, 300, 'mushroom');

        let started = false;
        let startedEarly = false;
        let loops = 0;
        let completed = false;
        let done = false;

        const chain = this.tweens.chain({
            targets: mushroom,
            delay: () => 500,
            repeat: () => 1,
            repeatDelay: { randInt: [ 200, 400 ] },
            tweens: [
                { x: 650, duration: 500, ease: 'Sine.inOut' },
                { x: 150, duration: 500, ease: 'Sine.inOut' }
            ],
            onStart: () =>
            {
                started = true;
            },
            onLoop: () =>
            {
                loops++;
            },
            onComplete: () =>
            {
                completed = true;

                finish();
            }
        });

        //  The start delay counts down as the chain runs, so read the values now
        const startDelay = chain.startDelay;
        const loop = chain.loop;
        const loopDelay = chain.loopDelay;

        //  The chain shouldn't have started 300 ms in
        this.time.delayedCall(300, () =>
        {
            startedEarly = started;
        });

        const finish = () =>
        {
            if (done)
            {
                return;
            }

            done = true;

            const checks = [
                { label: 'the function delay gave a startDelay of 500', pass: startDelay === 500 },
                { label: 'the function repeat gave a loop of 1', pass: loop === 1 },
                { label: 'the random repeatDelay is from 200 to 400', pass: loopDelay >= 200 && loopDelay <= 400 },
                { label: 'onStart fired after the delay, not before', pass: started && !startedEarly },
                { label: 'the chain looped once', pass: loops === 1 },
                { label: 'the chain completed', pass: completed }
            ];

            const results = checks.map(check => `${check.pass ? 'PASS' : 'FAIL'}: ${check.label}`);

            results.forEach((line, i) =>
            {
                const pass = line.startsWith('PASS');

                this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
            });

            window.auditResults = results;
        };

        //  Show the checks anyway if the chain never completes
        this.time.delayedCall(6000, finish);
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
