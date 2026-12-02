import Enemy from './Enemy.js';

//  WaveManager handles enemy wave pacing, timed spawning, and the pooled
//  enemy projectile group so the main Game scene stays focused on coordination.

export default class WaveManager
{
    constructor (scene)
    {
        this.scene = scene;

        this.wave = 1;
        this.enemiesToSpawn = 0;
        this.isTransitioning = false;
        this.spawnTimer = null;

        this.enemies = scene.physics.add.group();

        //  Pooled enemy plasma orbs
        this.bullets = scene.physics.add.group({
            defaultKey: 'laserBolts',
            maxSize: 50
        });
    }

    startWave (waveNumber, onWaveStart)
    {
        this.wave = waveNumber;
        this.isTransitioning = false;
        this.enemiesToSpawn = 8 + (this.wave * 4);

        if (onWaveStart)
        {
            onWaveStart(this.wave);
        }

        if (this.spawnTimer)
        {
            this.spawnTimer.remove();
        }

        const spawnDelay = Math.max(480, 1150 - ((this.wave - 1) * 110));

        this.spawnTimer = this.scene.time.addEvent({
            delay: spawnDelay,
            callback: this.spawnNextEnemy,
            callbackScope: this,
            repeat: this.enemiesToSpawn - 1
        });
    }

    spawnNextEnemy ()
    {
        if (!this.scene.player.isAlive)
        {
            return;
        }

        this.enemiesToSpawn--;

        //  Introduce heavy gunships from wave 2 onward
        const roll = Phaser.Math.Between(1, 100);
        let type = 'small';

        if (this.wave >= 2 && roll > 82)
        {
            type = 'big';
        }
        else if (roll > 52)
        {
            type = 'medium';
        }

        const x = type === 'big' ? Phaser.Math.Between(88, 424) : Phaser.Math.Between(48, 464);
        const y = type === 'big' ? -44 : -26;

        const enemy = new Enemy(this.scene, x, y, type, this.wave, this);
        this.enemies.add(enemy);
        enemy.launch();
    }

    spawnEnemyOrb (x, y, vx, vy)
    {
        const orb = this.bullets.get(x, y);

        if (!orb)
        {
            return;
        }

        orb.setActive(true).setVisible(true);
        orb.body.enable = true;
        orb.setPosition(x, y);
        orb.setScale(1.8).setDepth(4);
        orb.body.setCircle(4, 4, 4);
        orb.play('enemyOrb');
        orb.setVelocity(vx, vy);
    }

    disableBullet (bullet)
    {
        bullet.setActive(false).setVisible(false);
        bullet.body.enable = false;
        bullet.setVelocity(0, 0);
    }

    stop ()
    {
        if (this.spawnTimer)
        {
            this.spawnTimer.remove();
            this.spawnTimer = null;
        }
    }

    update (onWaveCleared)
    {
        //  Recycle off-screen enemy projectiles
        this.bullets.children.forEach((bullet) =>
        {
            if (bullet.active && (bullet.y > 660 || bullet.y < -20 || bullet.x < -20 || bullet.x > 532))
            {
                this.disableBullet(bullet);
            }
        });

        //  When all enemies in the wave have spawned and cleared, schedule the next wave
        if (!this.isTransitioning && this.enemiesToSpawn <= 0 && this.enemies.countActive(true) === 0)
        {
            this.isTransitioning = true;

            this.scene.time.delayedCall(1200, () =>
            {
                if (this.scene.player.isAlive && onWaveCleared)
                {
                    onWaveCleared(this.wave + 1);
                }
            });
        }
    }
}
