class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        //  Lock TileSprite to the screen, then drive tilePosition from camera scroll
        //  for an infinite world backdrop using only a single 800x600 quad!
        this.spaceBg = this.add.tileSprite(400, 300, 800, 600, 'bg').setScrollFactor(0);

        //  Scatter landmark stars across a large 2400x1800 world
        for (let i = 0; i < 45; i++)
        {
            const x = Phaser.Math.Between(100, 2300);
            const y = Phaser.Math.Between(100, 1700);
            this.add.image(x, y, 'star').setScale(Phaser.Math.FloatBetween(0.25, 0.55)).setAlpha(0.8);
        }

        this.ship = this.add.sprite(1200, 900, 'ship').setScale(1.8);

        this.cameras.main.setBounds(0, 0, 2400, 1800);
        this.cameras.main.startFollow(this.ship, true, 0.08, 0.08);

        this.cursors = this.input.keyboard.createCursorKeys();

        this.add.text(400, 28, 'Camera-Synced Infinite TileSprite Backdrop', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setScrollFactor(0);

        this.hud = this.add.text(400, 566, 'Use Arrow Keys to fly (auto-cruising until pressed)', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#88eeff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setScrollFactor(0);

        this.manualControl = false;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const speed = 260;

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vx = 0;
            let vy = 0;
            if (this.cursors.left.isDown) vx -= 1;
            if (this.cursors.right.isDown) vx += 1;
            if (this.cursors.up.isDown) vy -= 1;
            if (this.cursors.down.isDown) vy += 1;

            if (vx !== 0 || vy !== 0)
            {
                const angle = Math.atan2(vy, vx);
                this.ship.x = Phaser.Math.Clamp(this.ship.x + Math.cos(angle) * speed * dt, 40, 2360);
                this.ship.y = Phaser.Math.Clamp(this.ship.y + Math.sin(angle) * speed * dt, 40, 1760);
                this.ship.rotation = angle + Math.PI / 2;
            }
        }
        else
        {
            //  Smooth figure-8 auto-cruise so the infinite parallax is immediately visible
            const prevX = this.ship.x;
            const prevY = this.ship.y;
            this.ship.x = 1200 + Math.cos(time * 0.0008) * 520;
            this.ship.y = 900 + Math.sin(time * 0.0016) * 320;
            this.ship.rotation = Math.atan2(this.ship.y - prevY, this.ship.x - prevX) + Math.PI / 2;
        }

        //  Sync TileSprite offset with the camera at 0.5x parallax speed
        this.spaceBg.tilePositionX = this.cameras.main.scrollX * 0.5;
        this.spaceBg.tilePositionY = this.cameras.main.scrollY * 0.5;

        this.hud.setText(
            `Camera scroll: (${Math.round(this.cameras.main.scrollX)}, ${Math.round(this.cameras.main.scrollY)})  —  Arrow keys to fly`
        );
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
