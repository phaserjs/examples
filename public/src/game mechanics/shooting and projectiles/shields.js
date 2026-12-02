class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/nebula.jpg');
        this.load.image('ship', 'assets/sprites/x2kship.png');
        this.load.image('baddie', 'assets/sprites/shmup-baddie.png');
        this.load.image('bolt', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.tileSprite(400, 300, 800, 600, 'bg');

        this.shieldMax = 100;
        this.shield = 95;
        this.hull = 100;
        this.lastHitTime = 0;
        this.rippleAlpha = 0;
        this.rippleAngle = 0;
        this.enemyFireEnabled = true;
        this.manualControl = false;

        this.ship = this.physics.add.sprite(245, 285, 'ship').setScale(1.25).setDepth(5);
        this.shieldGfx = this.add.graphics().setDepth(6);
        this.hudGfx = this.add.graphics().setDepth(9);

        this.bolts = this.physics.add.group();
        this.turrets = [];
        for (let i = 0; i < 3; i++)
        {
            const t = this.add.sprite(680, 175 + i * 110, 'baddie').setScale(1.35);
            this.turrets.push(t);
        }

        this.shieldSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'blue', 'white' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        this.hullSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            speed: { min: 70, max: 210 },
            scale: { start: 0.45, end: 0 },
            lifespan: 340,
            blendMode: 'ADD',
            emitting: false
        }).setDepth(8);

        //  Pre-spawn incoming plasma bolts so shield impact flashes immediately
        for (let i = 0; i < 3; i++)
        {
            const b = this.bolts.create(420 + i * 95, 255 + i * 32, 'bolt').setScale(0.85);
            b.setVelocity(-360, (i - 1) * -15);
        }

        //  HUD
        this.add.text(400, 26, 'Shields', {
            fontFamily: 'Arial', fontSize: '24px', fontStyle: 'bold',
            color: '#ffffff', stroke: '#000000', strokeThickness: 4
        }).setOrigin(0.5).setDepth(10);

        this.statusBadge = this.add.text(400, 444, 'SHIELD ABSORBING IMPACT', {
            fontFamily: 'Arial', fontSize: '15px', fontStyle: 'bold',
            color: '#38bdf8', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.shieldLabel = this.add.text(64, 474, 'SHIELD: 82%', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#38bdf8'
        }).setDepth(10);

        this.hullLabel = this.add.text(432, 474, 'HULL: 100%', {
            fontFamily: 'Arial', fontSize: '13px', fontStyle: 'bold', color: '#4ade80'
        }).setDepth(10);

        this.fireToggle = this.add.text(776, 24, 'ENEMY FIRE: ON [F]', {
            fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold',
            color: '#ffffff', backgroundColor: '#dc2626', padding: { x: 10, y: 5 }
        }).setOrigin(1, 0).setDepth(10).setInteractive({ useHandCursor: true });

        this.fireToggle.on('pointerdown', () => this.toggleEnemyFire());

        this.add.text(400, 568, 'Arrows to dodge (lets shield recharge after delay), F or Click toggle to pause enemy fire', {
            fontFamily: 'Arial', fontSize: '14px',
            color: '#cbd5e1', stroke: '#000000', strokeThickness: 3
        }).setOrigin(0.5).setDepth(10);

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-F', () => this.toggleEnemyFire());

        //  Enemy fire bursts with periodic lulls so auto-demo cycles between ABSORBING and RECHARGING
        this.time.addEvent({
            delay: 420,
            loop: true,
            callback: () =>
            {
                const inAutoLull = !this.manualControl && (this.time.now % 5200) > 3000;
                if (!this.enemyFireEnabled || inAutoLull) return;

                const t = Phaser.Utils.Array.GetRandom(this.turrets);
                const bolt = this.bolts.create(t.x - 30, t.y, 'bolt').setScale(0.85);
                const ang = Phaser.Math.Angle.Between(t.x, t.y, this.ship.x, this.ship.y);
                this.physics.velocityFromRotation(ang, 360, bolt.body.velocity);
            }
        });
    }

    toggleEnemyFire ()
    {
        this.manualControl = true;
        this.enemyFireEnabled = !this.enemyFireEnabled;
        this.fireToggle.setText(`ENEMY FIRE: ${this.enemyFireEnabled ? 'ON' : 'OFF'} [F]`);
        this.fireToggle.setBackgroundColor(this.enemyFireEnabled ? '#dc2626' : '#334155');
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (this.cursors.left.isDown || this.cursors.right.isDown || this.cursors.up.isDown || this.cursors.down.isDown)
        {
            this.manualControl = true;
        }

        if (this.manualControl)
        {
            const vx = (this.cursors.right.isDown ? 260 : 0) - (this.cursors.left.isDown ? 260 : 0);
            const vy = (this.cursors.down.isDown ? 260 : 0) - (this.cursors.up.isDown ? 260 : 0);
            this.ship.setVelocity(vx, vy);
        }
        else
        {
            this.ship.y = 285 + Math.sin(time * 0.0018) * 32;
        }

        this.ship.x = Phaser.Math.Clamp(this.ship.x, 95, 480);
        this.ship.y = Phaser.Math.Clamp(this.ship.y, 110, 395);

        //  Check incoming bolts against shield bubble radius (68 px) or inner hull (32 px)
        const shieldRadius = 68;
        this.bolts.children.forEach((b) =>
        {
            const dist = Phaser.Math.Distance.Between(b.x, b.y, this.ship.x, this.ship.y);
            if (this.shield > 0 && dist <= shieldRadius)
            {
                this.shield = Math.max(0, this.shield - 10);
                this.lastHitTime = time;
                this.rippleAlpha = 1;
                this.rippleAngle = Phaser.Math.Angle.Between(this.ship.x, this.ship.y, b.x, b.y);
                this.shieldSparks.explode(14, b.x, b.y);
                b.destroy();
            }
            else if (this.shield <= 0 && dist <= 34)
            {
                this.hull = Math.max(10, this.hull - 12);
                this.lastHitTime = time;
                this.hullSparks.explode(14, b.x, b.y);
                this.ship.setTint(0xef4444).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(120, () => this.ship.clearTint());
                b.destroy();
            }
            else if (b.x < -30 || b.y < -30 || b.y > 630)
            {
                b.destroy();
            }
        });

        //  Regenerate shield smoothly after 1.1s without taking a hit
        const recharging = (time - this.lastHitTime > 1100) && this.shield < this.shieldMax;
        if (recharging)
        {
            this.shield = Math.min(this.shieldMax, this.shield + 42 * dt);
            if (this.hull < 100) this.hull = Math.min(100, this.hull + 15 * dt);
        }

        //  Render shimmering forcefield dome + impact ripple arc
        this.shieldGfx.clear();
        const ratio = this.shield / this.shieldMax;
        if (this.shield > 0)
        {
            const col = ratio > 0.45 ? 0x38bdf8 : (ratio > 0.2 ? 0xfacc15 : 0xfb7185);
            this.shieldGfx.fillStyle(col, 0.08 + ratio * 0.14);
            this.shieldGfx.fillCircle(this.ship.x, this.ship.y, shieldRadius);
            this.shieldGfx.lineStyle(3, col, 0.35 + ratio * 0.6);
            this.shieldGfx.strokeCircle(this.ship.x, this.ship.y, shieldRadius);
            this.shieldGfx.lineStyle(1.5, 0xffffff, 0.25 + ratio * 0.35);
            this.shieldGfx.strokeCircle(this.ship.x, this.ship.y, shieldRadius - 5);

            if (this.rippleAlpha > 0)
            {
                this.shieldGfx.lineStyle(6, 0xffffff, this.rippleAlpha);
                this.shieldGfx.beginPath();
                this.shieldGfx.arc(
                    this.ship.x, this.ship.y, shieldRadius + 2,
                    this.rippleAngle - 0.55, this.rippleAngle + 0.55
                );
                this.shieldGfx.strokePath();
                this.rippleAlpha = Math.max(0, this.rippleAlpha - dt * 3.5);
            }
        }

        //  Draw Shield & Hull bars
        this.hudGfx.clear();
        this.hudGfx.fillStyle(0x0f172a, 0.88);
        this.hudGfx.fillRoundedRect(44, 464, 712, 62, 8);

        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(64, 494, 310, 18, 4);
        this.hudGfx.fillStyle(ratio > 0.25 ? 0x38bdf8 : 0xfb7185, 1);
        this.hudGfx.fillRoundedRect(64, 494, 310 * ratio, 18, 4);

        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(432, 494, 304, 18, 4);
        this.hudGfx.fillStyle(0x4ade80, 1);
        this.hudGfx.fillRoundedRect(432, 494, 304 * (this.hull / 100), 18, 4);

        this.shieldLabel.setText(`SHIELD: ${Math.round(this.shield)}%`);
        this.hullLabel.setText(`HULL: ${Math.round(this.hull)}%`);

        if (this.shield <= 0)
        {
            this.statusBadge.setText('SHIELD DEPLETED! HULL EXPOSED').setColor('#fb7185');
        }
        else if (recharging)
        {
            this.statusBadge.setText('RECHARGING SHIELD...').setColor('#4ade80');
        }
        else
        {
            this.statusBadge.setText('SHIELD ABSORBING DAMAGE').setColor('#38bdf8');
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0b0e1e',
    parent: 'phaser-example',
    physics: {
        default: 'arcade',
        arcade: { gravity: { y: 0 } }
    },
    scene: Example
};

const game = new Phaser.Game(config);
