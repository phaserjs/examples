import Player from './Player.js';
import WaveManager from './WaveManager.js';
import PowerUps from './PowerUps.js';

//  MainGame binds together the parallax backdrop, Player, WaveManager, PowerUps,
//  HUD, and Arcade Physics overlaps.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.desert;
        this.clouds;
        this.player;
        this.waveManager;
        this.powerUps;

        this.scoreText;
        this.waveText;
        this.weaponText;
        this.bannerText;
        this.shieldPips = [];

        this.score = 0;
        this.highScore = 0;
        this.isGameOver = false;
    }

    create ()
    {
        this.score = 0;
        this.highScore = this.registry.get('highscore') || 0;
        this.isGameOver = false;
        this.shieldPips = [];

        //  Two-layer parallax TileSprites (integer 2x scale keeps pixel art razor-sharp)
        this.desert = this.add.tileSprite(0, 0, 256, 320, 'desert').setOrigin(0).setScale(2);
        this.clouds = this.add.tileSprite(0, 0, 256, 320, 'clouds').setOrigin(0).setScale(2).setAlpha(0.7).setDepth(1);

        //  Core gameplay modules
        this.player = new Player(this, 256, 540);
        this.waveManager = new WaveManager(this);
        this.powerUps = new PowerUps(this.physics.world, this);

        //  Wire Arcade Physics overlaps between modules
        this.physics.add.overlap(this.player.bullets, this.waveManager.enemies, this.onBulletHitEnemy, null, this);
        this.physics.add.overlap(this.player, this.waveManager.bullets, this.onEnemyBulletHitPlayer, null, this);
        this.physics.add.overlap(this.player, this.waveManager.enemies, this.onEnemyCollidePlayer, null, this);
        this.physics.add.overlap(this.player, this.powerUps, this.onCollectPowerUp, null, this);

        this.createHUD();
        this.beginWave(1);
    }

    createHUD ()
    {
        this.scoreText = this.add.bitmapText(16, 14, 'arcade', '000000', 18).setDepth(20);

        this.waveText = this.add.bitmapText(256, 14, 'arcade', 'WAVE 1', 16)
            .setOrigin(0.5, 0)
            .setTint(0xffdd66)
            .setDepth(20);

        this.weaponText = this.add.bitmapText(496, 14, 'arcade', 'GUN LV1', 16)
            .setOrigin(1, 0)
            .setTint(0x66eeff)
            .setDepth(20);

        //  Shield gauge in bottom-left corner
        this.add.bitmapText(16, 614, 'arcade', 'SHIELD', 12).setTint(0x66eeff).setDepth(20);

        for (let i = 0; i < this.player.maxShield; i++)
        {
            const pip = this.add.rectangle(108 + (i * 22), 620, 16, 10, 0x66eeff)
                .setStrokeStyle(1, 0xffffff)
                .setDepth(20);

            this.shieldPips.push(pip);
        }

        this.updateShieldHUD();

        this.bannerText = this.add.bitmapText(256, 290, 'arcade', '', 28)
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(25)
            .setVisible(false);
    }

    beginWave (waveNumber)
    {
        this.waveManager.startWave(waveNumber, (wave) =>
        {
            this.waveText.setText('WAVE ' + wave);
            this.bannerText.setText('WAVE ' + wave).setTint(0xffdd66).setVisible(true);

            this.time.delayedCall(1200, () =>
            {
                if (!this.isGameOver)
                {
                    this.bannerText.setVisible(false);
                }
            });
        });
    }

    onBulletHitEnemy (bullet, enemy)
    {
        if (!bullet.active || !enemy.active)
        {
            return;
        }

        this.player.disableBullet(bullet);

        if (!enemy.takeDamage())
        {
            return;
        }

        const { x, y, enemyType, points, dropChance, explosionScale } = enemy;
        enemy.destroy();

        this.spawnExplosion(x, y, explosionScale);
        this.sound.play('explode', { volume: 0.42 });
        this.addScore(points);

        if (enemyType === 'big')
        {
            this.cameras.main.shake(140, 0.008);
        }

        this.powerUps.maybeDrop(x, y, dropChance, this.player.shield < this.player.maxShield);
    }

    onEnemyBulletHitPlayer (player, bullet)
    {
        if (!bullet.active)
        {
            return;
        }

        this.waveManager.disableBullet(bullet);
        this.damagePlayer();
    }

    onEnemyCollidePlayer (player, enemy)
    {
        if (!enemy.active)
        {
            return;
        }

        this.spawnExplosion(enemy.x, enemy.y, 2.2);
        enemy.destroy();
        this.damagePlayer();
    }

    onCollectPowerUp (player, pickup)
    {
        if (!pickup.active)
        {
            return;
        }

        const kind = pickup.getData('kind');
        const { x, y } = pickup;
        pickup.destroy();

        this.sound.play('pickup', { volume: 0.5 });

        if (kind === 'weapon')
        {
            if (this.player.upgradeWeapon())
            {
                this.weaponText.setText('GUN LV' + this.player.weaponLevel);
                this.powerUps.showPopup(x, y, 'POWER UP', 0xffdd66);
            }
            else
            {
                this.addScore(300);
                this.powerUps.showPopup(x, y, '+300', 0xffdd66);
            }
        }
        else
        {
            if (this.player.repairShield())
            {
                this.updateShieldHUD();
                this.powerUps.showPopup(x, y, 'SHIELD +1', 0x66eeff);
            }
            else
            {
                this.addScore(300);
                this.powerUps.showPopup(x, y, '+300', 0x66eeff);
            }
        }
    }

    damagePlayer ()
    {
        if (!this.player.takeDamage(this.time.now))
        {
            return;
        }

        this.updateShieldHUD();
        this.weaponText.setText('GUN LV' + this.player.weaponLevel);
        this.cameras.main.shake(200, 0.012);
        this.sound.play('playerHit', { volume: 0.55 });
        this.spawnExplosion(this.player.x, this.player.y, this.player.isAlive ? 2.6 : 4);

        if (!this.player.isAlive)
        {
            this.triggerGameOver();
        }
    }

    triggerGameOver ()
    {
        this.isGameOver = true;
        this.waveManager.stop();

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
        }

        this.bannerText.setText('GAME OVER\n\nSCORE ' + this.score + '\n\nCLICK OR SPACE')
            .setTint(0xff4455)
            .setVisible(true);

        const returnToMenu = () => this.scene.start('MainMenu');

        this.time.delayedCall(700, () =>
        {
            this.input.once('pointerdown', returnToMenu);
            this.input.keyboard.once('keydown-SPACE', returnToMenu);
            this.input.keyboard.once('keydown-ENTER', returnToMenu);
        });
    }

    spawnExplosion (x, y, scale)
    {
        const fx = this.add.sprite(x, y, 'explosion').setScale(scale).setDepth(10);
        fx.play('boom');
        fx.once('animationcomplete', () => fx.destroy());
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText(String(this.score).padStart(6, '0'));

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
        }
    }

    updateShieldHUD ()
    {
        for (let i = 0; i < this.shieldPips.length; i++)
        {
            this.shieldPips[i].setFillStyle(i < this.player.shield ? 0x66eeff : 0x223344);
        }
    }

    update (time, delta)
    {
        //  Scroll desert canyon and cloud layer at different speeds for parallax depth
        const frameScale = delta / 16.67;
        this.desert.tilePositionY -= 0.75 * frameScale;
        this.clouds.tilePositionY -= 1.6 * frameScale;

        this.powerUps.update();

        if (!this.isGameOver)
        {
            this.waveManager.update((nextWave) => this.beginWave(nextWave));
        }
    }
}
