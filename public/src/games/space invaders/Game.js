import Player from './Player.js';
import InvaderFleet from './InvaderFleet.js';
import Bunkers from './Bunkers.js';
import Mothership from './Mothership.js';

//  MainGame wires together the Player, InvaderFleet, Bunkers, Mothership,
//  HUD, particles, and Arcade Physics overlaps.

export default class MainGame extends Phaser.Scene
{
    constructor ()
    {
        super('MainGame');

        this.player;
        this.fleet;
        this.bunkers;
        this.mothership;
        this.sparks;

        this.scoreText;
        this.highScoreText;
        this.waveText;
        this.bannerText;
        this.lifeIcons = [];

        this.score = 0;
        this.highScore = 0;
        this.lives = 3;
        this.wave = 1;
        this.isGameOver = false;
        this.isClearingWave = false;
    }

    create ()
    {
        this.score = 0;
        this.highScore = this.registry.get('highscore') || 0;
        this.lives = 3;
        this.wave = 1;
        this.isGameOver = false;
        this.isClearingWave = false;
        this.lifeIcons = [];

        this.createBackdrop();

        //  Shared pixel spark emitter for invader, shield, and player impacts
        this.sparks = this.add.particles(0, 0, 'pixelSpark', {
            speed: { min: 40, max: 160 },
            angle: { min: 0, max: 360 },
            scale: { start: 1.4, end: 0 },
            lifespan: 340,
            emitting: false
        });

        //  Instantiate modular game objects
        this.player = new Player(this, 400, 536);
        this.fleet = new InvaderFleet(this);
        this.bunkers = new Bunkers(this.physics.world, this);
        this.mothership = new Mothership(this);

        //  Wire Arcade Physics overlaps between modules
        this.physics.add.overlap(this.player.bullets, this.fleet.invaders, this.onBulletHitInvader, null, this);
        this.physics.add.overlap(this.player.bullets, this.mothership, this.onBulletHitMothership, null, this);
        this.physics.add.overlap(this.player.bullets, this.bunkers, this.onPlayerBulletHitBunker, null, this);
        this.physics.add.overlap(this.fleet.bullets, this.bunkers, this.onEnemyBulletHitBunker, null, this);
        this.physics.add.overlap(this.fleet.bullets, this.player, this.onEnemyBulletHitPlayer, null, this);
        this.physics.add.overlap(this.fleet.invaders, this.bunkers, this.onInvaderTouchBunker, null, this);

        this.createHUD();

        this.bunkers.rebuild();
        this.fleet.spawnWave(this.wave);
    }

    createBackdrop ()
    {
        for (let i = 0; i < 60; i++)
        {
            this.add.rectangle(
                Phaser.Math.Between(0, 800),
                Phaser.Math.Between(48, 560),
                Phaser.Math.Between(1, 2),
                Phaser.Math.Between(1, 2),
                0xffffff,
                Phaser.Math.FloatBetween(0.15, 0.55)
            );
        }

        //  Classic green ground line above the lives bar
        this.add.rectangle(400, 564, 760, 2, 0x33ff55);
    }

    createHUD ()
    {
        this.scoreText = this.add.bitmapText(20, 14, 'arcade', 'SCORE 00000', 16).setDepth(10);

        this.highScoreText = this.add.bitmapText(400, 14, 'arcade', 'HI ' + String(this.highScore).padStart(5, '0'), 16)
            .setOrigin(0.5, 0)
            .setTint(0xffcc44)
            .setDepth(10);

        this.waveText = this.add.bitmapText(780, 14, 'arcade', 'WAVE 1', 16)
            .setOrigin(1, 0)
            .setTint(0x44eeff)
            .setDepth(10);

        //  Remaining life icons along bottom bar
        for (let i = 0; i < 3; i++)
        {
            const icon = this.add.image(42 + (i * 44), 582, 'ship').setScale(1.1);
            this.lifeIcons.push(icon);
        }

        this.bannerText = this.add.bitmapText(400, 290, 'arcade', '', 32)
            .setOrigin(0.5)
            .setCenterAlign()
            .setDepth(20)
            .setVisible(false);
    }

    onBulletHitInvader (bullet, invader)
    {
        if (!bullet.active || !invader.active)
        {
            return;
        }

        this.player.disableBullet(bullet);

        const ix = invader.x;
        const iy = invader.y;
        const points = invader.getData('points');
        const tint = invader.getData('tint');

        invader.destroy();

        //  Brief retro pop burst
        const boom = this.add.image(ix, iy, 'boom').setScale(1.5).setTint(tint);
        this.time.delayedCall(120, () => boom.destroy());

        this.sparks.setParticleTint(tint);
        this.sparks.explode(8, ix, iy);
        this.sound.play('invaderHit', { volume: 0.35 });

        this.addScore(points);

        if (!this.isClearingWave && this.fleet.getRemainingCount() === 0)
        {
            this.advanceWave();
        }
    }

    onBulletHitMothership (bullet, mothership)
    {
        if (!bullet.active || !mothership.active)
        {
            return;
        }

        this.player.disableBullet(bullet);

        const { bonus, x, y } = mothership.destroyAndScore();
        this.addScore(bonus);

        this.sparks.setParticleTint(0xff3344);
        this.sparks.explode(18, x, y);
        this.sound.play('ufoHit', { volume: 0.55 });
    }

    onPlayerBulletHitBunker (bullet, block)
    {
        if (!bullet.active || !block.active)
        {
            return;
        }

        this.player.disableBullet(bullet);
        this.erodeBunkerBlock(block);
    }

    onEnemyBulletHitBunker (bullet, block)
    {
        if (!bullet.active || !block.active)
        {
            return;
        }

        this.fleet.disableBullet(bullet);
        this.erodeBunkerBlock(block);
    }

    erodeBunkerBlock (block)
    {
        this.sparks.setParticleTint(0x33ff55);
        this.sparks.explode(4, block.x, block.y);
        block.destroy();
    }

    onInvaderTouchBunker (invader, block)
    {
        block.destroy();
    }

    onEnemyBulletHitPlayer (player, bullet)
    {
        if (this.isGameOver || player.isRespawning || !bullet.active)
        {
            return;
        }

        this.fleet.disableBullet(bullet);

        this.cameras.main.shake(200, 0.01);
        this.sparks.setParticleTint(0x55ff77);
        this.sparks.explode(20, player.x, player.y);
        this.sound.play('playerHit', { volume: 0.6 });

        this.lives--;
        this.updateLifeIcons();

        player.hit(() =>
        {
            if (this.lives <= 0)
            {
                this.triggerGameOver('GAME OVER');
            }
            else if (!this.isGameOver)
            {
                player.respawn();
            }
        });
    }

    advanceWave ()
    {
        this.isClearingWave = true;
        this.fleet.isPaused = true;
        this.wave++;
        this.waveText.setText('WAVE ' + this.wave);

        this.player.clearBullets();
        this.fleet.clearBullets();

        this.bannerText.setText('WAVE ' + this.wave).setTint(0x44eeff).setVisible(true);

        this.time.delayedCall(1500, () =>
        {
            if (this.isGameOver)
            {
                return;
            }

            this.bannerText.setVisible(false);
            this.bunkers.rebuild();
            this.fleet.spawnWave(this.wave);
            this.isClearingWave = false;
        });
    }

    triggerGameOver (reason)
    {
        if (this.isGameOver)
        {
            return;
        }

        this.isGameOver = true;
        this.player.disable();
        this.fleet.isPaused = true;
        this.fleet.clearBullets();

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
        }

        this.bannerText.setText(reason + '\n\nSCORE ' + this.score + '\n\nCLICK OR PRESS SPACE')
            .setTint(0xff4455)
            .setVisible(true);

        const returnToMenu = () => this.scene.start('MainMenu');

        this.time.delayedCall(600, () =>
        {
            this.input.once('pointerdown', returnToMenu);
            this.input.keyboard.once('keydown-SPACE', returnToMenu);
            this.input.keyboard.once('keydown-ENTER', returnToMenu);
        });
    }

    addScore (points)
    {
        this.score += points;
        this.scoreText.setText('SCORE ' + String(this.score).padStart(5, '0'));

        if (this.score > this.highScore)
        {
            this.highScore = this.score;
            this.registry.set('highscore', this.highScore);
            this.highScoreText.setText('HI ' + String(this.highScore).padStart(5, '0'));
        }
    }

    updateLifeIcons ()
    {
        for (let i = 0; i < this.lifeIcons.length; i++)
        {
            this.lifeIcons[i].setVisible(i < this.lives);
        }
    }

    update (time)
    {
        if (this.isGameOver)
        {
            return;
        }

        this.fleet.update(time, () => this.triggerGameOver('INVADERS LANDED'));
        this.mothership.update(time, !this.isClearingWave);
    }
}
