class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        const worldW = 2000;
        const worldH = 1400;

        //  Tiled meadow floor + landmark crates so camera movement is obvious
        this.add.tileSprite(worldW / 2, worldH / 2, worldW, worldH, 'bg');

        for (let x = 160; x < worldW; x += 220)
        {
            for (let y = 160; y < worldH; y += 220)
            {
                this.add.image(x, y, 'crate').setAlpha(0.85);
            }
        }

        this.player = this.add.sprite(1000, 700, 'dude').setScale(2);

        const cam = this.cameras.main;
        cam.setBounds(0, 0, worldW, worldH);
        //  Smooth lerp (0.08) + 260x160 central deadzone where player moves freely without scrolling the camera
        cam.startFollow(this.player, true, 0.08, 0.08);
        cam.setDeadzone(260, 160);

        //  Draw a translucent overlay showing the camera's exact deadzone box on screen
        this.deadzoneBox = this.add.rectangle(400, 300, 260, 160, 0x44ccff, 0.12)
            .setStrokeStyle(2, 0x66eeff, 0.9)
            .setScrollFactor(0);

        this.add.text(400, 28, 'Camera Follow with Deadzone & Smooth Lerp', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setScrollFactor(0);

        this.hud = this.add.text(400, 566, 'Use Arrow Keys to walk — camera only scrolls once player exits the cyan deadzone', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setScrollFactor(0);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.manual = false;
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        const speed = 320;

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manual = true;
            if (this.cursors.left.isDown) this.player.x -= speed * dt;
            if (this.cursors.right.isDown) this.player.x += speed * dt;
            if (this.cursors.up.isDown) this.player.y -= speed * dt;
            if (this.cursors.down.isDown) this.player.y += speed * dt;
        }
        else if (!this.manual)
        {
            //  Auto-orbit figure-8 wide enough to push against the deadzone edges
            this.player.x = 1000 + Math.cos(time * 0.0014) * 380;
            this.player.y = 700 + Math.sin(time * 0.0021) * 240;
        }

        this.player.x = Phaser.Math.Clamp(this.player.x, 40, 1960);
        this.player.y = Phaser.Math.Clamp(this.player.y, 40, 1360);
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
