class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Staggered PathFollower Patrol Convoy Along Closed Spline', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Closed figure-8 spline path
        const path = new Phaser.Curves.Path(160, 300);
        path.splineTo([
            250, 140,
            400, 280,
            550, 460,
            660, 300,
            550, 140,
            400, 320,
            250, 460,
            160, 300
        ]);

        //  Render the flight path rail
        const g = this.add.graphics();
        g.lineStyle(3, 0x4488cc, 0.55);
        path.draw(g, 128);

        //  Launch 6 ships spaced evenly along the same Path using startAt!
        const tints = [ 0x66eeff, 0x66ffaa, 0xffee55, 0xffaa44, 0xff66aa, 0xbb88ff ];

        for (let i = 0; i < 6; i++)
        {
            const ship = this.add.follower(path, 0, 0, 'ship')
                .setScale(1.5)
                .setTint(tints[i]);

            ship.startFollow({
                duration: 6000,
                startAt: i / 6,
                repeat: -1,
                rotateToPath: true
            });
        }

        this.add.text(400, 560, '6 PathFollowers sharing 1 Spline Path via startAt: i / 6 and rotateToPath: true', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#aaddff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
