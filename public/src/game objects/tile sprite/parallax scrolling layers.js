class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/ms3-sky.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('trees', 'assets/skies/ms3-trees.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
    }

    create ()
    {
        //  Three stacked TileSprites scrolling at progressively faster speeds
        this.skyLayer = this.add.tileSprite(400, 210, 800, 420, 'sky').setTileScale(1.5, 1.5);
        this.mountainLayer = this.add.tileSprite(400, 355, 800, 307, 'mountains');
        this.treeLayer = this.add.tileSprite(400, 480, 800, 320, 'trees');

        //  Flying player ship bobbing smoothly in the midground
        this.ship = this.add.sprite(200, 260, 'ship').setScale(2);

        this.add.text(400, 30, 'Multi-Layer TileSprite Parallax Scrolling', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.add.text(400, 570, 'Sky: 0.3x  |  Mountains: 1.0x  |  Trees: 2.6x  —  Infinite seamless scrolling', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee99',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        const dt = delta / 16.666;

        this.skyLayer.tilePositionX += 0.3 * dt;
        this.mountainLayer.tilePositionX += 1.0 * dt;
        this.treeLayer.tilePositionX += 2.6 * dt;

        this.ship.y = 250 + Math.sin(time * 0.003) * 35;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a2a38',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
