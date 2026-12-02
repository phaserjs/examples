class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.image('hero', 'assets/sprites/exocet_spaceman.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('alien', 'assets/sprites/space-baddie.png');
        this.load.image('bullet', 'assets/sprites/bullet.png');
        this.load.image('orb', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg').setTint(0x323d59);

        this.weapons = [
            { name: 'PULSE RIFLE', role: 'Fast / Precision', color: 0x38bdf8, hex: '#38bdf8', rate: 160 },
            { name: 'SPREAD SHOT', role: 'Wide / Crowd', color: 0xfacc15, hex: '#facc15', rate: 360 },
            { name: 'PIERCING LASER', role: 'Instant / Beam', color: 0xc084fc, hex: '#c084fc', rate: 480 }
        ];

        this.currentWeapon = 1; //  Start on SPREAD so multi-pellet fan is immediately clear
        this.manualSwitch = false;
        this.lastFired = 0;
        this.lastCycle = 0;
        this.laserAlpha = 0;

        this.hero = this.add.sprite(126, 295, 'hero').setScale(0.76);
        this.bullets = this.physics.add.group();
        this.enemies = this.physics.add.group();
        this.beamGfx = this.add.graphics().setDepth(6);
        this.cardGfx = this.add.graphics().setDepth(8);

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'blue', 'white' ],
            speed: { min: 60, max: 190 },
            scale: { start: 0.4, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(7);

        //  Target lanes on the right side
        for (let i = 0; i < 5; i++)
        {
            const key = i % 2 === 0 ? 'baddie' : 'alien';
            const e = this.enemies.create(575 + (i % 2) * 85, 130 + i * 72, key);
            e.setScale(key === 'baddie' ? 1.3 : 2.2);
            e.setData('baseY', e.y);
            e.setData('phase', i * 1.1);
        }

        //  Pre-fire a spread fan so projectiles are already fanning across the arena
        this.fireCurrentWeapon();

        this.physics.add.overlap(this.bullets, this.enemies, (bullet, enemy) =>
        {
            this.sparks.explode(10, enemy.x, enemy.y);
            bullet.destroy();
            enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(75, () =>
            {
                if (enemy.active) enemy.clearTint();
            });
        });

        //  HUD
        this.add.text(400, 26, 'Weapon Switching', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5);

        //  3 clickable weapon cards along the bottom
        this.cardTitleTexts = [];
        this.cardSubTexts = [];
        for (let i = 0; i < this.weapons.length; i++)
        {
            const cx = 190 + i * 210;
            const zone = this.add.zone(cx, 488, 186, 56).setDepth(10).setInteractive({ useHandCursor: true });
            zone.on('pointerdown', (p, lx, ly, event) =>
            {
                event.stopPropagation();
                this.manualSwitch = true;
                this.selectWeapon(i);
            });

            this.cardTitleTexts.push(this.add.text(cx, 478, `[${i + 1}] ${this.weapons[i].name}`, {
                fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#ffffff'
            }).setOrigin(0.5).setDepth(9));

            this.cardSubTexts.push(this.add.text(cx, 498, this.weapons[i].role, {
                fontFamily: 'Arial', fontSize: '12px', color: '#94a3b8'
            }).setOrigin(0.5).setDepth(9));
        }

        this.add.text(400, 568, 'Press 1 / 2 / 3 or Click weapon cards to switch — Space or Click to fire', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5);

        this.input.keyboard.on('keydown-ONE', () => { this.manualSwitch = true; this.selectWeapon(0); });
        this.input.keyboard.on('keydown-TWO', () => { this.manualSwitch = true; this.selectWeapon(1); });
        this.input.keyboard.on('keydown-THREE', () => { this.manualSwitch = true; this.selectWeapon(2); });
        this.input.keyboard.on('keydown-SPACE', () => this.fireCurrentWeapon());
        this.input.on('pointerdown', () => this.fireCurrentWeapon());

        this.drawWeaponCards();
    }

    selectWeapon (index)
    {
        this.currentWeapon = index;
        this.drawWeaponCards();
        this.fireCurrentWeapon();
    }

    fireCurrentWeapon ()
    {
        const mx = this.hero.x + 56;
        const my = this.hero.y - 24;

        if (this.currentWeapon === 0)
        {
            //  Pulse Rifle: fast narrow cyan bolts
            const b = this.bullets.create(mx, my, 'bullet');
            b.setScale(1.8).setRotation(Math.PI / 2).setTint(0x38bdf8);
            b.setVelocity(660, 0);
        }
        else if (this.currentWeapon === 1)
        {
            //  Spread Shot: 5-way golden fan
            const angles = [ -0.34, -0.17, 0, 0.17, 0.34 ];
            angles.forEach((a) =>
            {
                const b = this.bullets.create(mx, my, 'orb');
                b.setScale(0.75).setTint(0xfacc15);
                this.physics.velocityFromRotation(a, 500, b.body.velocity);
            });
        }
        else
        {
            //  Piercing Laser: instant beam slicing through every enemy in the lane
            this.laserAlpha = 1;
            this.enemies.children.forEach((e) =>
            {
                if (Math.abs(e.y - my) < 55)
                {
                    this.sparks.explode(14, e.x, e.y);
                    e.setTint(0xc084fc).setTintMode(Phaser.TintModes.FILL);
                    this.time.delayedCall(120, () =>
                    {
                        if (e.active) e.clearTint();
                    });
                }
            });
        }
    }

    drawWeaponCards ()
    {
        this.cardGfx.clear();
        for (let i = 0; i < this.weapons.length; i++)
        {
            const w = this.weapons[i];
            const cx = 190 + i * 210;
            const active = i === this.currentWeapon;

            this.cardGfx.fillStyle(active ? 0x1e293b : 0x0f172a, 0.92);
            this.cardGfx.fillRoundedRect(cx - 93, 460, 186, 56, 8);
            this.cardGfx.lineStyle(active ? 3 : 1.5, active ? w.color : 0x475569, 1);
            this.cardGfx.strokeRoundedRect(cx - 93, 460, 186, 56, 8);

            this.cardTitleTexts[i].setColor(active ? w.hex : '#cbd5e1');
        }
    }

    update (time, delta)
    {
        //  Auto-cycle weapons every 2.2s until player clicks/presses 1-3
        if (!this.manualSwitch && time - this.lastCycle > 2200)
        {
            this.lastCycle = time;
            this.currentWeapon = (this.currentWeapon + 1) % this.weapons.length;
            this.drawWeaponCards();
        }

        const rate = this.weapons[this.currentWeapon].rate;
        if (time - this.lastFired > rate)
        {
            this.lastFired = time;
            this.fireCurrentWeapon();
        }

        this.enemies.children.forEach((e) =>
        {
            e.y = e.getData('baseY') + Math.sin(time * 0.0022 + e.getData('phase')) * 30;
        });

        this.beamGfx.clear();
        if (this.laserAlpha > 0)
        {
            const mx = this.hero.x + 56;
            const my = this.hero.y - 24;
            this.beamGfx.lineStyle(18, 0xc084fc, this.laserAlpha * 0.35);
            this.beamGfx.lineBetween(mx, my, 780, my);
            this.beamGfx.lineStyle(6, 0xffffff, this.laserAlpha * 0.95);
            this.beamGfx.lineBetween(mx, my, 780, my);
            this.laserAlpha = Math.max(0, this.laserAlpha - delta * 0.0032);
        }

        this.bullets.children.forEach((b) =>
        {
            if (b.x > 820 || b.y < 50 || b.y > 450) b.destroy();
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#121826',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
