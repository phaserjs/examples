class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/shmup-ship.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('ufo', 'assets/sprites/ufo.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.maxShots = 1;
        this.manualControl = false;
        this.lastAttempt = 0;

        this.ship = this.physics.add.sprite(400, 485, 'ship').setScale(2);
        this.bullets = this.physics.add.group();
        this.targets = this.physics.add.group();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue' ],
            speed: { min: 70, max: 200 },
            scale: { start: 0.4, end: 0 },
            lifespan: 400,
            blendMode: 'ADD',
            emitting: false
        });

        for (let i = 0; i < 4; i++)
        {
            const ufo = this.targets.create(170 + i * 150, 125 + (i % 2) * 52, 'ufo').setScale(2.1);
            ufo.setVelocityX(i % 2 === 0 ? 115 : -115);
            ufo.setCollideWorldBounds(true);
            ufo.setBounce(1, 0);
        }

        this.physics.add.overlap(this.bullets, this.targets, (bullet, target) =>
        {
            this.sparks.explode(14, target.x, target.y);
            bullet.destroy();
            target.setTint(0xfacc15).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(120, () => target.clearTint());
            this.statusText.setText('HIT! Shot slot freed immediately').setColor('#4ade80');
            this.updateSlotHUD();
        });

        //  Header & HUD
        this.add.text(400, 26, 'Limited Shots on Screen', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        this.slotBox = this.add.graphics();
        this.slotText = this.add.text(650, 74, '', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#facc15'
        }).setOrigin(0.5);

        this.toggleBtn = this.add.text(650, 108, 'CAP: 1 SHOT (Click / 1-2)', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold',
            color: '#e2e8f0', backgroundColor: '#1e293b', padding: { x: 10, y: 5 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        this.toggleBtn.on('pointerdown', (pointer, lx, ly, event) =>
        {
            event.stopPropagation();
            this.setMaxShots(this.maxShots === 1 ? 2 : 1);
        });

        this.statusText = this.add.text(400, 534, '1 shot in flight — wait for hit or top exit', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#fb7185', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.blockedIcon = this.add.text(400, 440, '✕ LOCKED', {
            fontFamily: 'Arial', fontSize: '16px', fontStyle: 'bold',
            color: '#fb7185', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setAlpha(0);

        this.add.text(400, 568, 'Left / Right to move, Space or Click to fire, 1 / 2 to toggle shot limit', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.input.keyboard.on('keydown-ONE', () => this.setMaxShots(1));
        this.input.keyboard.on('keydown-TWO', () => this.setMaxShots(2));

        this.input.on('pointerdown', () =>
        {
            this.manualControl = true;
            this.fireShot(false);
        });

        //  Fire an initial shot right away so the single in-flight bullet and lock-out show immediately
        this.fireShot(true);
        this.updateSlotHUD();
    }

    setMaxShots (cap)
    {
        this.maxShots = cap;
        this.toggleBtn.setText(`CAP: ${cap} SHOT${cap > 1 ? 'S' : ''} (Click / 1-2)`);
        this.updateSlotHUD();
    }

    fireShot (force)
    {
        const active = this.bullets.countActive(true);
        if (active >= this.maxShots && !force)
        {
            this.showBlocked();
            return;
        }

        const bullet = this.bullets.create(this.ship.x, this.ship.y - 30, 'bullet');
        bullet.setScale(2.4).setTint(0xfacc15);
        bullet.setVelocity(0, -240);
        this.statusText.setText('SHOT IN FLIGHT — slot occupied').setColor('#facc15');
        this.updateSlotHUD();
    }

    showBlocked ()
    {
        this.blockedIcon.setPosition(this.ship.x + 68, this.ship.y - 16).setAlpha(1);
        this.tweens.killTweensOf(this.blockedIcon);
        this.tweens.add({
            targets: this.blockedIcon,
            y: this.ship.y - 42,
            alpha: 0,
            duration: 550,
            ease: 'Cubic.Out'
        });
        this.statusText.setText('BLOCKED! Max active shots reached — a miss costs time').setColor('#fb7185');
    }

    updateSlotHUD ()
    {
        const active = this.bullets.countActive(true);
        const free = Math.max(0, this.maxShots - active);

        this.slotBox.clear();
        this.slotBox.fillStyle(0x0f172a, 0.85);
        this.slotBox.fillRoundedRect(530, 54, 240, 78, 8);
        this.slotBox.lineStyle(2, free > 0 ? 0x38bdf8 : 0xfb7185, 0.9);
        this.slotBox.strokeRoundedRect(530, 54, 240, 78, 8);

        this.slotText.setText(`ACTIVE SHOTS: ${active} / ${this.maxShots}`);
        this.slotText.setColor(free > 0 ? '#38bdf8' : '#fb7185');
    }

    update (time)
    {
        if (this.cursors.left.isDown || this.cursors.right.isDown || Phaser.Input.Keyboard.JustDown(this.spaceKey))
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            let vx = 0;
            if (this.cursors.left.isDown) vx = -320;
            else if (this.cursors.right.isDown) vx = 320;
            this.ship.setVelocityX(vx);
            this.ship.x = Phaser.Math.Clamp(this.ship.x, 60, 740);

            if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
            {
                this.fireShot(false);
            }
        }
        else
        {
            this.ship.x = 400 + Math.sin(time * 0.0014) * 190;
            if (time - this.lastAttempt > 520)
            {
                this.lastAttempt = time;
                this.fireShot(false);
            }
        }

        let removed = false;
        this.bullets.children.forEach((bullet) =>
        {
            if (bullet.y < 60)
            {
                bullet.destroy();
                removed = true;
            }
        });

        if (removed)
        {
            this.statusText.setText('MISS cleared at edge — ready to fire again').setColor('#38bdf8');
            this.updateSlotHUD();
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b1020',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
