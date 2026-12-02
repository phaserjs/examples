class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('p1', 'assets/sprites/thrust_ship.png');
        this.load.image('p2', 'assets/sprites/thrust_ship2.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        const worldW = 1600;
        const worldH = 1200;

        this.add.tileSprite(worldW / 2, worldH / 2, worldW, worldH, 'bg');

        //  Shared world landmarks visible to both players
        for (let i = 0; i < 36; i++)
        {
            this.add.image(
                Phaser.Math.Between(100, worldW - 100),
                Phaser.Math.Between(100, worldH - 100),
                'star'
            ).setScale(0.45).setAlpha(0.75);
        }

        this.p1 = this.add.sprite(500, 600, 'p1').setScale(2);
        this.p2 = this.add.sprite(1100, 600, 'p2').setScale(2);

        //  Left viewport: Player 1 camera
        const cam1 = this.cameras.main;
        cam1.setViewport(0, 0, 398, 600);
        cam1.setBounds(0, 0, worldW, worldH);
        cam1.startFollow(this.p1, true, 0.1, 0.1);

        //  Right viewport: Player 2 camera
        const cam2 = this.cameras.add(402, 0, 398, 600);
        cam2.setBounds(0, 0, worldW, worldH);
        cam2.startFollow(this.p2, true, 0.1, 0.1);

        //  Divider + HUD rendered on a clean full-screen overlay camera
        const uiLayer = this.add.layer();
        uiLayer.add(this.add.rectangle(400, 300, 4, 600, 0x66ccff));
        uiLayer.add(this.add.text(200, 26, 'PLAYER 1 (WASD)', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#88eeff',
            backgroundColor: '#00000099',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5));
        uiLayer.add(this.add.text(600, 26, 'PLAYER 2 (ARROWS)', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffaa77',
            backgroundColor: '#00000099',
            padding: { x: 10, y: 5 }
        }).setOrigin(0.5));

        cam1.ignore(uiLayer);
        cam2.ignore(uiLayer);
        const uiCam = this.cameras.add(0, 0, 800, 600);
        uiCam.ignore(this.children.list.filter((c) => c !== uiLayer));

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.manual = false;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const speed = 260;

        if (this.wasd.W.isDown || this.wasd.A.isDown || this.wasd.S.isDown || this.wasd.D.isDown ||
            this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manual = true;
        }

        if (this.manual)
        {
            if (this.wasd.A.isDown) this.p1.x -= speed * dt;
            if (this.wasd.D.isDown) this.p1.x += speed * dt;
            if (this.wasd.W.isDown) this.p1.y -= speed * dt;
            if (this.wasd.S.isDown) this.p1.y += speed * dt;

            if (this.cursors.left.isDown) this.p2.x -= speed * dt;
            if (this.cursors.right.isDown) this.p2.x += speed * dt;
            if (this.cursors.up.isDown) this.p2.y -= speed * dt;
            if (this.cursors.down.isDown) this.p2.y += speed * dt;
        }
        else
        {
            this.p1.x = 600 + Math.cos(time * 0.0012) * 240;
            this.p1.y = 600 + Math.sin(time * 0.0016) * 200;
            this.p2.x = 1000 + Math.cos(-time * 0.0014) * 260;
            this.p2.y = 600 + Math.sin(-time * 0.0011) * 220;
        }

        this.p1.x = Phaser.Math.Clamp(this.p1.x, 40, 1560);
        this.p1.y = Phaser.Math.Clamp(this.p1.y, 40, 1160);
        this.p2.x = Phaser.Math.Clamp(this.p2.x, 40, 1560);
        this.p2.y = Phaser.Math.Clamp(this.p2.y, 40, 1160);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
