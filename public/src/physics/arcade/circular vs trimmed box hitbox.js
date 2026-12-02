class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('spikedball', 'assets/sprites/spikedball.png');
        this.load.image('spaceman', 'assets/sprites/exocet_spaceman.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Arcade Hitboxes: Default vs Trimmed Box vs setCircle()', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  1. Default full-texture rectangle body (includes transparent padding)
        const s1 = this.physics.add.sprite(170, 280, 'spikedball').setScale(1.3);
        s1.setCollideWorldBounds(true).setBounce(1).setVelocity(90, 120);
        this.add.text(170, 490, 'Default Box\n(Full Texture Bounds)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffaaaa',
            align: 'center'
        }).setOrigin(0.5);

        //  2. Trimmed box using setBodySize() + setOffset() for forgiving player hitboxes
        const s2 = this.physics.add.sprite(400, 280, 'spaceman').setScale(0.85);
        s2.setBodySize(76, 125).setOffset(38, 28);
        s2.setCollideWorldBounds(true).setBounce(1).setVelocity(-110, 95);
        this.add.text(400, 490, 'Trimmed Box\nsetBodySize() + setOffset()', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#99ffbb',
            align: 'center'
        }).setOrigin(0.5);

        //  3. Circular body using setCircle(radius, offsetX, offsetY)
        const s3 = this.physics.add.sprite(630, 280, 'spikedball').setScale(1.3);
        s3.setCircle(36, 12, 12);
        s3.setCollideWorldBounds(true).setBounce(1).setVelocity(-95, -110);
        this.add.text(630, 490, 'Circular Body\nsetCircle(36, 12, 12)', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#88ddff',
            align: 'center'
        }).setOrigin(0.5);

        this.physics.add.collider([ s1, s2, s3 ], [ s1, s2, s3 ]);

        this.add.text(400, 560, 'Arcade Physics debug: true draws exact collision shapes & velocity vectors', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    physics: {
        default: 'arcade',
        arcade: {
            debug: true,
            debugShowBody: true,
            debugShowVelocity: true,
            debugBodyColor: 0x44ffcc
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
