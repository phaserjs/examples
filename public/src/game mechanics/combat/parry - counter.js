class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sunset.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('orb-red', 'assets/sprites/orb-red.png');
        this.load.image('orb-blue', 'assets/sprites/orb-blue.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 508, 800, 184, 0x1e1320, 0.92);
        this.add.rectangle(400, 418, 800, 4, 0xf59e0b);

        this.add.text(400, 28, 'Parry / Counter', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.anims.create({
            key: 'idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'parry',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 4, end: 11, zeroPad: 4 }),
            frameRate: 26,
            repeat: 0
        });
        this.anims.create({
            key: 'hit',
            frames: this.anims.generateFrameNames('knight', { prefix: 'get_hit/frame', start: 0, end: 4, zeroPad: 4 }),
            frameRate: 14,
            repeat: 0
        });

        this.knight = this.add.sprite(205, 418, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3);
        this.knight.play('idle');

        this.enemy = this.add.image(650, 418, 'monsters', 'darkreaper').setOrigin(0.5, 1).setScale(1.45).setFlipX(true);
        this.enemyHomeX = 650;

        this.zoneGfx = this.add.graphics();
        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 120, max: 320 },
            scale: { start: 0.55, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.parryWindow = 0;
        this.parryCount = 0;
        this.autoDemo = true;
        this.bolt = null;
        this.boltDir = -1;

        this.banner = this.add.text(400, 108, 'Time SPACE / Click when bolt enters the golden zone!', {
            font: 'bold 18px Arial',
            fill: '#fef08a',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        this.scoreText = this.add.text(400, 148, 'Parries: 0', {
            font: 'bold 15px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.attemptParry();
        });
        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.attemptParry();
        });

        this.add.text(400, 566, 'SPACE / Click just before impact to PARRY and reflect the projectile back at the attacker', {
            font: '14px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        //  Spawn opening shot positioned so auto-parry triggers right around 620ms
        this.spawnBolt(490);
    }

    spawnBolt (startX = 605)
    {
        if (this.bolt)
        {
            this.bolt.destroy();
        }
        this.bolt = this.add.image(startX, 345, 'orb-red').setScale(1.85);
        this.boltDir = -1;
    }

    attemptParry ()
    {
        if (this.parryWindow > 0)
        {
            return;
        }
        this.parryWindow = 220;
        this.knight.play('parry', true);
        this.knight.once('animationcomplete', () => this.knight.play('idle', true));
    }

    triggerParry ()
    {
        this.boltDir = 1;
        this.parryCount++;
        this.bolt.setTexture('orb-blue').setScale(2.1);
        this.scoreText.setText(`Parries: ${this.parryCount}`);
        this.banner.setText('PERFECT PARRY! COUNTER REFLECTED!').setColor('#facc15');

        //  Golden shockwave ring + burst
        const ring = this.add.circle(280, 345, 20).setStrokeStyle(6, 0xfacc15, 1);
        this.tweens.add({ targets: ring, scale: 3.6, alpha: 0, duration: 420, onComplete: () => ring.destroy() });
        this.sparks.explode(28, 280, 345);
        this.cameras.main.shake(100, 0.006);

        const pop = this.add.text(280, 265, 'PARRY!', {
            font: 'bold 30px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: 215, alpha: 0, duration: 750, onComplete: () => pop.destroy() });
    }

    update (time, delta)
    {
        if (this.parryWindow > 0)
        {
            this.parryWindow = Math.max(0, this.parryWindow - delta);
        }

        //  Draw parry timing zone in front of knight
        this.zoneGfx.clear();
        const active = this.parryWindow > 0;
        this.zoneGfx.fillStyle(active ? 0xfacc15 : 0xfde047, active ? 0.35 : 0.12);
        this.zoneGfx.fillRoundedRect(245, 290, 74, 110, 10);
        this.zoneGfx.lineStyle(3, active ? 0xffffff : 0xfacc15, active ? 1 : 0.55);
        this.zoneGfx.strokeRoundedRect(245, 290, 74, 110, 10);

        if (!this.bolt)
        {
            return;
        }

        const speed = this.boltDir < 0 ? 350 : 620;
        this.bolt.x += this.boltDir * speed * (delta / 1000);

        //  Auto-demo nails the parry timing inside the zone
        if (this.autoDemo && this.boltDir < 0 && this.bolt.x <= 286 && this.bolt.x >= 260)
        {
            this.attemptParry();
        }

        if (this.boltDir < 0 && this.bolt.x <= 315 && this.bolt.x >= 245 && this.parryWindow > 0)
        {
            this.triggerParry();
        }
        else if (this.boltDir < 0 && this.bolt.x < 220)
        {
            //  Missed parry — knight takes hit
            this.knight.play('hit', true);
            this.knight.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(150, () => this.knight.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
            this.banner.setText('MISSED! Try timing right inside the golden zone').setColor('#fca5a5');
            this.bolt.destroy();
            this.bolt = null;
            this.time.delayedCall(700, () => this.spawnBolt());
        }
        else if (this.boltDir > 0 && this.bolt.x >= this.enemy.x - 35)
        {
            //  Reflected counter strikes the attacker!
            this.sparks.explode(24, this.enemy.x - 15, this.bolt.y);
            this.enemy.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(180, () => this.enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
            this.tweens.add({ targets: this.enemy, x: this.enemyHomeX + 35, duration: 110, yoyo: true });

            const dmg = this.add.text(this.enemy.x, this.enemy.y - 175, 'COUNTER -50!', {
                font: 'bold 24px Arial',
                fill: '#38bdf8',
                stroke: '#000000',
                strokeThickness: 4
            }).setOrigin(0.5);
            this.tweens.add({ targets: dmg, y: dmg.y - 45, alpha: 0, duration: 750, onComplete: () => dmg.destroy() });

            this.bolt.destroy();
            this.bolt = null;
            this.time.delayedCall(900, () =>
            {
                this.banner.setText('Time SPACE / Click when bolt enters the golden zone!').setColor('#fef08a');
                this.spawnBolt();
            });
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1e2e',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
