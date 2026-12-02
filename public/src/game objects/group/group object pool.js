class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.image('ship', 'assets/sprites/thrust_ship2.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 28, 'Group Object Pool (maxSize, get, killAndHide)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.ship = this.add.sprite(400, 520, 'ship').setScale(2);

        //  Capped object pool holding at most 18 recycled bullet sprites
        this.bullets = this.add.group({
            defaultKey: 'bullet',
            maxSize: 18
        });

        this.statsText = this.add.text(20, 62, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ffcc',
            backgroundColor: '#091526cc',
            padding: { x: 10, y: 8 }
        });

        //  Auto-fire bullets periodically so the pool recycling is immediately active
        this.time.addEvent({
            delay: 110,
            loop: true,
            callback: () => this.fireBullet()
        });

        //  Seed an initial burst across vertical space so the bullet stream is immediately visible
        for (let i = 0; i < 6; i++)
        {
            const b = this.bullets.get(320 + i * 32, 460 - i * 68);
            if (b)
            {
                b.setActive(true).setVisible(true).setScale(2.5).setTint(0x66ffee);
            }
        }

        this.input.on('pointermove', (pointer) =>
        {
            this.ship.x = Phaser.Math.Clamp(pointer.x, 60, 740);
        });

        this.input.on('pointerdown', () => this.fireBullet());
    }

    fireBullet ()
    {
        //  get() returns an inactive pooled bullet or creates a new one until maxSize is reached
        const bullet = this.bullets.get(this.ship.x, this.ship.y - 28);

        if (!bullet)
        {
            return;
        }

        bullet.setActive(true).setVisible(true).setScale(2).setTint(0x66ffee);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  Move ship gently back and forth while bullets recycle at top of screen
        if (!this.input.activePointer.isDown && this.input.activePointer.x === 0)
        {
            this.ship.x = 400 + Math.sin(time * 0.0022) * 260;
        }

        this.bullets.children.forEach((bullet) =>
        {
            if (!bullet.active)
            {
                return;
            }

            bullet.y -= 420 * dt;

            if (bullet.y < -20)
            {
                //  Recycle back into the pool instead of destroying
                this.bullets.killAndHide(bullet);
            }
        });

        this.statsText.setText(
            `Pool Capacity (maxSize): ${this.bullets.maxSize}\n` +
            `Allocated Sprites:       ${this.bullets.getLength()}\n` +
            `Active (In Flight):      ${this.bullets.countActive(true)}\n` +
            `Inactive (Available):    ${this.bullets.countActive(false)}\n` +
            `isFull():                ${this.bullets.isFull()}`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
