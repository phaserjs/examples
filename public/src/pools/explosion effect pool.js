class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/deep-space.jpg');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.add.text(400, 30, 'Pooled Impact Ring & Flare Effect Recycler', {
            fontFamily: 'Arial',
            fontSize: '24px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Pre-warmed pool of 20 reusable impact flare sprites — zero GC churn during heavy action!
        this.pool = this.add.group({
            defaultKey: 'flares',
            defaultFrame: 'yellow',
            maxSize: 20
        });

        this.hud = this.add.text(20, 64, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ffcc',
            backgroundColor: '#091526cc',
            padding: { x: 10, y: 8 }
        });

        this.totalSpawned = 0;

        this.input.on('pointerdown', (p) => this.spawnBurst(p.x, p.y));

        //  Auto-trigger bursts so recycling metrics update live
        this.spawnBurst(280, 290);
        this.spawnBurst(520, 330);
        this.time.addEvent({
            delay: 280,
            loop: true,
            callback: () =>
            {
                this.spawnBurst(Phaser.Math.Between(140, 660), Phaser.Math.Between(140, 460));
            }
        });

        this.add.text(400, 562, 'Click anywhere to spawn pooled bursts — watch Allocated stay capped while Total grows!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }

    spawnBurst (x, y)
    {
        const frames = [ 'red', 'yellow', 'blue', 'green', 'white' ];
        const fx = this.pool.get(x, y);

        if (!fx)
        {
            return;
        }

        this.totalSpawned++;
        fx.setFrame(Phaser.Utils.Array.GetRandom(frames));
        fx.setActive(true).setVisible(true).setAlpha(1).setScale(0.25).setBlendMode(Phaser.BlendModes.ADD);

        this.tweens.add({
            targets: fx,
            scale: 2.2,
            alpha: 0,
            duration: 620,
            ease: 'Cubic.easeOut',
            onComplete: () =>
            {
                //  Return cleanly to the pool for immediate reuse
                this.pool.killAndHide(fx);
            }
        });
    }

    update ()
    {
        this.hud.setText(
            `Total Bursts Fired: ${this.totalSpawned}\n` +
            `Pool Allocated:     ${this.pool.getLength()} / ${this.pool.maxSize}\n` +
            `Active Now:         ${this.pool.countActive(true)}\n` +
            `Ready in Pool:      ${this.pool.countActive(false)}`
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
