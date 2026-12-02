class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('heart', 'assets/sprites/heart.png');
        this.load.atlas('hud', 'assets/ui/dark-ui.png', 'assets/ui/dark-ui.json');
    }

    create ()
    {
        //  World objects affected by camera scroll, zoom, and rotation
        this.add.image(400, 300, 'bg').setScale(1.5);

        for (let i = 0; i < 16; i++)
        {
            const a = (i / 16) * Math.PI * 2;
            this.add.image(400 + Math.cos(a) * 260, 300 + Math.sin(a) * 190, 'star').setScale(0.45);
        }

        this.ship = this.add.sprite(400, 300, 'ship').setScale(1.8);

        //  Phaser 4 Stamp Game Objects render directly in camera viewport space,
        //  ignoring camera scroll, zoom, and rotation — ideal for lightweight HUD icons!
        for (let i = 0; i < 4; i++)
        {
            this.add.stamp(44 + i * 42, 42, 'heart').setScale(0.32);
        }

        this.add.stamp(400, 558, 'hud', 'track-empty').setDisplaySize(420, 24);
        this.energyStamp = this.add.stamp(400, 558, 'hud', 'track-aqua').setDisplaySize(320, 24);

        //  Corner indicator stamped directly to viewport corner
        this.add.stamp(735, 42, 'hud', 'toggle-on').setScale(0.55);
    }

    update (time)
    {
        //  Continuously rotate, zoom, and sway the main camera
        this.cameras.main.setRotation(Math.sin(time * 0.0011) * 0.25);
        this.cameras.main.setZoom(1.0 + Math.sin(time * 0.0017) * 0.2);
        this.cameras.main.setScroll(Math.cos(time * 0.0013) * 70, Math.sin(time * 0.0013) * 50);

        this.ship.rotation = -time * 0.001;
        this.energyStamp.displayWidth = 220 + Math.sin(time * 0.003) * 140;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#090414',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
