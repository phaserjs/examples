class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/games/interphase/body-direction/');

        this.load.image('ball', 'ball.png');
    }

    create ()
    {
        this.ball = this.physics.add.image(100, 100, 'ball');

        this.ball.setBounce(0.98);
        this.ball.setVelocity(100, 0);
        this.ball.setCollideWorldBounds(true);

        this.angleLine = new Phaser.Geom.Line();

        this.graphics = this.add.graphics();

        this.text = this.add.text(20, 20, '', { fontFamily: 'Courier', fontSize: '16px', fontStyle: 'bold', color: '#ffffff' });
    }

    update ()
    {
        const body = this.ball.body;

        //  Start the line at the centre of the body, point it along the body's angle and make it half as long as its speed
        Phaser.Geom.Line.SetToAngle(this.angleLine, body.center.x, body.center.y, body.angle, body.speed / 2);

        this.graphics.clear();
        this.graphics.lineStyle(1, 0x00ff00);
        this.graphics.strokeLineShape(this.angleLine);

        this.text.setText('Speed: ' + body.speed.toFixed(2));
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#754c24',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 100 }
        }
    },
    scene: Example
};

const game = new Phaser.Game(config);
