class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky2.png');
        this.load.image('ship', 'assets/sprites/shmup-baddie.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 28, 'Enemy Wave Recycler Pool (getFirstDead & Reset)', {
            fontFamily: 'Arial',
            fontSize: '23px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Pre-populate a fixed pool of 16 enemy ships — zero allocation during waves!
        this.enemyPool = this.add.group({
            key: 'ship',
            repeat: 15,
            active: false,
            visible: false
        });

        this.enemyPool.children.forEach((enemy) =>
        {
            enemy.setScale(2).setInteractive({ useHandCursor: true });
            enemy.on('pointerdown', () =>
            {
                this.defeated++;
                this.enemyPool.killAndHide(enemy);
            });
        });

        this.defeated = 0;
        this.recycled = 0;

        this.stats = this.add.text(20, 62, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#88ffcc',
            backgroundColor: '#0b1526cc',
            padding: { x: 10, y: 8 }
        });

        //  Spawn enemies periodically by pulling an inactive sprite from the pool
        this.time.addEvent({
            delay: 360,
            loop: true,
            callback: () => this.launchEnemy()
        });

        //  Pre-seed 5 active ships across the screen immediately
        for (let i = 0; i < 5; i++)
        {
            const e = this.launchEnemy();
            if (e) e.x = 200 + i * 110;
        }

        this.add.text(400, 562, 'Click any ship to destroy & recycle it — off-screen ships automatically return to the pool!', {
            fontFamily: 'Arial',
            fontSize: '14px',
            color: '#ffee88'
        }).setOrigin(0.5);
    }

    launchEnemy ()
    {
        const enemy = this.enemyPool.getFirstDead(false);
        if (!enemy)
        {
            return null;
        }

        this.recycled++;
        enemy.setActive(true).setVisible(true);
        enemy.setPosition(830, Phaser.Math.Between(125, 485));
        enemy.setData('speed', Phaser.Math.Between(130, 230));
        enemy.setTint(Phaser.Display.Color.HSVToRGB((this.recycled * 0.13) % 1, 0.5, 1).color);
        return enemy;
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        this.enemyPool.children.forEach((enemy) =>
        {
            if (!enemy.active) return;

            enemy.x -= enemy.getData('speed') * dt;

            if (enemy.x < -40)
            {
                this.enemyPool.killAndHide(enemy);
            }
        });

        this.stats.setText(
            `Pool Size (Fixed): ${this.enemyPool.getLength()}\n` +
            `Active on Screen:  ${this.enemyPool.countActive(true)}\n` +
            `Ready in Pool:     ${this.enemyPool.countActive(false)}\n` +
            `Total Launches:    ${this.recycled}  |  Clicked: ${this.defeated}`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#120820',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
