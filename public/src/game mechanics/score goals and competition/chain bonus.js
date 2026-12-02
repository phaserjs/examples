class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/skies/sky4.png');
        this.load.image('mountains', 'assets/skies/mountains-tile.png');
        this.load.spritesheet('hero', 'src/games/firstgame/assets/dude.png', { frameWidth: 32, frameHeight: 48 });
        this.load.image('slime', 'assets/sprites/slime.png');
        this.load.image('shell', 'assets/sprites/shinyball.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'sky');
        this.add.tileSprite(400, 365, 800, 260, 'mountains').setAlpha(0.85);

        //  Platformer grass lane (extends cleanly to bottom edge)
        this.add.rectangle(400, 522, 800, 160, 0x5c3a21);
        this.add.rectangle(400, 434, 800, 24, 0x22c55e);
        this.add.rectangle(400, 446, 800, 6, 0x15803d);

        //  Title
        this.add.text(400, 26, 'Chain Bonus', {
            font: 'bold 24px Arial',
            fill: '#ffffff',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);

        //  HUD Panel showing escalating reward ladder
        this.add.rectangle(400, 96, 740, 74, 0x0f172a, 0.88).setStrokeStyle(2, 0xfacc15);
        this.scoreText = this.add.text(56, 74, 'SCORE: 0', { font: 'bold 20px Arial', fill: '#fde047' });
        this.chainText = this.add.text(56, 102, 'CHAIN: 0', { font: 'bold 16px Arial', fill: '#38bdf8' });

        //  Escalating chain reward ladder pills
        this.rewards = [ 100, 200, 400, 800, 1600, '1UP!' ];
        this.ladderPills = [];
        for (let i = 0; i < this.rewards.length; i++)
        {
            const px = 278 + i * 76;
            const box = this.add.rectangle(px, 96, 68, 34, 0x1e293b).setStrokeStyle(2, 0x475569);
            const lbl = this.add.text(px, 96, String(this.rewards[i]), {
                font: 'bold 14px Arial',
                fill: '#94a3b8'
            }).setOrigin(0.5);
            this.ladderPills.push({ box, lbl });
        }

        if (!this.anims.exists('dude-left'))
        {
            this.anims.create({
                key: 'dude-left',
                frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 3 }),
                frameRate: 10,
                repeat: -1
            });
            this.anims.create({
                key: 'dude-turn',
                frames: [ { key: 'hero', frame: 4 } ],
                frameRate: 20
            });
            this.anims.create({
                key: 'dude-right',
                frames: this.anims.generateFrameNumbers('hero', { start: 5, end: 8 }),
                frameRate: 10,
                repeat: -1
            });
        }

        //  Hero kicker on the left
        this.hero = this.add.sprite(66, 398, 'hero', 4).setScale(1.15);

        //  Spinning golden energy shell projectile
        this.shell = this.add.image(110, 406, 'shell').setScale(1.3).setTint(0xfde047);
        this.shellActive = false;
        this.shellSpeed = 460;

        this.sparks = this.add.particles(0, 0, 'flares', {
            frame: [ 'yellow', 'green', 'white' ],
            speed: { min: 90, max: 250 },
            lifespan: 550,
            scale: { start: 0.42, end: 0 },
            blendMode: 'ADD',
            emitting: false
        });

        this.score = 0;
        this.chainCount = 0;
        this.enemies = [];
        this.resetTimer = 0;

        this.spawnLineup();
        this.kickShell();
        //  Advance initial shell mid-chain so thumbnail shows escalating 100 -> 200 -> 400 popups
        this.knockoutEnemy(this.enemies[0]);
        this.knockoutEnemy(this.enemies[1]);
        this.shell.x = 328;

        //  Footer
        this.add.rectangle(400, 566, 760, 34, 0x0f172a, 0.88).setStrokeStyle(1, 0x334155);
        this.add.text(400, 566, 'Click or Press SPACE to Kick Shell  |  Each Consecutive Knockout Doubles the Reward!', {
            font: '14px Arial',
            fill: '#cbd5e1'
        }).setOrigin(0.5);

        this.input.on('pointerdown', () => this.kickShell());
        this.keySpace = this.input.keyboard.addKey('SPACE');
    }

    spawnLineup ()
    {
        for (const e of this.enemies)
        {
            e.destroy();
        }
        this.enemies = [];
        this.chainCount = 0;
        this.updateLadder();

        const tints = [ 0x86efac, 0x67e8f9, 0xfde047, 0xfdba74, 0xf9a8d4, 0xc4b5fd ];
        for (let i = 0; i < 6; i++)
        {
            const slime = this.add.image(195 + i * 96, 398, 'slime').setScale(1.05).setTint(tints[i]);
            slime.setData('alive', true);
            this.enemies.push(slime);
        }
    }

    kickShell ()
    {
        if (this.enemies.every((e) => !e.getData('alive')))
        {
            this.spawnLineup();
        }
        this.chainCount = 0;
        this.updateLadder();
        this.shell.setPosition(104, 406).setVisible(true);
        this.shellActive = true;
        this.resetTimer = 0;

        this.hero.anims.play('dude-right', true);
        this.tweens.add({
            targets: this.hero,
            x: { from: 82, to: 66 },
            duration: 240,
            ease: 'Quad.easeOut',
            onComplete: () =>
            {
                this.hero.anims.play('dude-turn');
            }
        });
    }

    updateLadder ()
    {
        this.chainText.setText(`CHAIN: x${this.chainCount}`);
        for (let i = 0; i < this.ladderPills.length; i++)
        {
            const lit = i < this.chainCount;
            const current = i === this.chainCount - 1;
            this.ladderPills[i].box
                .setFillStyle(current ? 0xf59e0b : (lit ? 0x15803d : 0x1e293b))
                .setStrokeStyle(2, lit ? 0xfef08a : 0x475569);
            this.ladderPills[i].lbl.setColor(lit ? '#ffffff' : '#94a3b8');
        }
    }

    knockoutEnemy (enemy)
    {
        enemy.setData('alive', false);
        const reward = this.rewards[Math.min(this.chainCount, this.rewards.length - 1)];
        this.chainCount++;

        if (typeof reward === 'number')
        {
            this.score += reward;
            this.scoreText.setText(`SCORE: ${this.score.toLocaleString()}`);
        }
        this.updateLadder();

        //  Launch enemy flipping into the air
        this.tweens.add({
            targets: enemy,
            y: enemy.y - 110,
            angle: 360,
            alpha: 0,
            duration: 550,
            ease: 'Cubic.easeOut'
        });

        //  Escalating popup text size & brightness
        const size = 20 + this.chainCount * 4;
        const color = reward === '1UP!' ? '#4ade80' : '#fde047';
        const pop = this.add.text(enemy.x, enemy.y - 24, String(reward), {
            font: `bold ${size}px Arial`,
            fill: color,
            stroke: '#000000',
            strokeThickness: 5
        }).setOrigin(0.5);

        this.tweens.add({
            targets: pop,
            y: enemy.y - 115,
            alpha: 0,
            duration: 1150,
            ease: 'Cubic.easeOut',
            onComplete: () => pop.destroy()
        });

        this.sparks.explode(14 + this.chainCount * 3, enemy.x, enemy.y);
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        if (Phaser.Input.Keyboard.JustDown(this.keySpace))
        {
            this.kickShell();
        }

        //  Gentle bobbing for live slimes
        for (let i = 0; i < this.enemies.length; i++)
        {
            const e = this.enemies[i];
            if (e.getData('alive'))
            {
                e.scaleY = 1.05 + Math.sin(time * 0.008 + i) * 0.08;
            }
        }

        if (this.shellActive)
        {
            this.shell.x += this.shellSpeed * dt;
            this.shell.angle += 720 * dt;

            for (const e of this.enemies)
            {
                if (e.getData('alive') && Math.abs(this.shell.x - e.x) < 34)
                {
                    this.knockoutEnemy(e);
                }
            }

            if (this.shell.x > 830)
            {
                this.shellActive = false;
                this.resetTimer = 1.1;
            }
        }
        else if (this.resetTimer > 0)
        {
            this.resetTimer -= dt;
            if (this.resetTimer <= 0)
            {
                this.spawnLineup();
                this.kickShell();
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
