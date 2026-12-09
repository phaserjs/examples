//  When the WebGL context is lost, the Game emits its CONTEXT_LOST event ('contextlost'), with the renderer.
//  Before Phaser 4.3, nothing had emitted it since 3.60, so a listener for it was never called.
//  This example loses the context with the WEBGL_lose_context extension, then restores it.

class Example extends Phaser.Scene
{
    create ()
    {
        const lines = [];
        const renderer = this.sys.renderer;
        const lose = renderer.gl.getExtension('WEBGL_lose_context');

        this.add.text(10, 10, 'Losing the WebGL context...', { fontSize: '20px' });

        if (!lose)
        {
            lines.push('FAIL: this browser has no WEBGL_lose_context extension, so the check can\'t run');
            this.report(lines);

            return;
        }

        let lostWith = null;
        let lostCount = 0;

        this.game.events.on(Phaser.Core.Events.CONTEXT_LOST, (r) =>
        {
            lostCount++;
            lostWith = r;
        });

        renderer.once(Phaser.Renderer.Events.RESTORE_WEBGL, () =>
        {
            lines.push((renderer.contextLost === false ? 'PASS' : 'FAIL') + ': the renderer restored its context');

            this.report(lines);
        });

        renderer.once(Phaser.Renderer.Events.LOSE_WEBGL, () =>
        {
            //  Check once every listener of the context lost event has run, then restore the context
            setTimeout(() =>
            {
                lines.push((lostCount === 1 ? 'PASS' : 'FAIL') + ': the Game emitted CONTEXT_LOST once (' + lostCount + ')');
                lines.push((lostWith === renderer ? 'PASS' : 'FAIL') + ': the listener was given the renderer');

                lose.restoreContext();
            }, 100);
        });

        lose.loseContext();
    }

    report (lines)
    {
        this.add.text(10, 50, lines.join('\n'), { fontSize: '16px', lineSpacing: 6 });

        window.auditResults = lines;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    backgroundColor: '#2d2d6d',
    scene: Example
};

const game = new Phaser.Game(config);
