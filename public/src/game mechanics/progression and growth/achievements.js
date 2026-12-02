class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.atlas('knight', 'assets/animations/knight.png', 'assets/animations/knight.json');
        this.load.image('star', 'assets/sprites/star.png');
        this.load.image('mushroom', 'assets/sprites/mushroom2.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Grass meadow ground
        this.add.rectangle(400, 520, 800, 160, 0x15803d);
        this.add.rectangle(400, 444, 800, 14, 0x4ade80);

        this.add.text(400, 26, 'Achievements', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 5
        }).setOrigin(0.5);

        //  Knight hero on meadow
        this.anims.create({
            key: 'a-run',
            frames: this.anims.generateFrameNames('knight', { prefix: 'run/frame', start: 0, end: 7, zeroPad: 4 }),
            frameRate: 12,
            repeat: -1
        });
        this.anims.create({
            key: 'a-idle',
            frames: this.anims.generateFrameNames('knight', { prefix: 'idle/frame', start: 0, end: 5, zeroPad: 4 }),
            frameRate: 8,
            repeat: -1
        });

        this.hero = this.add.sprite(110, 440, 'knight', 'run/frame0000').setOrigin(0.5, 1).setScale(2.1);
        this.hero.play('a-run');
        this.heroVy = 0;
        this.groundY = 440;
        this.steps = 0;
        this.jumps = 0;
        this.starsCollected = 0;

        //  Collectible stars & clickable secret mushroom
        this.stars = [ 240, 330, 420 ].map((sx, i) =>
        {
            const s = this.add.image(sx, 360 - (i % 2) * 32, 'star').setScale(0.45);
            this.tweens.add({ targets: s, y: s.y - 10, duration: 600, yoyo: true, repeat: -1 });
            return s;
        });

        this.mushroom = this.add.image(485, 440, 'mushroom').setOrigin(0.5, 1).setScale(0.85).setInteractive({ useHandCursor: true });
        this.add.text(485, 376, 'Secret?', { font: 'bold 12px Arial', fill: '#ffffff', stroke: '#000', strokeThickness: 3 }).setOrigin(0.5);
        this.mushroom.on('pointerdown', () =>
        {
            this.tweens.add({ targets: this.mushroom, scaleY: 0.55, duration: 90, yoyo: true });
            this.unlockAchievement('secret');
        });

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'white' ],
            lifespan: 450,
            speed: { min: 60, max: 180 },
            scale: { start: 0.4, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        //  Four meta-goals tracked in right-side Achievements panel
        this.achievements = [
            { id: 'walk', title: 'First Steps', desc: 'Walk across the meadow', pts: 25, done: false },
            { id: 'jump', title: 'Sky Hopper', desc: 'Jump 3 times (SPACE)', pts: 50, done: false },
            { id: 'stars', title: 'Star Hunter', desc: 'Collect all 3 stars', pts: 75, done: false },
            { id: 'secret', title: 'Mushroom Boop', desc: 'Click the hidden shroom', pts: 100, done: false }
        ];

        this.add.rectangle(654, 286, 250, 272, 0x0f172a, 0.9).setStrokeStyle(2, 0xfacc15);
        this.scoreHeader = this.add.text(654, 170, 'ACHIEVEMENTS  0 / 4', { font: 'bold 14px Arial', fill: '#fde047' }).setOrigin(0.5);

        this.listRows = this.achievements.map((a, i) =>
        {
            const ry = 212 + i * 56;
            const bg = this.add.rectangle(654, ry, 224, 46, 0x1e293b)
                .setStrokeStyle(1, 0x475569)
                .setInteractive({ useHandCursor: true });
            const title = this.add.text(554, ry - 9, `[ ] ${a.title}`, { font: 'bold 13px Arial', fill: '#e2e8f0' }).setOrigin(0, 0.5);
            const desc = this.add.text(554, ry + 9, a.desc, { font: '11px Arial', fill: '#94a3b8' }).setOrigin(0, 0.5);
            bg.on('pointerdown', () => this.unlockAchievement(a.id));
            return { bg, title, desc };
        });

        //  Classic slide-down Achievement Toast banner at top-left/center
        this.toast = this.add.container(262, -68).setDepth(20);
        const toastBg = this.add.rectangle(0, 0, 444, 68, 0x0f172a, 0.96).setStrokeStyle(3, 0xfacc15);
        const toastStar = this.add.image(-188, 0, 'star').setScale(0.42);
        const toastHdr = this.add.text(-150, -14, 'ACHIEVEMENT UNLOCKED!', { font: 'bold 13px Arial', fill: '#fde047' }).setOrigin(0, 0.5);
        this.toastName = this.add.text(-150, 10, '', { font: 'bold 14px Arial', fill: '#ffffff' }).setOrigin(0, 0.5);
        this.toastPts = this.add.text(204, 0, '', { font: 'bold 16px Arial', fill: '#4ade80' }).setOrigin(1, 0.5);
        this.toast.add([ toastBg, toastStar, toastHdr, this.toastName, this.toastPts ]);

        this.toastQueue = [];
        this.toastShowing = false;
        this.autoWalk = true;
        this.cursors = this.input.keyboard.createCursorKeys();
        this.input.keyboard.on('keydown-SPACE', () => { this.autoWalk = false; this.jump(); });
        this.input.keyboard.on('keydown-UP', () => { this.autoWalk = false; this.jump(); });

        this.add.text(400, 568, 'Arrows + SPACE to explore, click the Mushroom, or click any Achievement card to preview the toast!', {
            font: '14px Arial',
            fill: '#ffffff',
            stroke: '#0f172a',
            strokeThickness: 3
        }).setOrigin(0.5);
    }

    jump ()
    {
        if (this.hero.y >= this.groundY - 1)
        {
            this.heroVy = -410;
            this.jumps++;
            if (this.jumps >= 3)
            {
                this.unlockAchievement('jump');
            }
        }
    }

    unlockAchievement (id)
    {
        const idx = this.achievements.findIndex((a) => a.id === id);
        if (idx < 0 || this.achievements[idx].done)
        {
            return;
        }
        const ach = this.achievements[idx];
        ach.done = true;

        const row = this.listRows[idx];
        row.bg.setFillStyle(0x14532d).setStrokeStyle(2, 0x4ade80);
        row.title.setText(`[OK] ${ach.title}`).setColor('#86efac');

        const doneCount = this.achievements.filter((a) => a.done).length;
        this.scoreHeader.setText(`ACHIEVEMENTS  ${doneCount} / ${this.achievements.length}`);

        this.toastQueue.push(ach);
        this.showNextToast();
    }

    showNextToast ()
    {
        if (this.toastShowing || this.toastQueue.length === 0)
        {
            return;
        }
        this.toastShowing = true;
        const ach = this.toastQueue.shift();
        this.toastName.setText(`${ach.title} — ${ach.desc}`);
        this.toastPts.setText(`+${ach.pts}G`);
        this.sparks.explode(20, 120, 96);

        this.tweens.add({
            targets: this.toast,
            y: 94,
            duration: 320,
            ease: 'Back.easeOut',
            onComplete: () =>
            {
                this.time.delayedCall(1800, () =>
                {
                    this.tweens.add({
                        targets: this.toast,
                        y: -68,
                        duration: 280,
                        ease: 'Power2',
                        onComplete: () =>
                        {
                            this.toastShowing = false;
                            this.showNextToast();
                        }
                    });
                });
            }
        });
    }

    update (time, delta)
    {
        const dt = delta / 1000;
        let vx = 0;

        if (this.cursors.left.isDown || this.cursors.right.isDown)
        {
            this.autoWalk = false;
        }

        if (this.autoWalk)
        {
            vx = 135;
            if (this.hero.x > 420)
            {
                this.autoWalk = false;
            }
        }
        else if (this.cursors.left.isDown)
        {
            vx = -200;
        }
        else if (this.cursors.right.isDown)
        {
            vx = 200;
        }

        if (vx !== 0)
        {
            this.hero.x = Phaser.Math.Clamp(this.hero.x + vx * dt, 50, 500);
            this.hero.setFlipX(vx < 0);
            this.hero.play('a-run', true);
            this.steps += Math.abs(vx * dt);
            if (this.steps >= 45)
            {
                this.unlockAchievement('walk');
            }
        }
        else
        {
            this.hero.play('a-idle', true);
        }

        this.heroVy += 1100 * dt;
        this.hero.y += this.heroVy * dt;
        if (this.hero.y >= this.groundY)
        {
            this.hero.y = this.groundY;
            this.heroVy = 0;
        }

        for (const s of this.stars)
        {
            if (s.active && Phaser.Math.Distance.Between(this.hero.x, this.hero.y - 48, s.x, s.y) < 48)
            {
                s.setActive(false).setVisible(false);
                this.sparks.explode(14, s.x, s.y);
                this.starsCollected++;
                if (this.starsCollected >= 3)
                {
                    this.unlockAchievement('stars');
                }
            }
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
