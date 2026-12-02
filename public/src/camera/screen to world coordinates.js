class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grid.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 1600, 1200, 'bg').setAlpha(0.55);

        //  Draw world coordinate grid lines so zoom/rotation is easy to read
        const g = this.add.graphics();
        g.lineStyle(1, 0x4488cc, 0.45);
        for (let x = -200; x <= 1000; x += 100) g.lineBetween(x, -200, x, 800);
        for (let y = -200; y <= 800; y += 100) g.lineBetween(-200, y, 1000, y);

        this.crosshair = this.add.circle(400, 300, 14).setStrokeStyle(3, 0xffee44);

        //  Place sample markers in world space
        this.add.image(310, 260, 'star').setScale(0.45);
        this.add.image(490, 340, 'star').setScale(0.45);

        this.input.on('pointermove', (pointer) =>
        {
            //  Convert screen pointer position into accurate world coordinates despite zoom & rotation!
            const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
            this.crosshair.setPosition(worldPt.x, worldPt.y);
            this.coordText.setText(
                `Screen: (${Math.round(pointer.x)}, ${Math.round(pointer.y)})  ->  ` +
                `World: (${Math.round(worldPt.x)}, ${Math.round(worldPt.y)})`
            );
        });

        this.input.on('pointerdown', (pointer) =>
        {
            const worldPt = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
            this.add.image(worldPt.x, worldPt.y, 'star').setScale(0.45);
        });

        //  Fixed HUD via UI layer + dedicated UI camera
        const uiLayer = this.add.layer();
        uiLayer.add(this.add.text(400, 28, 'Camera getWorldPoint() Under Zoom & Rotation', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5));

        this.coordText = this.add.text(400, 562, 'Click anywhere to drop a star at the exact world coordinate', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffee88',
            backgroundColor: '#00000099',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5);
        uiLayer.add(this.coordText);

        this.cameras.main.ignore(uiLayer);
        const uiCam = this.cameras.add(0, 0, 800, 600);
        uiCam.ignore(this.children.list.filter((c) => c !== uiLayer));
    }

    update (time)
    {
        this.cameras.main.setZoom(1.25 + Math.sin(time * 0.0014) * 0.25);
        this.cameras.main.setRotation(Math.sin(time * 0.0009) * 0.22);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e0c1d',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
