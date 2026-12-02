class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/grass.jpg');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('car', 'assets/sprites/car-yellow.png');
    }

    create ()
    {
        const worldW = 2000;
        const worldH = 1500;

        this.add.tileSprite(worldW / 2, worldH / 2, worldW, worldH, 'bg');

        //  Scatter crates and collectible stars around the 2000x1500 arena
        for (let i = 0; i < 30; i++)
        {
            this.add.image(
                Phaser.Math.Between(120, worldW - 120),
                Phaser.Math.Between(120, worldH - 120),
                i % 3 === 0 ? 'star' : 'crate'
            ).setScale(i % 3 === 0 ? 0.65 : 1);
        }

        this.car = this.add.sprite(1000, 750, 'car');

        //  Main gameplay camera following the car
        const mainCam = this.cameras.main;
        mainCam.setBounds(0, 0, worldW, worldH);
        mainCam.startFollow(this.car, true, 0.1, 0.1);

        //  Corner minimap camera showing the entire world zoomed out
        const miniW = 200;
        const miniH = 150;
        this.minimap = this.cameras.add(584, 16, miniW, miniH)
            .setZoom(0.1)
            .setName('minimap')
            .setBackgroundColor(0x0b1a10)
            .centerOn(worldW / 2, worldH / 2);

        //  Bright player dot visible ONLY in the minimap so the car stands out cleanly
        this.miniDot = this.add.circle(this.car.x, this.car.y, 55, 0xff3355);
        mainCam.ignore(this.miniDot);

        //  HUD text & minimap border ignored by the minimap camera itself
        const hudLayer = this.add.layer();
        hudLayer.add(this.add.rectangle(584 + miniW / 2, 16 + miniH / 2, miniW + 4, miniH + 4)
            .setStrokeStyle(3, 0xffffff)
            .setScrollFactor(0));

        hudLayer.add(this.add.text(20, 18, 'Minimap Camera + camera.ignore()', {
            fontFamily: 'Arial',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setScrollFactor(0));

        hudLayer.add(this.add.text(20, 560, 'Top-right minimap renders the full 2000x1500 world with a dedicated player blip', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88',
            stroke: '#000000',
            strokeThickness: 3
        }).setScrollFactor(0));

        this.minimap.ignore(hudLayer);
    }

    update (time)
    {
        const prevX = this.car.x;
        const prevY = this.car.y;

        this.car.x = 1000 + Math.cos(time * 0.001) * 720;
        this.car.y = 750 + Math.sin(time * 0.0017) * 500;
        this.car.rotation = Math.atan2(this.car.y - prevY, this.car.x - prevX);

        this.miniDot.setPosition(this.car.x, this.car.y);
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
