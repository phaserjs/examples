class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Moving Platform Carrying a Standing Player', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#1b2838'
        }).setOrigin(0.5);

        //  Solid ground
        const ground = this.add.rectangle(400, 576, 800, 48, 0x3b7a45);
        this.physics.add.existing(ground, true);

        //  Horizontal moving platform (immovable dynamic body with no gravity)
        this.platH = this.add.rectangle(400, 420, 190, 22, 0xd97706).setStrokeStyle(3, 0xfef08a);
        this.physics.add.existing(this.platH);
        this.platH.body.setImmovable(true).setAllowGravity(false);
        this.platH.setData('prevX', this.platH.x);

        //  Vertical elevator platform
        this.platV = this.add.rectangle(640, 310, 150, 22, 0x2563eb).setStrokeStyle(3, 0xbfdbfe);
        this.physics.add.existing(this.platV);
        this.platV.body.setImmovable(true).setAllowGravity(false);

        this.player = this.physics.add.sprite(400, 360, 'dude').setScale(1.6);
        this.player.setCollideWorldBounds(true);

        this.standingPlatform = null;

        this.physics.add.collider(this.player, ground);
        this.physics.add.collider(this.player, [ this.platH, this.platV ], (player, plat) =>
        {
            if (player.body.touching.down && plat.body.touching.up)
            {
                this.standingPlatform = plat;
            }
        });

        this.cursors = this.input.keyboard.createCursorKeys();

        this.add.text(400, 574, 'Arrow Keys to walk & jump — standing on the amber platform carries you automatically!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff'
        }).setOrigin(0.5);
    }

    update (time)
    {
        //  Drive horizontal platform smoothly and compute exact frame deltaX
        const prevX = this.platH.x;
        this.platH.x = 340 + Math.sin(time * 0.0018) * 190;
        const deltaX = this.platH.x - prevX;

        //  Drive vertical elevator platform
        this.platV.y = 300 + Math.sin(time * 0.0022) * 120;

        //  Carry player horizontally when standing on the horizontal platform
        if (this.standingPlatform === this.platH && this.player.body.touching.down)
        {
            this.player.x += deltaX;
        }
        this.standingPlatform = null;

        if (this.cursors.left.isDown)
        {
            this.player.setVelocityX(-230);
            this.player.setFlipX(true);
        }
        else if (this.cursors.right.isDown)
        {
            this.player.setVelocityX(230);
            this.player.setFlipX(false);
        }
        else
        {
            this.player.setVelocityX(0);
        }

        if (Phaser.Input.Keyboard.JustDown(this.cursors.up) && (this.player.body.blocked.down || this.player.body.touching.down))
        {
            this.player.setVelocityY(-520);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 980 },
            debug: false
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
