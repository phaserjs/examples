class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.image('platform', 'assets/sprites/platform.png');
        this.load.spritesheet('dude', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('diamond', 'assets/sprites/diamond.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Three-tier level floors
        this.ground = this.physics.add.staticGroup();
        this.ground.create(400, 514, 'platform').setDisplaySize(800, 42).refreshBody();

        //  Upper platforms (one-way pass-through when climbing ladders)
        this.upperPlatforms = this.physics.add.staticGroup();
        this.upperPlatforms.create(400, 362, 'platform').setDisplaySize(640, 26).refreshBody();
        this.upperPlatforms.create(400, 212, 'platform').setDisplaySize(500, 26).refreshBody();

        //  Ladders (left lower-to-mid, center full height, right mid-to-top)
        this.ladders = [
            { x: 190, top: 348, bottom: 493, w: 46, color: 0xe9b44c },
            { x: 400, top: 198, bottom: 493, w: 46, color: 0xf4c95d },
            { x: 590, top: 198, bottom: 348, w: 46, color: 0xe9b44c }
        ];

        const lg = this.add.graphics();
        for (const lad of this.ladders)
        {
            //  Side rails
            lg.fillStyle(0x8c5319, 1);
            lg.fillRect(lad.x - lad.w / 2, lad.top, 6, lad.bottom - lad.top);
            lg.fillRect(lad.x + lad.w / 2 - 6, lad.top, 6, lad.bottom - lad.top);
            //  Golden rungs
            lg.fillStyle(lad.color, 1);
            for (let y = lad.top + 12; y < lad.bottom - 4; y += 22)
            {
                lg.fillRect(lad.x - lad.w / 2 + 5, y, lad.w - 10, 5);
            }
        }

        //  Collectibles on the upper tiers
        this.add.image(270, 174, 'star').setScale(0.38);
        this.add.image(520, 174, 'star').setScale(0.38);
        this.add.image(280, 326, 'diamond').setScale(1.1);
        this.add.image(510, 326, 'diamond').setScale(1.1);

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('dude', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'dude', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('dude', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Player starting partway up the center ladder so climbing is immediately obvious
        this.player = this.physics.add.sprite(400, 415, 'dude', 4).setScale(1.15);
        this.player.setCollideWorldBounds(true);
        this.player.body.setGravityY(1000);

        this.physics.add.collider(this.player, this.ground);
        this.physics.add.collider(this.player, this.upperPlatforms, null, (player, plat) =>
        {
            //  Pass smoothly through upper floors while climbing or rising from below
            if (this.isClimbing)
            {
                return false;
            }
            return player.body.velocity.y >= 0 && player.body.bottom <= plat.body.top + 12;
        });

        //  Header & Climbing Status HUD
        this.add.text(400, 28, 'Climbing', {
            fontFamily: 'Arial',
            fontSize: '24px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#1a0a00',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.statusText = this.add.text(400, 72, 'CLIMBING LADDER  |  GRAVITY: OFF', {
            fontFamily: 'monospace',
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffd166',
            backgroundColor: '#1a100acc',
            padding: { x: 10, y: 4 }
        }).setOrigin(0.5);

        this.add.text(400, 566, 'UP / DOWN to climb ladders (slower, gravity disabled)  •  LEFT / RIGHT to walk  •  SPACE to jump off', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  State & controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.isClimbing = true;
        this.player.body.setAllowGravity(false);
        this.manual = false;
        this.demoStep = 0;

        this.input.keyboard.on('keydown', () =>
        {
            this.manual = true;
        });
    }

    findLadder ()
    {
        const feetY = this.player.y + this.player.displayHeight * 0.5;
        for (const lad of this.ladders)
        {
            const dx = Math.abs(this.player.x - lad.x);
            if (dx < 26 && feetY >= lad.top - 6 && feetY <= lad.bottom + 8)
            {
                return lad;
            }
        }
        return null;
    }

    update ()
    {
        const halfH = this.player.displayHeight * 0.5;
        const feetY = this.player.y + halfH;
        const ladder = this.findLadder();
        let moveX = 0;
        let moveY = 0;
        let jumpPressed = false;

        if (!this.manual)
        {
            //  Auto-demo: climbs central ladder up to top tier, walks to right ladder, climbs down, loops
            if (this.demoStep === 0)
            {
                moveY = -1;
                if (feetY <= 200)
                {
                    this.demoStep = 1;
                }
            }
            else if (this.demoStep === 1)
            {
                moveX = 1;
                if (this.player.x >= 590)
                {
                    this.demoStep = 2;
                }
            }
            else if (this.demoStep === 2)
            {
                moveY = 1;
                if (feetY >= 348)
                {
                    this.demoStep = 3;
                }
            }
            else if (this.demoStep === 3)
            {
                moveX = -1;
                if (this.player.x <= 400)
                {
                    this.demoStep = 4;
                }
            }
            else if (this.demoStep === 4)
            {
                moveY = 1;
                if (feetY >= 490)
                {
                    this.demoStep = 0;
                }
            }
        }
        else
        {
            if (this.cursors.left.isDown) moveX = -1;
            else if (this.cursors.right.isDown) moveX = 1;
            if (this.cursors.up.isDown) moveY = -1;
            else if (this.cursors.down.isDown) moveY = 1;
            jumpPressed = Phaser.Input.Keyboard.JustDown(this.spaceKey);
        }

        //  Enter climbing mode when pressing UP/DOWN within the ladder's vertical span
        if (ladder && ((moveY < 0 && feetY > ladder.top + 2) || (moveY > 0 && feetY < ladder.bottom - 2)))
        {
            this.isClimbing = true;
            this.player.body.setAllowGravity(false);
            this.player.x = Phaser.Math.Linear(this.player.x, ladder.x, 0.25);
        }

        if (this.isClimbing)
        {
            if (!ladder || jumpPressed)
            {
                this.isClimbing = false;
                this.player.body.setAllowGravity(true);
                if (jumpPressed)
                {
                    this.player.setVelocityY(-440);
                }
            }
            else
            {
                //  Slower climbing movement with alternating rung sway
                this.player.setVelocity(moveX * 85, moveY * 150);
                if (moveY !== 0)
                {
                    this.player.setAngle(Math.sin(this.player.y * 0.16) * 7);
                }
                else
                {
                    this.player.setAngle(0);
                }

                if (moveX < 0)
                {
                    this.player.anims.play('dude-left', true);
                }
                else if (moveX > 0)
                {
                    this.player.anims.play('dude-right', true);
                }
                else
                {
                    this.player.anims.play('dude-turn');
                }

                //  Step off cleanly at the top of the ladder
                if (moveY < 0 && feetY <= ladder.top)
                {
                    this.player.y = ladder.top - halfH;
                    this.isClimbing = false;
                    this.player.body.setAllowGravity(true);
                    this.player.setVelocityY(0);
                    this.player.setAngle(0);
                }
                //  Step off cleanly at bottom
                if (moveY > 0 && feetY >= ladder.bottom)
                {
                    this.player.y = ladder.bottom - halfH;
                    this.isClimbing = false;
                    this.player.body.setAllowGravity(true);
                    this.player.setVelocityY(0);
                    this.player.setAngle(0);
                }
            }
        }
        else
        {
            this.player.setAngle(0);
            this.player.setVelocityX(moveX * 220);
            if (moveX < 0)
            {
                this.player.anims.play('dude-left', true);
            }
            else if (moveX > 0)
            {
                this.player.anims.play('dude-right', true);
            }
            else
            {
                this.player.anims.play('dude-turn');
            }
            if (jumpPressed && this.player.body.blocked.down)
            {
                this.player.setVelocityY(-460);
            }
        }

        if (this.isClimbing)
        {
            this.statusText.setText('CLIMBING LADDER  |  SPEED: 150 px/s  |  GRAVITY: OFF').setColor('#ffd166');
        }
        else
        {
            this.statusText.setText('WALKING ON FLOOR  |  SPEED: 220 px/s  |  GRAVITY: ON').setColor('#a8dadc');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
