//  Mothership manages the red mystery saucer that periodically sweeps across
//  the top of the screen for randomized bonus points.

export default class Mothership extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene)
    {
        super(scene, -60, 68, 'mothership');

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setScale(1.2);
        this.deactivate();

        this.nextSpawnTime = scene.time.now + Phaser.Math.Between(12000, 18000);
    }

    launch ()
    {
        const fromLeft = Phaser.Math.Between(0, 1) === 0;
        const startX = fromLeft ? -40 : 840;
        const velocityX = fromLeft ? 150 : -150;

        this.setPosition(startX, 68);
        this.setActive(true).setVisible(true);
        this.body.enable = true;
        this.setVelocity(velocityX, 0);
    }

    deactivate ()
    {
        this.setActive(false).setVisible(false);
        this.body.enable = false;
        this.setVelocity(0, 0);
    }

    destroyAndScore ()
    {
        const mx = this.x;
        const my = this.y;

        this.deactivate();

        const bonus = Phaser.Utils.Array.GetRandom([ 50, 100, 150, 300 ]);

        //  Floating mystery bonus score popup
        const popup = this.scene.add.bitmapText(mx, my, 'arcade', String(bonus), 18)
            .setOrigin(0.5)
            .setTint(0xff3344)
            .setDepth(15);

        this.scene.tweens.add({
            targets: popup,
            y: my - 26,
            alpha: 0,
            duration: 900,
            onComplete: () => popup.destroy()
        });

        return { bonus, x: mx, y: my };
    }

    update (time, allowSpawn)
    {
        //  Disable once the saucer completes its flyby across the screen
        if (this.active && (this.x < -70 || this.x > 870))
        {
            this.deactivate();
            return;
        }

        if (allowSpawn && !this.active && time >= this.nextSpawnTime)
        {
            this.launch();
            this.nextSpawnTime = time + Phaser.Math.Between(16000, 24000);
        }
    }
}
