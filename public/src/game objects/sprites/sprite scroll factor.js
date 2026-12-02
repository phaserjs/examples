class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/spookysky.jpg');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('heart', 'assets/sprites/heart.png');
    }

    create ()
    {
        //  Fixed background sky (scrollFactor = 0 — never moves with camera)
        this.add.image(400, 300, 'sky').setScrollFactor(0);

        //  Distant mountain layer (scrollFactor = 0.25 — slow parallax)
        for (let i = 0; i < 4; i++)
        {
            this.add.sprite(i * 800, 390, 'mountains')
                .setOrigin(0, 0.5)
                .setScrollFactor(0.25);
        }

        //  Midground floating stars (scrollFactor = 0.6)
        for (let i = 0; i < 16; i++)
        {
            this.add.sprite(120 + i * 160, 170 + (i % 3) * 55, 'star')
                .setScale(0.45)
                .setScrollFactor(0.6);
        }

        //  Foreground world crates (scrollFactor = 1.0 — full camera speed)
        for (let i = 0; i < 24; i++)
        {
            this.add.sprite(80 + i * 140, 490, 'crate')
                .setScrollFactor(1);
        }

        //  Screen-locked HUD elements (scrollFactor = 0)
        for (let i = 0; i < 3; i++)
        {
            this.add.sprite(42 + i * 44, 38, 'heart')
                .setScale(0.32)
                .setScrollFactor(0);
        }

        this.camText = this.add.text(400, 34, 'Sprite setScrollFactor() Parallax & Fixed HUD', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setScrollFactor(0);

        this.add.text(400, 566, 'HUD Hearts: 0.0  |  Mountains: 0.25  |  Stars: 0.60  |  Crates: 1.00', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee99',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5).setScrollFactor(0);

        this.cameras.main.setBounds(0, 0, 2400, 600);
    }

    update (time)
    {
        //  Smoothly pan camera left and right across the 2400px world
        this.cameras.main.scrollX = 800 + Math.sin(time * 0.0007) * 800;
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
