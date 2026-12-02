class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('heart', 'assets/sprites/heart.png');
    }

    create ()
    {
        //  Separate World objects and UI objects into dedicated Layers
        this.worldLayer = this.add.layer();
        this.uiLayer = this.add.layer();

        //  Populate the world layer
        this.worldLayer.add(this.add.image(400, 300, 'bg').setScale(1.3));

        for (let i = 0; i < 8; i++)
        {
            this.worldLayer.add(this.add.image(110 + i * 90, 470, 'crate'));
        }

        this.stars = [];
        for (let i = 0; i < 6; i++)
        {
            const star = this.add.sprite(150 + i * 100, 220 + (i % 2) * 70, 'star').setScale(0.65);
            this.worldLayer.add(star);
            this.stars.push(star);
        }

        //  Populate the UI layer (stays crisp even when main camera zooms/rotates!)
        this.uiLayer.add(this.add.rectangle(400, 36, 780, 56, 0x0b1628, 0.85).setStrokeStyle(2, 0x55aaff));
        this.uiLayer.add(this.add.text(400, 36, 'World Layer vs UI Layer (Camera Ignore)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5));

        for (let i = 0; i < 3; i++)
        {
            this.uiLayer.add(this.add.image(46 + i * 38, 36, 'heart').setScale(0.26));
        }

        this.uiLayer.add(this.add.text(400, 565, 'Main camera zooms & rotates ONLY the World Layer — UI Camera renders UI Layer cleanly', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee99',
            backgroundColor: '#00000099',
            padding: { x: 12, y: 6 }
        }).setOrigin(0.5));

        //  Main camera ignores UI Layer; dedicated UI camera ignores World Layer
        this.cameras.main.ignore(this.uiLayer);
        this.uiCamera = this.cameras.add(0, 0, 800, 600);
        this.uiCamera.ignore(this.worldLayer);
    }

    update (time)
    {
        this.cameras.main.setZoom(1.08 + Math.sin(time * 0.0014) * 0.14);
        this.cameras.main.setRotation(Math.sin(time * 0.001) * 0.09);

        for (const star of this.stars)
        {
            star.rotation += 0.015;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e1628',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
