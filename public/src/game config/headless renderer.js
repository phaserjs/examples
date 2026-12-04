class Example extends Phaser.Scene
{
    pic;
    frameCount = 0;
    statusNode;

    preload ()
    {
        this.load.image('pic', 'assets/pics/baal-loader.png');
    }

    create ()
    {
        this.pic = this.add.image(400, 300, 'pic');

        this.tweens.add({
            targets: this.pic,
            angle: 360,
            duration: 2400,
            repeat: -1
        });

        //  Phaser.HEADLESS disables the WebGL/Canvas2D renderer (game.renderer === null),
        //  so display a live HTML status readout inside #phaser-example proving the
        //  game loop, loader, and tween are still running every frame!
        const parent = document.getElementById('phaser-example') || document.body;
        if (this.game.canvas && this.game.canvas.parentNode === parent)
        {
            this.game.canvas.style.display = 'none';
        }

        const box = document.createElement('div');
        box.style.cssText = [
            'width: 800px',
            'min-width: 800px',
            'height: 600px',
            'flex-shrink: 0',
            'box-sizing: border-box',
            'padding: 48px',
            'background: #101624',
            'color: #e2e8f0',
            'font-family: monospace',
            'display: flex',
            'flex-direction: column',
            'justify-content: center',
            'align-items: center',
            'border: 2px solid #38bdf8',
            'border-radius: 10px',
            'text-align: center'
        ].join('; ');

        box.innerHTML = [
            '<div style="font-size:26px;font-weight:bold;color:#38bdf8;margin-bottom:14px;">Phaser.HEADLESS Renderer</div>',
            '<div style="font-size:14px;color:#9bb3cc;margin-bottom:28px;">No WebGL or Canvas2D renderer runs — scenes, loader, and tweens still execute live!</div>',
            '<div id="headless-stats" style="font-size:16px;line-height:2.1;color:#86efac;background:#182234;padding:24px 40px;border-radius:8px;border:1px solid #2f4160;min-width:520px;"></div>'
        ].join('');

        parent.appendChild(box);
        this.statusNode = box.querySelector('#headless-stats');
    }

    update (time)
    {
        this.frameCount++;

        if (this.statusNode && this.pic)
        {
            const angle = ((this.pic.angle % 360) + 360) % 360;
            this.statusNode.innerHTML = [
                `renderType   : Phaser.HEADLESS (${this.game.config.renderType})`,
                `renderer     : ${this.game.renderer === null ? 'null (headless)' : 'active'}`,
                `tween target : pic.angle = ${angle.toFixed(1)}°`,
                `game loop    : frame ${this.frameCount} (${(time / 1000).toFixed(1)}s)`
            ].join('<br>');
        }
    }
}

const config = {
    type: Phaser.HEADLESS,
    parent: 'phaser-example',
    width: 800,
    height: 600,
    scene: Example
};

const game = new Phaser.Game(config);
