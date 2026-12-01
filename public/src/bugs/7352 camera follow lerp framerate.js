//  #7352: Camera follow lerp should track at the same speed whatever the frame rate is.
//  Every 2 seconds the target jumps 500 pixels, and the time taken for the camera to get within
//  10 pixels of it is shown. Press F to toggle a 30 fps limit: the times should stay the same.

class Example extends Phaser.Scene
{
    jumpTime = 0;
    settled = true;
    results = [];

    create ()
    {
        for (let i = 0; i < 40; i++)
        {
            this.add.rectangle(i * 100, 300, 4, 600, 0x444488);
        }

        this.target = this.add.rectangle(400, 300, 32, 32, 0xff6600);

        this.cameras.main.startFollow(this.target, false, 0.05, 0.05);

        this.text = this.add.text(10, 10, '').setScrollFactor(0);

        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: () =>
            {
                this.target.x += (this.target.x > 2000) ? -1500 : 500;
                this.jumpTime = performance.now();
                this.settled = false;
            }
        });

        this.input.keyboard.on('keydown-F', () => this.toggleLimit());

        this.updateText();
    }

    toggleLimit ()
    {
        const loop = this.game.loop;

        loop.setFPSLimit((loop.fpsLimit === 30) ? 0 : 30);

        this.updateText();
    }

    update ()
    {
        if (this.settled)
        {
            return;
        }

        const cam = this.cameras.main;
        const distance = Math.abs(cam.midPoint.x - this.target.x);

        if (distance < 10)
        {
            this.settled = true;

            this.results.push({ limit: this.game.loop.fpsLimit, ms: Math.round(performance.now() - this.jumpTime) });

            window.lerpResults = this.results;

            this.updateText();
        }
    }

    updateText ()
    {
        const limit = this.game.loop.fpsLimit;

        this.text.setText([
            `FPS limit: ${(limit === 30) ? 30 : 'none'} (press F to toggle)`,
            ...this.results.slice(-8).map(r => `${(r.limit === 30) ? '30 fps' : 'no limit'}: settled in ${r.ms}ms`)
        ]);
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
