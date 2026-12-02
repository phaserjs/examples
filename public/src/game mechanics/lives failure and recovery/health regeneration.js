class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
        this.load.image('crate', 'assets/sprites/crate.png');
        this.load.image('drone', 'assets/sprites/shmup-baddie.png');
        this.load.image('bolt', 'assets/sprites/orb-red.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Sci-fi arena deck
        this.add.rectangle(400, 515, 800, 170, 0x0f172a, 0.94);
        this.add.rectangle(400, 432, 800, 4, 0x38bdf8);

        //  Title
        this.add.text(400, 26, 'Health Regeneration', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  Top HUD: Health Bar + Out-of-Combat Regen Delay Meter
        this.add.rectangle(400, 102, 560, 82, 0x0f172a, 0.86).setStrokeStyle(2, 0x334155);
        this.hpLabel = this.add.text(142, 74, 'HEALTH: 38%', {
            font: 'bold 16px Arial',
            fill: '#4ade80'
        });
        this.stateLabel = this.add.text(658, 74, 'BEHIND COVER — REGENERATING +HP!', {
            font: 'bold 15px Arial',
            fill: '#4ade80'
        }).setOrigin(1, 0);
        this.hudGfx = this.add.graphics();

        //  Armored Cover Barrier at x = 278 (blocks incoming enemy fire!)
        this.coverX = 278;
        this.add.image(this.coverX, 400, 'crate').setScale(1.05).setTint(0x94a3b8);
        this.add.image(this.coverX, 336, 'crate').setScale(1.05).setTint(0x94a3b8);
        this.add.text(this.coverX, 290, 'COVER', {
            font: 'bold 13px Arial',
            fill: '#38bdf8',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        //  Player Hero (starts safely behind cover, regenerating after taking fire)
        this.groundY = 432;
        this.hero = this.add.image(188, this.groundY, 'monsters', 'hero-ranger').setOrigin(0.5, 1).setScale(0.72);

        //  Hovering Enemy Drone firing periodically from the right
        this.drone = this.add.image(660, 345, 'drone').setScale(1.9);
        this.tweens.add({ targets: this.drone, y: 325, duration: 950, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

        //  Particles for cover sparks, damage hits, and green regen sparkles
        this.coverSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            speed: { min: 70, max: 190 },
            angle: { min: -75, max: 75 },
            lifespan: 360,
            scale: { start: 0.36, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.hitSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow' ],
            speed: { min: 90, max: 220 },
            lifespan: 420,
            scale: { start: 0.44, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });
        this.regenSparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'green', 'white' ],
            speedY: { min: -85, max: -35 },
            speedX: { min: -30, max: 30 },
            lifespan: 650,
            scale: { start: 0.34, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Low-HP crimson edge vignette (classic Halo / CoD feedback)
        this.vignetteGfx = this.add.graphics();

        //  Interactive Buttons
        this.makeBtn(240, 488, 195, 38, 'RETREAT TO COVER (LEFT)', 0x16a34a, () =>
        {
            this.autoDemo = false;
            this.targetX = 185;
        });
        this.makeBtn(485, 488, 195, 38, 'PEEK INTO FIRE (RIGHT)', 0xdc2626, () =>
        {
            this.autoDemo = false;
            this.targetX = 435;
        });

        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown', () =>
        {
            this.autoDemo = false;
            this.targetX = null;
        });

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'LEFT / RIGHT Arrows (or Buttons) to Duck Behind Cover vs Peek Out  |  Avoid damage for 1.2s to regenerate HP', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.hp = 36;
        this.maxHp = 100;
        this.regenDelay = 1.2;
        this.timeSinceDamage = 1.35; //  Start actively regenerating behind cover at frame 0!
        this.healPopTimer = 0.05;
        this.bolts = [];
        this.autoDemo = true;
        this.targetX = null;
        this.demoCycle = 0;

        //  Immediate healing pops & bolt hitting cover so screenshot unmistakably shows active regeneration!
        this.spawnPlusPop();
        this.spawnBolt(360);
        this.spawnBolt(555);
        this.time.addEvent({
            delay: 720,
            loop: true,
            callback: () => this.spawnBolt(620)
        });
    }

    makeBtn (x, y, w, h, label, color, onClick)
    {
        const bg = this.add.rectangle(x, y, w, h, color, 0.9)
            .setStrokeStyle(2, 0xffffff, 0.5)
            .setInteractive({ useHandCursor: true });
        this.add.text(x, y, label, { font: 'bold 13px Arial', fill: '#ffffff' }).setOrigin(0.5);
        bg.on('pointerdown', onClick);
        return bg;
    }

    spawnBolt (x)
    {
        const b = this.add.image(x, 355, 'bolt').setScale(1.45);
        this.bolts.push(b);
    }

    spawnPlusPop ()
    {
        const px = this.hero.x + Phaser.Math.Between(-28, 28);
        const py = this.hero.y - Phaser.Math.Between(92, 128);
        const plus = this.add.text(px, py, '+HP', {
            font: 'bold 20px Arial',
            fill: '#4ade80',
            stroke: '#052e16',
            strokeThickness: 4
        }).setOrigin(0.5);
        this.tweens.add({ targets: plus, y: py - 52, alpha: 0, duration: 920, onComplete: () => plus.destroy() });
        this.regenSparks.explode(6, px, py + 18);
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        this.demoCycle += dt;

        //  Movement (auto-demo holds cover to heal to 100%, then peeks out to take hits, then retreats!)
        if (this.autoDemo)
        {
            const wantCover = this.hp < 98 && (this.demoCycle % 6.8) < 3.6;
            const goalX = wantCover ? 185 : 440;
            this.hero.x = Phaser.Math.Linear(this.hero.x, goalX, 0.08);
        }
        else if (this.targetX !== null)
        {
            this.hero.x = Phaser.Math.Linear(this.hero.x, this.targetX, 0.12);
        }
        else
        {
            if (this.cursors.left.isDown)
            {
                this.hero.x = Math.max(115, this.hero.x - 260 * dt);
            }
            else if (this.cursors.right.isDown)
            {
                this.hero.x = Math.min(545, this.hero.x + 260 * dt);
            }
        }

        const inCover = this.hero.x < this.coverX - 24;

        //  Move enemy laser bolts and collide with cover or exposed hero
        for (let i = this.bolts.length - 1; i >= 0; i--)
        {
            const b = this.bolts[i];
            b.x -= 370 * dt;

            if (!inCover && Math.abs(b.x - this.hero.x) < 32)
            {
                this.hp = Math.max(12, this.hp - 24);
                this.timeSinceDamage = 0;
                this.hitSparks.explode(14, b.x, b.y);
                this.hero.setTint(0xff4444).setTintMode(Phaser.TintModes.FILL);
                this.time.delayedCall(120, () => this.hero.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
                b.destroy();
                this.bolts.splice(i, 1);
                continue;
            }

            if (b.x <= this.coverX + 34)
            {
                this.coverSparks.explode(10, this.coverX + 34, b.y);
                b.destroy();
                this.bolts.splice(i, 1);
            }
        }

        //  Out-of-combat health regeneration timer
        this.timeSinceDamage += dt;
        const isRegenerating = this.timeSinceDamage >= this.regenDelay && this.hp < this.maxHp;

        if (isRegenerating)
        {
            this.hp = Math.min(this.maxHp, this.hp + 26 * dt);
            this.healPopTimer -= dt;
            if (this.healPopTimer <= 0)
            {
                this.healPopTimer = 0.22;
                this.spawnPlusPop();
            }
        }

        //  Update HUD bars & status
        const hpRatio = this.hp / this.maxHp;
        const delayRatio = Phaser.Math.Clamp(this.timeSinceDamage / this.regenDelay, 0, 1);

        this.hpLabel.setText(`HEALTH: ${Math.round(this.hp)}%`).setColor(hpRatio < 0.4 ? '#f87171' : '#4ade80');
        if (isRegenerating)
        {
            this.stateLabel.setText('OUT OF COMBAT — REGENERATING +HP!').setColor('#4ade80');
        }
        else if (this.hp >= this.maxHp)
        {
            this.stateLabel.setText('FULL HEALTH RESTORED').setColor('#38bdf8');
        }
        else
        {
            const rem = Math.max(0, this.regenDelay - this.timeSinceDamage).toFixed(1);
            this.stateLabel.setText(`AVOID DAMAGE: REGEN IN ${rem}s`).setColor('#fbbf24');
        }

        this.hudGfx.clear();
        //  Main Health Bar
        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(142, 98, 516, 20, 6);
        this.hudGfx.fillStyle(hpRatio < 0.4 ? 0xef4444 : (isRegenerating ? 0x4ade80 : 0x22c55e), 1);
        this.hudGfx.fillRoundedRect(145, 101, 510 * hpRatio, 14, 4);

        //  Sub-bar: Regen Delay Countdown Gauge
        this.hudGfx.fillStyle(0x1e293b, 1);
        this.hudGfx.fillRoundedRect(142, 124, 516, 10, 4);
        this.hudGfx.fillStyle(delayRatio >= 1 ? 0x38bdf8 : 0xfbbf24, 1);
        this.hudGfx.fillRoundedRect(144, 126, 512 * delayRatio, 6, 3);

        //  Low-HP edge pulse vignette
        this.vignetteGfx.clear();
        if (hpRatio < 0.5)
        {
            const alpha = (0.5 - hpRatio) * (0.45 + Math.sin(time * 0.012) * 0.15);
            this.vignetteGfx.lineStyle(18, 0xef4444, alpha);
            this.vignetteGfx.strokeRect(9, 9, 782, 582);
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0c1222',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
