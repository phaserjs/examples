class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 30, 'Bullet-Time Slow Motion (timeScale Across Systems)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Orbiting tweened star
        this.star = this.add.sprite(400, 300, 'star').setScale(1.1);
        this.tweens.add({
            targets: this.star,
            angle: 360,
            duration: 1200,
            repeat: -1
        });

        //  Arcade Physics bouncing orbs
        this.orbs = this.physics.add.group();
        for (let i = 0; i < 12; i++)
        {
            const a = (i / 12) * Math.PI * 2;
            const orb = this.orbs.create(400 + Math.cos(a) * 160, 300 + Math.sin(a) * 120, 'orb')
                .setScale(1.5)
                .setBounce(1)
                .setCollideWorldBounds(true);
            orb.setVelocity(Math.cos(a) * 280, Math.sin(a) * 280);
        }

        //  Repeating timer spawning subtle pulse rings
        this.pulseCount = 0;
        this.time.addEvent({
            delay: 450,
            loop: true,
            callback: () =>
            {
                this.pulseCount++;
                const ring = this.add.circle(400, 300, 28).setStrokeStyle(3, 0x55ddff, 0.9);
                this.tweens.add({
                    targets: ring,
                    scale: 5,
                    alpha: 0,
                    duration: 700,
                    onComplete: () => ring.destroy()
                });
            }
        });

        //  Notice: Physics world.timeScale is inverted (2.0 = half speed), while time & tweens use 0.25 = quarter speed!
        this.slowMo = false;
        this.speedText = this.add.text(400, 515, 'Speed: 1.0x NORMAL  —  Click anywhere or press SPACE to toggle Bullet-Time', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88eeff'
        }).setOrigin(0.5);

        const toggle = () =>
        {
            this.slowMo = !this.slowMo;
            const factor = this.slowMo ? 0.25 : 1.0;

            this.time.timeScale = factor;
            this.tweens.timeScale = factor;
            this.physics.world.timeScale = 1 / factor;

            this.speedText.setText(
                this.slowMo
                    ? 'Speed: 0.25x BULLET-TIME!  —  Click or press SPACE for Normal'
                    : 'Speed: 1.0x NORMAL  —  Click or press SPACE to toggle Bullet-Time'
            );
            this.speedText.setColor(this.slowMo ? '#ffaa44' : '#88eeff');
        };

        this.input.on('pointerdown', toggle);
        this.input.keyboard.on('keydown-SPACE', toggle);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    physics: {
        default: 'arcade',
        arcade: { debug: false }
    },
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
