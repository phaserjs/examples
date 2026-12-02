class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('dude', 'assets/sprites/phaser-dude.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Normalized 8-Way Movement (WASD + Arrow Keys)', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.player = this.add.sprite(400, 300, 'dude').setScale(2.2);
        this.vecGfx = this.add.graphics();
        this.moveVec = new Phaser.Math.Vector2(1, 0);
        this.speed = 240;

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');

        this.info = this.add.text(400, 545, 'Hold WASD or Arrow Keys — diagonals are normalized to exact speed 240 px/s', {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#88ffcc'
        }).setOrigin(0.5);

        //  Draw directional speed ring around the player for clarity
        this.ring = this.add.circle(400, 300, 72).setStrokeStyle(2, 0x4488cc, 0.45);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        let dx = 0;
        let dy = 0;

        if (this.cursors.left.isDown || this.wasd.A.isDown) dx -= 1;
        if (this.cursors.right.isDown || this.wasd.D.isDown) dx += 1;
        if (this.cursors.up.isDown || this.wasd.W.isDown) dy -= 1;
        if (this.cursors.down.isDown || this.wasd.S.isDown) dy += 1;

        this.moveVec.set(dx, dy);

        //  Normalize diagonal input (e.g. [1, 1] -> [0.707, 0.707]) so diagonal speed isn't 1.41x faster!
        if (this.moveVec.lengthSq() > 0)
        {
            this.moveVec.normalize();
            this.player.x = Phaser.Math.Clamp(this.player.x + this.moveVec.x * this.speed * dt, 50, 750);
            this.player.y = Phaser.Math.Clamp(this.player.y + this.moveVec.y * this.speed * dt, 90, 500);
        }
        else
        {
            //  Gentle demo rotation of the direction vector when idle
            const a = time * 0.002;
            this.moveVec.set(Math.cos(a), Math.sin(a));
        }

        this.ring.setPosition(this.player.x, this.player.y);

        //  Draw normalized unit direction vector arrow
        this.vecGfx.clear();
        this.vecGfx.lineStyle(4, 0x55ff99, 0.95);
        this.vecGfx.lineBetween(
            this.player.x,
            this.player.y,
            this.player.x + this.moveVec.x * 72,
            this.player.y + this.moveVec.y * 72
        );
        this.vecGfx.fillStyle(0xffee55, 1);
        this.vecGfx.fillCircle(this.player.x + this.moveVec.x * 72, this.player.y + this.moveVec.y * 72, 6);

        this.info.setText(
            `Normalized Vector: (${this.moveVec.x.toFixed(2)}, ${this.moveVec.y.toFixed(2)})  |  ` +
            `Length: ${this.moveVec.length().toFixed(2)}  |  WASD / Arrows`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e26',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
