class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/spookysky.jpg');
        this.load.image('trees', 'assets/skies/ms3-trees.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.trees = this.add.tileSprite(400, 445, 800, 320, 'trees');

        this.add.text(400, 30, 'Animation timeScale Driven Dynamically by Speed', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.anims.create({
            key: 'knight-run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 10,
            repeat: -1
        });

        this.knight = this.add.sprite(400, 480, 'knight').setScale(3.6).setOrigin(0.5, 1);
        this.knight.play('knight-run');

        //  Speed gauge bar
        this.add.rectangle(400, 108, 420, 22, 0x0b1628, 0.85).setStrokeStyle(2, 0x66ccff);
        this.speedBar = this.add.rectangle(192, 108, 200, 16, 0x55ee88).setOrigin(0, 0.5);
        this.speedLabel = this.add.text(400, 140, '', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffee88'
        }).setOrigin(0.5);

        this.targetSpeed = 1.4;
        this.currentSpeed = 1.4;
        this.manual = false;

        this.input.on('pointermove', (p) =>
        {
            this.manual = true;
            this.targetSpeed = Phaser.Math.Clamp((p.x / 800) * 2.8, 0.2, 2.8);
        });

        this.add.text(400, 564, 'Move pointer left (slow jog) to right (full sprint) — anims.timeScale & parallax sync together', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
    }

    update (time, delta)
    {
        if (!this.manual)
        {
            this.targetSpeed = 1.4 + Math.sin(time * 0.0018) * 1.1;
        }

        this.currentSpeed = Phaser.Math.Linear(this.currentSpeed, this.targetSpeed, 0.08);

        //  Match sprite run cadence directly to ground scroll speed
        this.knight.anims.timeScale = this.currentSpeed;
        this.trees.tilePositionX += this.currentSpeed * 2.8 * (delta / 16.666);

        const ratio = Phaser.Math.Percent(this.currentSpeed, 0.2, 2.8);
        this.speedBar.width = 416 * ratio;
        this.speedBar.fillColor = ratio > 0.72 ? 0xffaa33 : (ratio > 0.35 ? 0x55ee88 : 0x55aaff);

        const pace = this.currentSpeed > 2.0 ? 'SPRINT' : (this.currentSpeed > 0.9 ? 'RUN' : 'JOG');
        this.speedLabel.setText(`anims.timeScale: ${this.currentSpeed.toFixed(2)}x  (${pace})`);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#101828',
    pixelArt: true,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
