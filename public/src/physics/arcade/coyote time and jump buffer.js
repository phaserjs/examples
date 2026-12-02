class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Platformer Game Feel: Coyote Time & Jump Buffering', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Two ledges separated by a wide jump gap
        this.platforms = this.physics.add.staticGroup();
        const ledges = [
            { x: 170, y: 420, w: 280, h: 28 },
            { x: 630, y: 420, w: 280, h: 28 },
            { x: 400, y: 575, w: 800, h: 50 }
        ];

        for (const l of ledges)
        {
            const rect = this.add.rectangle(l.x, l.y, l.w, l.h, 0x2d4a6e).setStrokeStyle(3, 0x77bbff);
            this.physics.add.existing(rect, true);
            this.platforms.add(rect);
        }

        this.player = this.physics.add.sprite(180, 360, 'dude').setScale(1.6);
        this.player.setCollideWorldBounds(true);
        this.physics.add.collider(this.player, this.platforms);

        //  Game-feel timing windows (in milliseconds)
        this.COYOTE_MS = 140;
        this.BUFFER_MS = 140;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;

        //  HUD meters visualizing both grace timers in real time
        this.add.text(28, 76, 'Coyote Window (140ms):', { fontFamily: 'monospace', fontSize: '14px', color: '#88ffaa' });
        this.add.rectangle(290, 84, 160, 14, 0x111a26).setStrokeStyle(1, 0x88ffaa);
        this.coyoteBar = this.add.rectangle(211, 84, 158, 10, 0x55ee88).setOrigin(0, 0.5);

        this.add.text(28, 104, 'Jump Buffer (140ms):', { fontFamily: 'monospace', fontSize: '14px', color: '#ffee66' });
        this.add.rectangle(290, 112, 160, 14, 0x111a26).setStrokeStyle(1, 0xffee66);
        this.bufferBar = this.add.rectangle(211, 112, 0, 10, 0xffdd44).setOrigin(0, 0.5);

        this.eventLabel = this.add.text(400, 165, 'Run off a ledge and press UP/SPACE slightly late (Coyote) or early before landing (Buffer)!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cceeff'
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey('SPACE');

        //  Start Jump Buffer timer whenever jump is pressed
        const bufferJump = () =>
        {
            this.jumpBufferTimer = this.BUFFER_MS;
        };

        //  Variable jump height: releasing jump early cuts upward velocity
        const cutJump = () =>
        {
            if (this.player.body.velocity.y < -180)
            {
                this.player.setVelocityY(this.player.body.velocity.y * 0.45);
            }
        };

        this.cursors.up.on('down', bufferJump);
        this.spaceKey.on('down', bufferJump);
        this.cursors.up.on('up', cutJump);
        this.spaceKey.on('up', cutJump);
    }

    update (time, delta)
    {
        //  Horizontal movement
        if (this.cursors.left.isDown)
        {
            this.player.setVelocityX(-260);
            this.player.setFlipX(true);
        }
        else if (this.cursors.right.isDown)
        {
            this.player.setVelocityX(260);
            this.player.setFlipX(false);
        }
        else
        {
            this.player.setVelocityX(0);
        }

        //  1. Refresh Coyote Time while grounded; count down once airborne
        if (this.player.body.onFloor())
        {
            this.coyoteTimer = this.COYOTE_MS;
        }
        else
        {
            this.coyoteTimer = Math.max(0, this.coyoteTimer - delta);
        }

        //  2. Execute jump whenever BOTH timers are active
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0)
        {
            const wasCoyote = !this.player.body.onFloor();
            this.player.setVelocityY(-540);
            this.coyoteTimer = 0;
            this.jumpBufferTimer = 0;

            this.eventLabel.setText(wasCoyote ? 'COYOTE JUMP SAVED YOU!' : 'CRISP JUMP!');
            this.eventLabel.setColor(wasCoyote ? '#66ffaa' : '#ffee88');
        }
        else if (this.jumpBufferTimer > 0)
        {
            //  3. Count down any buffered jump window
            this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - delta);
        }

        this.coyoteBar.width = 158 * (this.coyoteTimer / this.COYOTE_MS);
        this.bufferBar.width = 158 * (this.jumpBufferTimer / this.BUFFER_MS);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 1150 },
            debug: false
        }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
