class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 1600, 1200, 'bg');

        //  Draw map grid + landmarks across the map
        const g = this.add.graphics();
        g.lineStyle(1, 0xffffff, 0.25);
        for (let x = 0; x <= 1200; x += 100) g.lineBetween(x, 0, x, 900);
        for (let y = 0; y <= 900; y += 100) g.lineBetween(0, y, 1200, y);

        const frames = [ 'hero-warrior', 'hero-mage', 'icegolem', 'magmagolem', 'troll', 'ogre' ];
        frames.forEach((f, i) =>
        {
            const x = 180 + (i % 3) * 220;
            const y = 200 + Math.floor(i / 3) * 210;
            this.add.image(x, y, 'monsters', f).setScale(0.65);
        });

        const cam = this.cameras.main;

        //  Mouse wheel zooms smoothly toward the exact world point under the cursor!
        this.input.on('wheel', (pointer, gameObjects, deltaX, deltaY) =>
        {
            const worldBefore = cam.getWorldPoint(pointer.x, pointer.y);
            const factor = deltaY > 0 ? 0.9 : 1.1;
            const newZoom = Phaser.Math.Clamp(cam.zoom * factor, 0.5, 3.0);

            cam.setZoom(newZoom);

            //  Recompute where that same cursor lands now, and shift scroll to pin it in place
            const worldAfter = cam.getWorldPoint(pointer.x, pointer.y);
            cam.scrollX += worldBefore.x - worldAfter.x;
            cam.scrollY += worldBefore.y - worldAfter.y;

            this.zoomText.setText(`Zoom: ${cam.zoom.toFixed(2)}x  —  Scroll Mouse Wheel to zoom toward cursor`);
        });

        //  Fixed HUD on secondary UI camera
        const uiLayer = this.add.layer();
        uiLayer.add(this.add.text(400, 28, 'Mouse Wheel Zoom Toward Cursor', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5));

        this.zoomText = this.add.text(400, 562, 'Zoom: 1.00x  —  Scroll Mouse Wheel to zoom toward cursor', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88',
            backgroundColor: '#00000099',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5);
        uiLayer.add(this.zoomText);

        cam.ignore(uiLayer);
        const uiCam = this.cameras.add(0, 0, 800, 600);
        uiCam.ignore(this.children.list.filter((c) => c !== uiLayer));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#2d5a27',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
