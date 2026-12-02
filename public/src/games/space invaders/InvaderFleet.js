//  InvaderFleet manages the 5x11 alien formation, its iconic lockstep march
//  and speed-up curve, and bottom-of-column enemy bombing.

const ROW_SPECS = [
    { key: 'invader1', points: 30, tint: 0x44eeff },
    { key: 'invader2', points: 20, tint: 0x55ff77 },
    { key: 'invader2', points: 20, tint: 0x55ff77 },
    { key: 'invader3', points: 10, tint: 0xffee55 },
    { key: 'invader3', points: 10, tint: 0xffee55 }
];

export default class InvaderFleet
{
    constructor (scene)
    {
        this.scene = scene;

        this.invaders = scene.physics.add.group();

        //  Pooled enemy zigzag bolts
        this.bullets = scene.physics.add.group({
            defaultKey: 'enemyBullet',
            maxSize: 12
        });

        this.wave = 1;
        this.marchDir = 1;
        this.marchFrame = 0;
        this.nextMarchTime = 0;
        this.nextShotTime = 0;
        this.isPaused = false;
    }

    spawnWave (waveNumber)
    {
        this.wave = waveNumber;
        this.invaders.clear(true, true);
        this.marchDir = 1;
        this.marchFrame = 0;
        this.isPaused = false;

        //  Each successive wave starts slightly lower for increasing tension
        const startY = Math.min(108 + ((this.wave - 1) * 18), 198);
        const startX = 140;
        const colGap = 50;
        const rowGap = 38;

        for (let row = 0; row < ROW_SPECS.length; row++)
        {
            const spec = ROW_SPECS[row];

            for (let col = 0; col < 11; col++)
            {
                const invader = this.invaders.create(
                    startX + (col * colGap),
                    startY + (row * rowGap),
                    spec.key,
                    0
                );

                invader.setScale(1.65);
                invader.setTint(spec.tint);
                invader.setData('points', spec.points);
                invader.setData('col', col);
                invader.setData('tint', spec.tint);
            }
        }

        const now = this.scene.time.now;
        this.nextMarchTime = now + 550;
        this.nextShotTime = now + 1100;
    }

    getRemainingCount ()
    {
        return this.invaders.countActive(true);
    }

    getMarchDelay ()
    {
        //  Classic arcade speed-up: the fewer aliens remain, the faster they march
        const count = this.getRemainingCount();
        const ratio = Math.max(count - 1, 0) / 54;
        const baseMax = Math.max(640 - ((this.wave - 1) * 55), 340);

        return Math.round(70 + (ratio * baseMax));
    }

    march (onInvadersLanded)
    {
        const living = [];

        this.invaders.children.forEach((invader) =>
        {
            if (invader.active)
            {
                living.push(invader);
            }
        });

        if (living.length === 0)
        {
            return;
        }

        //  If any alien would cross the screen edges, drop the whole formation a row and reverse
        const stepX = 12 * this.marchDir;
        let hitEdge = false;

        for (const invader of living)
        {
            const nextX = invader.x + stepX;

            if (nextX < 36 || nextX > 764)
            {
                hitEdge = true;
                break;
            }
        }

        this.marchFrame = 1 - this.marchFrame;

        let reachedGround = false;

        for (const invader of living)
        {
            if (hitEdge)
            {
                invader.y += 22;
            }
            else
            {
                invader.x += stepX;
            }

            invader.setFrame(this.marchFrame);

            if (invader.y >= 512)
            {
                reachedGround = true;
            }
        }

        if (hitEdge)
        {
            this.marchDir *= -1;
        }

        this.scene.sound.play('step', { volume: 0.14 });

        if (reachedGround && onInvadersLanded)
        {
            onInvadersLanded();
        }
    }

    fireBottomRow ()
    {
        //  Select only the lowest surviving alien in each column so shots never pass through allies
        const bottomByCol = new Map();

        this.invaders.children.forEach((invader) =>
        {
            if (!invader.active)
            {
                return;
            }

            const col = invader.getData('col');
            const current = bottomByCol.get(col);

            if (!current || invader.y > current.y)
            {
                bottomByCol.set(col, invader);
            }
        });

        const shooters = Array.from(bottomByCol.values());

        if (shooters.length === 0)
        {
            return;
        }

        const shooter = Phaser.Utils.Array.GetRandom(shooters);
        const bullet = this.bullets.get(shooter.x, shooter.y + 18);

        if (!bullet)
        {
            return;
        }

        bullet.setActive(true).setVisible(true);
        bullet.body.enable = true;
        bullet.setPosition(shooter.x, shooter.y + 18);
        bullet.setScale(1.1);
        bullet.setTint(0xff66aa);
        bullet.setVelocity(0, Math.min(240 + ((this.wave - 1) * 20), 360));
    }

    disableBullet (bullet)
    {
        bullet.setActive(false).setVisible(false);
        bullet.body.enable = false;
        bullet.setVelocity(0, 0);
    }

    clearBullets ()
    {
        this.bullets.children.forEach((bullet) => this.disableBullet(bullet));
    }

    update (time, onInvadersLanded)
    {
        //  Recycle enemy bombs that hit the ground line
        this.bullets.children.forEach((bullet) =>
        {
            if (bullet.active && bullet.y > 560)
            {
                this.disableBullet(bullet);
            }
        });

        if (this.isPaused)
        {
            return;
        }

        //  Step the formation forward on the dynamic march cadence
        if (time >= this.nextMarchTime)
        {
            this.march(onInvadersLanded);
            this.nextMarchTime = time + this.getMarchDelay();
        }

        //  Fire periodic enemy bombs
        if (time >= this.nextShotTime)
        {
            this.fireBottomRow();
            const minDelay = Math.max(420, 950 - ((this.wave - 1) * 90));
            const maxDelay = Math.max(780, 1500 - ((this.wave - 1) * 110));
            this.nextShotTime = time + Phaser.Math.Between(minDelay, maxDelay);
        }
    }
}
