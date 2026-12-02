class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');
        this.add.rectangle(400, 505, 800, 190, 0x161a24);
        this.add.rectangle(400, 412, 800, 4, 0x4b5a78);

        this.add.text(400, 28, 'Melee Attack', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Knight animations
        this.anims.create({
            key: 'knight-idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });
        this.anims.create({
            key: 'knight-slash',
            frames: this.anims.generateFrameNames('knight', { prefix: 'attack_A/frame', start: 0, end: 13, zeroPad: 4 }),
            frameRate: 22,
            repeat: 0
        });

        this.knight = this.add.sprite(300, 412, 'knight', 'idle/frame0000').setOrigin(0.5, 1).setScale(3);
        this.knight.play('knight-idle');

        this.enemy = this.add.image(490, 412, 'monsters', 'hobgoblin').setOrigin(0.5, 1).setScale(0.95).setFlipX(true);
        this.enemyBaseX = 490;
        this.enemyHp = 100;

        this.arcGfx = this.add.graphics();
        this.hudGfx = this.add.graphics();

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white', 'red' ],
            lifespan: 380,
            speed: { min: 90, max: 240 },
            scale: { start: 0.45, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Weapon profiles: reach, windup, active, recovery (ms)
        this.weapons = [
            { name: 'Dagger', reach: 145, windup: 110, active: 200, recovery: 180, dmg: 12, color: 0x38bdf8 },
            { name: 'Longsword', reach: 205, windup: 180, active: 340, recovery: 260, dmg: 22, color: 0xfacc15 },
            { name: 'Greataxe', reach: 245, windup: 340, active: 340, recovery: 460, dmg: 40, color: 0xf97316 }
        ];
        this.weaponIdx = 1;
        this.state = 'idle';
        this.phaseTimer = 0;
        this.hasHit = false;
        this.autoDemo = true;

        this.phaseLabel = this.add.text(400, 92, 'READY', {
            font: 'bold 18px Arial',
            fill: '#e2e8f0'
        }).setOrigin(0.5);

        this.weaponText = this.add.text(400, 152, '', {
            font: '15px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.hpText = this.add.text(490, 232, 'HP: 100 / 100', {
            font: 'bold 14px Arial',
            fill: '#fca5a5'
        }).setOrigin(0.5);

        this.updateWeaponLabel();

        //  Interactive controls
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.autoDemo = false;
            this.startAttack();
        });
        this.input.keyboard.on('keydown-ONE', () => this.selectWeapon(0));
        this.input.keyboard.on('keydown-TWO', () => this.selectWeapon(1));
        this.input.keyboard.on('keydown-THREE', () => this.selectWeapon(2));
        this.input.on('pointerdown', () =>
        {
            this.autoDemo = false;
            this.startAttack();
        });

        this.add.text(400, 566, 'SPACE / Click: Melee Swing  |  Left/Right: Move  |  1/2/3: Switch Weapon (Reach vs Speed)', {
            font: '14px Arial',
            fill: '#94a3b8'
        }).setOrigin(0.5);

        //  Auto-demo starts immediately in active slash so the glowing hitbox arc & sparks shine on capture
        this.startAttack();
        this.state = 'active';
        this.phaseTimer = 40;
        this.time.addEvent({
            delay: 1150,
            loop: true,
            callback: () =>
            {
                if (this.autoDemo)
                {
                    this.startAttack();
                }
            }
        });
    }

    selectWeapon (idx)
    {
        this.weaponIdx = idx;
        this.updateWeaponLabel();
    }

    updateWeaponLabel ()
    {
        const w = this.weapons[this.weaponIdx];
        this.weaponText.setText(`[${this.weaponIdx + 1}] ${w.name}  •  Reach ${w.reach}px  •  Windup ${w.windup}ms  •  Recovery ${w.recovery}ms`);
    }

    startAttack ()
    {
        if (this.state !== 'idle')
        {
            return;
        }
        this.state = 'windup';
        this.phaseTimer = 0;
        this.hasHit = false;
        this.knight.play('knight-slash', true);
    }

    hitEnemy (w)
    {
        this.hasHit = true;
        this.enemyHp = Math.max(0, this.enemyHp - w.dmg);
        if (this.enemyHp === 0)
        {
            this.enemyHp = 100;
        }
        this.hpText.setText(`HP: ${this.enemyHp} / 100`);

        this.enemy.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        this.time.delayedCall(120, () => this.enemy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));

        this.tweens.add({
            targets: this.enemy,
            x: this.enemyBaseX + 26,
            duration: 90,
            yoyo: true,
            ease: 'Power2'
        });

        this.sparks.explode(16, this.enemy.x - 20, this.enemy.y - 75);

        const pop = this.add.text(this.enemy.x, this.enemy.y - 140, `-${w.dmg}`, {
            font: 'bold 24px Arial',
            fill: '#facc15',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: pop, y: pop.y - 45, alpha: 0, duration: 600, onComplete: () => pop.destroy() });
    }

    update (time, delta)
    {
        const w = this.weapons[this.weaponIdx];

        if (this.state === 'idle')
        {
            if (this.cursors.left.isDown)
            {
                this.autoDemo = false;
                this.knight.x = Phaser.Math.Clamp(this.knight.x - 220 * (delta / 1000), 140, 420);
            }
            else if (this.cursors.right.isDown)
            {
                this.autoDemo = false;
                this.knight.x = Phaser.Math.Clamp(this.knight.x + 220 * (delta / 1000), 140, 420);
            }
        }
        else
        {
            this.phaseTimer += delta;
            if (this.state === 'windup' && this.phaseTimer >= w.windup)
            {
                this.state = 'active';
                this.phaseTimer = 0;
            }
            else if (this.state === 'active')
            {
                if (!this.hasHit && (this.enemy.x - this.knight.x) <= w.reach + 30)
                {
                    this.hitEnemy(w);
                }
                if (this.phaseTimer >= w.active)
                {
                    this.state = 'recovery';
                    this.phaseTimer = 0;
                }
            }
            else if (this.state === 'recovery' && this.phaseTimer >= w.recovery)
            {
                this.state = 'idle';
                this.phaseTimer = 0;
                this.knight.play('knight-idle', true);
            }
        }

        //  Draw reach cone & active slash arc
        this.arcGfx.clear();
        const ox = this.knight.x + 15;
        const oy = this.knight.y - 75;

        //  Subtle reach indicator
        this.arcGfx.lineStyle(2, w.color, 0.28);
        this.arcGfx.beginPath();
        this.arcGfx.arc(ox, oy, w.reach, -0.85, 0.65, false);
        this.arcGfx.strokePath();

        if (this.state === 'active')
        {
            const p = Phaser.Math.Clamp(this.phaseTimer / w.active, 0, 1);
            this.arcGfx.fillStyle(w.color, 0.32 * (1 - p * 0.4));
            this.arcGfx.slice(ox, oy, w.reach, -0.9, -0.9 + 1.65 * Math.min(1, p * 1.4), false);
            this.arcGfx.fillPath();

            this.arcGfx.lineStyle(6, 0xffffff, 0.9);
            this.arcGfx.beginPath();
            this.arcGfx.arc(ox, oy, w.reach - 4, -0.9, -0.9 + 1.65 * Math.min(1, p * 1.4), false);
            this.arcGfx.strokePath();
        }

        //  Draw Windup / Active / Recovery timeline bar
        this.hudGfx.clear();
        const total = w.windup + w.active + w.recovery;
        const bx = 200;
        const by = 112;
        const bw = 400;
        const bh = 22;
        const w1 = (w.windup / total) * bw;
        const w2 = (w.active / total) * bw;
        const w3 = bw - w1 - w2;

        this.hudGfx.fillStyle(0x475569, this.state === 'windup' ? 1 : 0.45);
        this.hudGfx.fillRect(bx, by, w1 - 2, bh);
        this.hudGfx.fillStyle(0xfacc15, this.state === 'active' ? 1 : 0.45);
        this.hudGfx.fillRect(bx + w1, by, w2 - 2, bh);
        this.hudGfx.fillStyle(0xef4444, this.state === 'recovery' ? 1 : 0.45);
        this.hudGfx.fillRect(bx + w1 + w2, by, w3, bh);

        if (this.state !== 'idle')
        {
            const elapsed = (this.state === 'windup' ? 0 : this.state === 'active' ? w.windup : w.windup + w.active) + this.phaseTimer;
            const px = bx + Phaser.Math.Clamp(elapsed / total, 0, 1) * bw;
            this.hudGfx.fillStyle(0xffffff, 1);
            this.hudGfx.fillRect(px - 2, by - 4, 4, bh + 8);
        }

        const labels = { idle: 'READY', windup: 'WINDUP (Telegraph)', active: 'ACTIVE HITBOX!', recovery: 'RECOVERY (Vulnerable)' };
        const colors = { idle: '#94a3b8', windup: '#cbd5e1', active: '#facc15', recovery: '#f87171' };
        this.phaseLabel.setText(labels[this.state]).setColor(colors[this.state]);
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
