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

        this.add.text(400, 28, 'One-Way Jump-Through Platforms (checkCollision)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#1b2838'
        }).setOrigin(0.5);

        //  Solid ground floor
        const ground = this.add.rectangle(400, 575, 800, 50, 0x3a7d44);
        this.physics.add.existing(ground, true);

        //  One-way platforms: disable bottom, left, and right collisions so player jumps UP through them
        this.oneWayGroup = this.physics.add.staticGroup();
        const layout = [
            { x: 230, y: 450, w: 220 },
            { x: 560, y: 360, w: 220 },
            { x: 260, y: 265, w: 230 },
            { x: 540, y: 175, w: 210 }
        ];

        for (const p of layout)
        {
            const plat = this.add.rectangle(p.x, p.y, p.w, 18, 0x2a6f97).setStrokeStyle(3, 0x89c2d9);
            this.physics.add.existing(plat, true);

            //  Only collide on the top face!
            plat.body.checkCollision.down = false;
            plat.body.checkCollision.left = false;
            plat.body.checkCollision.right = false;

            this.oneWayGroup.add(plat);
        }

        this.player = this.physics.add.sprite(230, 500, 'dude').setScale(1.6);
        this.player.setCollideWorldBounds(true);

        this.physics.add.collider(this.player, ground);
        this.physics.add.collider(this.player, this.oneWayGroup);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.manual = false;

        this.cursors.up.on('down', () =>
        {
            this.manual = true;

            if (this.player.body.onFloor())
            {
                this.player.setVelocityY(-540);
            }
        });

        this.add.text(400, 574, 'Arrow Keys to move & jump UP through blue platforms (hold DOWN + UP to drop)', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Auto-hop upward when no manual input so the jump-through mechanic is visible immediately
        this.time.addEvent({
            delay: 950,
            loop: true,
            callback: () =>
            {
                if (!this.manual && this.player.body.onFloor())
                {
                    this.player.setVelocityY(-540);
                    this.player.setVelocityX(this.player.x < 400 ? 150 : -150);
                }
            }
        });
    }

    update ()
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown)
        {
            this.manual = true;
        }

        if (this.manual)
        {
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
