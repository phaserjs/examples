//  Two Camera fixes:
//
//  1. WebGL now emits the Camera 'prerender' event, every frame, before the Camera draws anything, and the Camera of a
//     Dynamic Texture emits it before it draws to the texture. Before, only Canvas emitted it, so a 'prerender' listener
//     never ran in WebGL.
//  2. Graphics.generateTexture, which moves a shared Camera to the Scene with setScene each time, no longer makes the
//     customViewports count of the Scene Manager one lower on each call after the first. Before, the count went
//     negative, and the Canvas Renderer reads it to decide whether to clip each Camera to its viewport.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
    }

    create ()
    {
        this.checks = [];

        //  1. The main Camera, over a few frames
        const camera = this.cameras.main;

        this.order = [];

        camera.on(Phaser.Cameras.Scene2D.Events.PRE_RENDER, () => this.order.push('pre'));
        camera.on(Phaser.Cameras.Scene2D.Events.POST_RENDER, () => this.order.push('post'));

        //  The Camera of a Dynamic Texture
        const texture = this.textures.addDynamicTexture('target', 128, 128);
        let texturePreRenders = 0;

        texture.camera.on(Phaser.Cameras.Scene2D.Events.PRE_RENDER, () => texturePreRenders++);

        texture.draw('mushroom', 64, 64).render();

        this.check('the Camera of a Dynamic Texture emitted prerender', texturePreRenders === 1);

        this.add.image(600, 400, 'target');

        //  2. generateTexture, called again and again
        const sceneManager = this.sys.game.scene;
        const graphics = this.add.graphics({ x: 0, y: 0 }).setVisible(false);

        graphics.fillStyle(0xffff00).fillCircle(32, 32, 32);

        graphics.generateTexture('dot0', 64, 64);

        const count = sceneManager.customViewports;

        for (let i = 1; i < 5; i++)
        {
            graphics.generateTexture(`dot${i}`, 64, 64);

            this.add.image(80 + i * 80, 400, `dot${i}`);
        }

        this.check('customViewports stayed the same after more generateTexture calls', sceneManager.customViewports === count);
        this.check('customViewports is not negative', sceneManager.customViewports >= 0);

        this.time.delayedCall(200, () =>
        {
            const prerenders = this.order.filter(name => name === 'pre').length;
            const paired = this.order.every((name, i) => name === (i % 2 === 0 ? 'pre' : 'post'));

            this.check('the main Camera emitted prerender in WebGL', prerenders > 0);
            this.check('prerender came before postrender each frame', prerenders > 0 && paired);

            this.showResults();
        });
    }

    check (label, pass)
    {
        this.checks.push(`${pass ? 'PASS' : 'FAIL'}: ${label}`);
    }

    showResults ()
    {
        this.checks.forEach((line, i) =>
        {
            const pass = line.startsWith('PASS');

            this.add.text(20, 20 + i * 30, line, { fontFamily: 'Courier', fontSize: '16px', color: pass ? '#80ff80' : '#ff8080' });
        });

        window.auditResults = this.checks;
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#2d2d66',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
