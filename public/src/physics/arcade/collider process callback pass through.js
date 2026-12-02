class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space2.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
        this.load.image('crate', 'assets/sprites/crate.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Collider processCallback: Ghost / Dash Phase-Through', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Wall of crates across the center
        this.wall = this.physics.add.staticGroup();
        for (let y = 130; y <= 470; y += 68)
        {
            this.wall.create(400, y, 'crate');
        }

        this.player = this.physics.add.sprite(180, 300, 'dude').setScale(2);
        this.player.setCollideWorldBounds(true);
        this.player.setBounce(1);
        this.player.setVelocity(260, 70);

        this.ghostMode = false;

        //  4th argument (processCallback): return false to skip physical separation completely!
        this.physics.add.collider(
            this.player,
            this.wall,
            () =>
            {
                this.cameras.main.shake(90, 0.005);
            },
            () => !this.ghostMode
        );

        this.status = this.add.text(400, 540, 'Mode: SOLID (Bounces off crates)  —  Click or press SPACE to toggle Ghost Phase', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        const toggleGhost = () =>
        {
            this.ghostMode = !this.ghostMode;
            this.player.setAlpha(this.ghostMode ? 0.45 : 1);
            this.player.setTint(this.ghostMode ? 0x66eeff : 0xffffff);
            if (!this.ghostMode)
            {
                this.player.clearTint();
            }
            this.status.setText(
                this.ghostMode
                    ? 'Mode: GHOST PHASE (processCallback returns false -> passes right through!)'
                    : 'Mode: SOLID (Bounces off crates)  —  Click or press SPACE to toggle Ghost Phase'
            );
        };

        this.input.on('pointerdown', toggleGhost);
        this.input.keyboard.on('keydown-SPACE', toggleGhost);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
