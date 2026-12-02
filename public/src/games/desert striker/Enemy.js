//  Enemy represents an individual enemy ship (small scout, medium cruiser, or
//  heavy gunship). Each instance drives its own sine-wave flight path and firing.

const ENEMY_CONFIG = {
    small: {
        texture: 'enemySmall',
        anim: 'enemySmallFly',
        points: 100,
        margin: 24,
        waveFreq: 3.2,
        dropChance: 0.08,
        explosionScale: 2.2
    },
    medium: {
        texture: 'enemyMedium',
        anim: 'enemyMediumFly',
        points: 250,
        margin: 40,
        waveFreq: 1.8,
        dropChance: 0.22,
        explosionScale: 2.4
    },
    big: {
        texture: 'enemyBig',
        anim: 'enemyBigFly',
        points: 600,
        margin: 56,
        waveFreq: 1.1,
        dropChance: 0.65,
        explosionScale: 3.5
    }
};

export default class Enemy extends Phaser.Physics.Arcade.Sprite
{
    constructor (scene, x, y, type, wave, waveManager)
    {
        const spec = ENEMY_CONFIG[type];

        super(scene, x, y, spec.texture);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.enemyType = type;
        this.spec = spec;
        this.waveManager = waveManager;

        this.setScale(2);
        this.setDepth(4);
        this.play(spec.anim);

        //  Scale HP and descent speed slightly with each wave
        if (type === 'small')
        {
            this.hp = 1;
            this.amplitude = Phaser.Math.Between(45, 95);
            this.nextShot = scene.time.now + Phaser.Math.Between(1000, 2200);
            this.descentSpeed = 145 + (wave * 10);
        }
        else if (type === 'medium')
        {
            this.hp = 3;
            this.amplitude = 70;
            this.nextShot = scene.time.now + Phaser.Math.Between(700, 1400);
            this.descentSpeed = 95 + (wave * 6);
        }
        else
        {
            this.hp = 7 + wave;
            this.amplitude = 40;
            this.nextShot = scene.time.now + 1100;
            this.descentSpeed = 58 + (wave * 4);
        }

        this.points = spec.points;
        this.dropChance = spec.dropChance;
        this.explosionScale = spec.explosionScale;
        this.baseX = x;
        this.phase = type === 'big' ? 0 : Phaser.Math.FloatBetween(0, Math.PI * 2);
    }

    launch ()
    {
        //  Set velocity after adding to the Physics Group so group defaults don't reset it
        this.setVelocityY(this.descentSpeed);

        return this;
    }

    takeDamage ()
    {
        this.hp--;

        if (this.hp > 0)
        {
            //  Phaser 4 solid-color fill flash signals armor damage on tougher ships
            this.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);

            this.scene.time.delayedCall(60, () =>
            {
                if (this.active)
                {
                    this.clearTint();
                }
            });

            this.scene.sound.play('armorHit', { volume: 0.28 });
            return false;
        }

        return true;
    }

    fireAtPlayer (time)
    {
        const player = this.scene.player;

        if (this.enemyType === 'small')
        {
            //  Scout fires straight down
            this.waveManager.spawnEnemyOrb(this.x, this.y + 16, 0, 260);
            this.nextShot = time + Phaser.Math.Between(1600, 2600);
        }
        else if (this.enemyType === 'medium')
        {
            //  Cruiser aims directly at the player's current position
            const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
            this.waveManager.spawnEnemyOrb(this.x, this.y + 18, Math.cos(angle) * 230, Math.sin(angle) * 230);
            this.nextShot = time + Phaser.Math.Between(1200, 1900);
        }
        else
        {
            //  Heavy gunship fires a 3-way plasma fan
            const angles = [ (Math.PI * 0.5) - 0.35, Math.PI * 0.5, (Math.PI * 0.5) + 0.35 ];

            for (const angle of angles)
            {
                this.waveManager.spawnEnemyOrb(this.x, this.y + 24, Math.cos(angle) * 210, Math.sin(angle) * 210);
            }

            this.nextShot = time + 1500;
        }
    }

    preUpdate (time, delta)
    {
        super.preUpdate(time, delta);

        //  Clean up once the enemy flies off the bottom of the screen
        if (this.y > 680)
        {
            this.destroy();
            return;
        }

        //  Smooth horizontal sine-wave weaving
        const seconds = time * 0.001;
        const margin = this.spec.margin;
        const offsetX = Math.sin((seconds * this.spec.waveFreq) + this.phase) * this.amplitude;
        this.x = Phaser.Math.Clamp(this.baseX + offsetX, margin, 512 - margin);

        //  Fire while on screen and above the lower third of the playfield
        if (this.scene.player.isAlive && this.y > 24 && this.y < 430 && time >= this.nextShot)
        {
            this.fireAtPlayer(time);
        }
    }
}
